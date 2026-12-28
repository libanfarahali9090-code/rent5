-- More control centre features. Run once in Supabase after 0005_management.
begin;

insert into public.permissions values ('verify_users'), ('handle_support'), ('view_bookings');
insert into public.role_permissions
  select 'admin', p from unnest(array['verify_users','handle_support','view_bookings']) p
  union all select 'support', 'handle_support' union all select 'support', 'view_bookings';

-- Customer support and complaints
create table public.tickets (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  kind text not null check (kind in ('question','complaint')),
  subject text not null check (char_length(subject) between 3 and 120),
  body text not null check (char_length(body) between 3 and 2000),
  status text not null default 'open' check (status in ('open','closed')),
  reply text not null default '',
  created_at timestamptz not null default now(),
  answered_at timestamptz
);
create index tickets_open on public.tickets (kind, status, created_at desc);
alter table public.tickets enable row level security;
create policy t_read on public.tickets for select using (user_id = auth.uid() or public.has_permission('handle_support'));
create policy t_add on public.tickets for insert with check (user_id = auth.uid());
revoke insert, update, delete on public.tickets from anon, authenticated;
grant insert (kind, subject, body) on public.tickets to authenticated;
create function public.ticket_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.user_id::text || 'tickets'));
  if (select count(*) from tickets where user_id = new.user_id and created_at > now() - interval '1 day') >= 5 then
    raise exception 'You can send 5 requests a day. Please try again tomorrow.';
  end if;
  return new;
end $$;
create trigger tickets_limit before insert on public.tickets for each row execute function public.ticket_limit();
create function public.answer_ticket(ticket bigint, answer text) returns void
language plpgsql security definer set search_path = public as $$
declare t tickets;
begin
  if not has_permission('handle_support') then raise exception 'Not allowed'; end if;
  if char_length(trim(coalesce(answer, ''))) < 3 then raise exception 'Write a reply'; end if;
  update tickets set reply = left(trim(answer), 2000), status = 'closed', answered_at = now() where id = ticket returning * into t;
  if not found then raise exception 'Request not found'; end if;
  insert into notifications (user_id, body, link) values (t.user_id, 'Support replied: ' || t.subject, '/support');
  perform log_action('Answered ' || t.kind, t.subject);
end $$;

-- Reviews, only from someone who messaged the landlord and got an answer
create table public.reviews (
  id bigint generated always as identity primary key,
  listing_id bigint not null references public.listings on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  rating int not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 3 and 1000),
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (listing_id, user_id)
);
create function public.can_review(l bigint) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from messages m join listings x on x.id = m.listing_id
     where m.listing_id = l and m.renter_id = auth.uid() and m.sender_id = x.owner_id and x.owner_id <> auth.uid()) $$;
alter table public.reviews enable row level security;
create policy rv_read on public.reviews for select using (not hidden or user_id = auth.uid() or public.has_permission('moderate_listings'));
create policy rv_add on public.reviews for insert with check (user_id = auth.uid() and public.can_review(listing_id) and not public.is_suspended(auth.uid()));
create policy rv_del on public.reviews for delete using (user_id = auth.uid() and not hidden);
revoke insert, update on public.reviews from anon, authenticated;
grant insert (listing_id, rating, body) on public.reviews to authenticated;
create function public.hide_review(review bigint, value boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not has_permission('moderate_listings') then raise exception 'Not allowed'; end if;
  update reviews set hidden = value where id = review;
  if not found then raise exception 'Review not found'; end if;
  perform log_action(case when value then 'Hid review' else 'Restored review' end, review::text);
end $$;

-- Identity verification. The document is private and is deleted once a decision is made.
create table public.verifications (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  path text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  note text not null default '',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  check (path like user_id::text || '/%')
);
create unique index verifications_one on public.verifications (user_id) where status in ('pending','approved');
alter table public.verifications enable row level security;
create policy v_read on public.verifications for select using (user_id = auth.uid() or public.has_permission('verify_users'));
create policy v_add on public.verifications for insert with check (user_id = auth.uid() and not public.is_suspended(auth.uid()));
revoke insert, update, delete on public.verifications from anon, authenticated;
grant insert (path) on public.verifications to authenticated;
create function public.is_verified(person uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from verifications where user_id = person and status = 'approved') $$;
create function public.review_verification(request bigint, approve boolean, reason text) returns void
language plpgsql security definer set search_path = public as $$
declare v verifications;
begin
  if not has_permission('verify_users') then raise exception 'Not allowed'; end if;
  if not approve and char_length(trim(coalesce(reason, ''))) < 3 then raise exception 'Give a reason for rejecting'; end if;
  update verifications set status = case when approve then 'approved' else 'rejected' end,
    note = case when approve then '' else left(trim(reason), 300) end, reviewed_at = now()
    where id = request and status = 'pending' returning * into v;
  if not found then raise exception 'This request is not waiting for review'; end if;
  insert into notifications (user_id, body, link) values (v.user_id,
    case when approve then 'Your identity is verified' else 'Identity not verified: ' || v.note end, '/verify');
  perform log_action('Identity ' || v.status, (select name from profiles where id = v.user_id));
end $$;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ids','ids',false,2097152,array['image/jpeg']);
create policy id_add on storage.objects for insert to authenticated
  with check (bucket_id = 'ids' and (storage.foldername(name))[1] = auth.uid()::text);
create policy id_read on storage.objects for select to authenticated
  using (bucket_id = 'ids' and ((storage.foldername(name))[1] = auth.uid()::text or public.has_permission('verify_users')));
create policy id_del on storage.objects for delete to authenticated
  using (bucket_id = 'ids' and ((storage.foldername(name))[1] = auth.uid()::text or public.has_permission('verify_users')));

-- Bookings for staff, and enquiry activity without the private message text
create policy b_staff on public.bookings for select using (public.has_permission('view_bookings'));
create function public.enquiry_stats() returns table (listing_id bigint, title text, renter text, messages bigint, answered boolean, last_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not has_permission('view_members') then raise exception 'Not allowed'; end if;
  return query select m.listing_id, l.title, p.name, count(*), bool_or(m.sender_id = l.owner_id), max(m.created_at)
    from messages m join listings l on l.id = m.listing_id join profiles p on p.id = m.renter_id
    group by m.listing_id, l.title, m.renter_id, p.name order by max(m.created_at) desc limit 200;
end $$;

revoke execute on function public.answer_ticket(bigint,text),
  public.hide_review(bigint,boolean), public.review_verification(bigint,boolean,text), public.enquiry_stats() from public, anon;
grant execute on function public.answer_ticket(bigint,text),
  public.hide_review(bigint,boolean), public.review_verification(bigint,boolean,text), public.enquiry_stats() to authenticated;

commit;
