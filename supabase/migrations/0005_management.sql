-- Stage 5. Run once in Supabase after 0004: SQL Editor > New query > paste > Run.
begin;

insert into public.permissions values ('manage_site');
insert into public.role_permissions values ('admin', 'manage_site');

create table public.site_settings (
  key text primary key check (key in ('announcement','announcement_on','contact_email','contact_phone')),
  value text not null default '' check (char_length(value) <= 200)
);
create table public.suspensions (
  user_id uuid primary key references public.profiles on delete cascade,
  reason text not null default '',
  created_at timestamptz not null default now()
);
create table public.featured (
  listing_id bigint primary key references public.listings on delete cascade,
  created_at timestamptz not null default now()
);
create table public.admin_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles on delete set null,
  action text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

create function public.is_suspended(who uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from suspensions where user_id = who) $$;

alter table public.site_settings enable row level security;
alter table public.suspensions enable row level security;
alter table public.featured enable row level security;
alter table public.admin_log enable row level security;
create policy ss_read on public.site_settings for select using (true);
create policy su_read on public.suspensions for select using (user_id = auth.uid() or public.has_permission('manage_roles'));
create policy fe_read on public.featured for select using (true);
create policy al_read on public.admin_log for select using (public.has_permission('manage_roles'));
-- Changes happen only through the functions below, which check permission and keep a record
revoke insert, update, delete on public.site_settings, public.suspensions, public.featured, public.admin_log from anon, authenticated;

-- A blocked person's homes are hidden, and they cannot post. Unblocking restores everything.
create policy l_not_blocked_user on public.listings as restrictive for select
  using (owner_id = auth.uid() or not public.is_suspended(owner_id) or public.has_permission('moderate_listings'));
create policy l_add_allowed on public.listings as restrictive for insert with check (not public.is_suspended(auth.uid()));
create policy l_edit_allowed on public.listings as restrictive for update using (true) with check (not public.is_suspended(auth.uid()));
create policy m_add_allowed on public.messages as restrictive for insert with check (not public.is_suspended(auth.uid()));
create policy r_add_allowed on public.reports as restrictive for insert with check (not public.is_suspended(auth.uid()));

create function public.log_action(action text, detail text) returns void language sql security definer set search_path = public as
$$ insert into admin_log (actor_id, action, detail) values (auth.uid(), action, left(detail, 300)) $$;
revoke execute on function public.log_action(text,text) from public, anon, authenticated;

create function public.save_setting(k text, v text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not has_permission('manage_site') then raise exception 'Not allowed'; end if;
  insert into site_settings (key, value) values (k, trim(v)) on conflict (key) do update set value = excluded.value;
  perform log_action('Changed a website setting', k || ': ' || trim(v));
end $$;

create function public.suspend_user(target uuid, block boolean, reason text) returns void
language plpgsql security definer set search_path = public as $$
declare who text;
begin
  if not has_permission('manage_roles') then raise exception 'Not allowed'; end if;
  select name into who from profiles where id = target;
  if who is null then raise exception 'User not found'; end if;
  if block then
    if exists(select 1 from user_roles where user_id = target and role = 'admin') then
      raise exception 'Remove the admin role before blocking this person';
    end if;
    insert into suspensions (user_id, reason) values (target, left(trim(coalesce(reason, '')), 300)) on conflict do nothing;
    perform log_action('Blocked a user', who);
  else
    delete from suspensions where user_id = target;
    perform log_action('Unblocked a user', who);
  end if;
end $$;

create function public.set_role(target uuid, which text, give boolean) returns void
language plpgsql security definer set search_path = public as $$
declare who text;
begin
  if not has_permission('manage_roles') then raise exception 'Not allowed'; end if;
  if which not in ('admin','support','agency') then raise exception 'That role is set automatically'; end if;
  if target = auth.uid() and which = 'admin' and not give then raise exception 'You cannot remove your own admin role'; end if;
  select name into who from profiles where id = target;
  if who is null then raise exception 'User not found'; end if;
  if give then
    if which = 'admin' and is_suspended(target) then raise exception 'Unblock this person first'; end if;
    insert into user_roles (user_id, role) values (target, which) on conflict do nothing;
  else
    delete from user_roles where user_id = target and role = which;
  end if;
  perform log_action(case when give then 'Gave a role' else 'Removed a role' end, who || ': ' || which);
end $$;

create function public.broadcast(body text, link text) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not has_permission('manage_site') then raise exception 'Not allowed'; end if;
  if char_length(trim(body)) not between 3 and 200 then raise exception 'Write 3 to 200 characters'; end if;
  -- only pages on this website
  if link !~ '^/([A-Za-z0-9_-][A-Za-z0-9/_-]*)?$' then raise exception 'Use a page on this website, like /properties'; end if;
  insert into notifications (user_id, body, link)
    select p.id, trim(broadcast.body), broadcast.link from profiles p where not is_suspended(p.id);
  get diagnostics n = row_count;
  perform log_action('Sent an announcement to ' || n || ' people', trim(body));
  return n;
end $$;

create function public.set_featured(listing bigint, value boolean) returns void
language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if not has_permission('moderate_listings') then raise exception 'Not allowed'; end if;
  select title into t from listings where id = listing;
  if value then
    if not is_open(listing) then raise exception 'Only live listings can be featured'; end if;
    insert into featured (listing_id) values (listing) on conflict do nothing;
  else
    delete from featured where listing_id = listing;
  end if;
  perform log_action(case when value then 'Featured a listing' else 'Removed a featured listing' end, t);
end $$;

-- Hiding a listing is recorded too
create or replace function public.set_blocked(listing bigint, value boolean) returns void
language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if not has_permission('moderate_listings') then raise exception 'Not allowed'; end if;
  update listings set blocked = value where id = listing returning title into t;
  if t is not null then perform log_action(case when value then 'Hid a listing' else 'Unhid a listing' end, t); end if;
end $$;

revoke execute on function public.save_setting(text,text), public.suspend_user(uuid,boolean,text), public.set_role(uuid,text,boolean),
  public.broadcast(text,text), public.set_featured(bigint,boolean) from public, anon;
grant execute on function public.save_setting(text,text), public.suspend_user(uuid,boolean,text), public.set_role(uuid,text,boolean),
  public.broadcast(text,text), public.set_featured(bigint,boolean) to authenticated;

commit;
