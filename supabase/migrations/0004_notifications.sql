-- Stage 4. Run once in Supabase after 0003: SQL Editor > New query > paste > Run.
begin;

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles on delete cascade,
  body text not null,
  link text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user on public.notifications (user_id, read, created_at desc);
alter table public.notifications enable row level security;
create policy n_read on public.notifications for select using (user_id = auth.uid());
create policy n_edit on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Only the database creates notifications; people can only mark their own as read
revoke insert, update, delete on public.notifications from anon, authenticated;
grant update (read) on public.notifications to authenticated;

create function public.notify_message() returns trigger language plpgsql security definer set search_path = public as $$
declare l listings; other uuid; path text;
begin
  select * into l from listings where id = new.listing_id;
  other := case when new.sender_id = l.owner_id then new.renter_id else l.owner_id end;
  path := '/messages/' || new.listing_id || '/' || new.renter_id;
  -- one unread notice per conversation is enough
  if not exists(select 1 from notifications where user_id = other and link = path and not read) then
    insert into notifications (user_id, body, link) values (other, 'New message about ' || l.title, path);
  end if;
  return new;
end $$;
create trigger messages_notify after insert on public.messages for each row execute function public.notify_message();

create function public.notify_review() returns trigger language plpgsql security definer set search_path = public as $$
declare l listings;
begin
  select * into l from listings where id = new.listing_id;
  insert into notifications (user_id, body, link) values (l.owner_id,
    case when new.decision = 'approved' then 'Approved: ' || l.title || ' is now live'
         else 'Not approved: ' || l.title || '. Reason: ' || new.reason end,
    '/listings/' || l.id);
  return new;
end $$;
create trigger reviews_notify after insert on public.listing_reviews for each row execute function public.notify_review();

commit;
