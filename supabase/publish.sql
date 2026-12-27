-- RentSpace update: migrations 0002-0004 in one go. Run once. If it errors, nothing changes.
begin;
-- Stage 2. Run once in Supabase: SQL Editor > New query > paste > Run. Run it just before publishing the new site.

-- Ethiopia defaults and birr-sized rents
alter table public.listings alter column city set default 'Addis Ababa';
alter table public.listings drop constraint listings_price_check;
alter table public.listings add constraint listings_price_check check (price between 1 and 100000000);
create index listings_browse on public.listings (city, type, price) where published and not blocked;
create index listings_owner on public.listings (owner_id);
create index messages_thread on public.messages (listing_id, renter_id, created_at);
create index bookings_listing on public.bookings (listing_id);

-- Roles and permissions
create table public.roles (name text primary key);
create table public.permissions (name text primary key);
create table public.role_permissions (
  role text not null references public.roles on delete cascade,
  permission text not null references public.permissions on delete cascade,
  primary key (role, permission)
);
create table public.user_roles (
  user_id uuid not null references public.profiles on delete cascade,
  role text not null references public.roles,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);
insert into public.roles values ('tenant'), ('landlord'), ('agency'), ('support'), ('admin');
insert into public.permissions values ('moderate_listings'), ('view_reports'), ('view_members'), ('manage_roles');
insert into public.role_permissions
  select 'admin', name from public.permissions
  union all select 'support', 'view_reports' union all select 'support', 'view_members';

insert into public.user_roles (user_id, role)
  select id, 'tenant' from public.profiles
  union select id, 'admin' from public.profiles where is_admin
  union select owner_id, 'landlord' from public.listings;

create function public.has_permission(p text) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from user_roles u join role_permissions r on r.role = u.role where u.user_id = auth.uid() and r.permission = p) $$;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from user_roles where user_id = auth.uid() and role = 'admin') $$;

create function public.default_role() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into user_roles (user_id, role) values (new.id, 'tenant') on conflict do nothing; return new; end $$;
create trigger profile_role after insert on public.profiles for each row execute function public.default_role();
create function public.landlord_role() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into user_roles (user_id, role) values (new.owner_id, 'landlord') on conflict do nothing; return new; end $$;
create trigger listing_role after insert on public.listings for each row execute function public.landlord_role();

alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;
create policy ur_read on public.user_roles for select using (user_id = auth.uid() or public.has_permission('manage_roles'));
create policy ur_add on public.user_roles for insert with check (public.has_permission('manage_roles'));
create policy ur_del on public.user_roles for delete using (public.has_permission('manage_roles'));

drop policy r_read on public.reports;
drop policy r_del on public.reports;
create policy r_read on public.reports for select using (public.has_permission('view_reports'));
create policy r_del on public.reports for delete using (public.has_permission('moderate_listings'));
create or replace function public.set_blocked(listing bigint, value boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not has_permission('moderate_listings') then raise exception 'Not allowed'; end if;
  update listings set blocked = value where id = listing;
end $$;

-- Only public profile fields can be read (not who is an admin)
revoke select on public.profiles from anon, authenticated;
grant select (id, name, created_at) on public.profiles to anon, authenticated;

-- Online booking is off until the legal rules are confirmed
revoke insert on public.bookings from anon, authenticated;

-- Users cannot choose message or report timestamps (that would dodge the limits below)
revoke insert, update on public.messages, public.reports from anon, authenticated;
grant insert (listing_id, renter_id, body) on public.messages to authenticated;
grant insert (listing_id, reason) on public.reports to authenticated;

-- Rate limits
create function public.rate_limit() returns trigger language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null then return new; end if;
  -- one request at a time per user, so parallel requests cannot slip past
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text || tg_table_name));
  if tg_table_name = 'messages' then
    select count(*) into n from messages where sender_id = auth.uid() and created_at > now() - interval '1 minute';
    if n >= 20 then raise exception 'Too many messages. Please wait a minute.'; end if;
  elsif tg_table_name = 'reports' then
    select count(*) into n from reports where user_id = auth.uid() and created_at > now() - interval '1 day';
    if n >= 10 then raise exception 'Daily report limit reached.'; end if;
  else
    select count(*) into n from listings where owner_id = auth.uid() and created_at > now() - interval '1 day';
    if n >= 10 then raise exception 'Daily listing limit reached.'; end if;
  end if;
  return new;
end $$;
create trigger messages_limit before insert on public.messages for each row execute function public.rate_limit();
create trigger reports_limit before insert on public.reports for each row execute function public.rate_limit();
create trigger listings_limit before insert on public.listings for each row execute function public.rate_limit();

-- Listing photos must be files the owner uploaded to this project's storage
create function public.check_photos() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and (tg_op = 'INSERT' or new.photos is distinct from old.photos) and exists(
    select 1 from unnest(new.photos) p where p !~
      ('^https://[a-z0-9-]+\.supabase\.co/storage/v1/object/public/photos/' || new.owner_id || '/[A-Za-z0-9-]+\.jpg$')
  ) then raise exception 'Invalid photo address'; end if;
  return new;
end $$;
create trigger listings_photos before insert or update on public.listings for each row execute function public.check_photos();

-- Stage 3. Run once in Supabase after 0002: SQL Editor > New query > paste > Run.

-- Listing approval. status is the truth; published is kept in step with it.
alter table public.listings
  add column status text not null default 'draft'
    check (status in ('draft','pending','published','rejected','paused','unavailable','archived')),
  add column approved_at timestamptz,
  add column updated_at timestamptz not null default now(),
  add column rejection_reason text not null default '',
  add column details jsonb not null default '{}'
    check (jsonb_typeof(details) = 'object' and char_length(details::text) <= 3000);
-- Homes that are already live stay live
update public.listings set status = 'published', approved_at = now() where published;
alter table public.listings alter column published set default false;
create index listings_pending on public.listings (updated_at) where status = 'pending';

-- Not security definer on purpose: current_user tells a direct user change from a review
create function public.listing_workflow() returns trigger language plpgsql as $$
declare direct boolean := current_user in ('anon','authenticated');
begin
  if tg_op = 'INSERT' then
    if direct and new.status not in ('draft','pending') then raise exception 'New listings need review'; end if;
  else
    -- Changing what people see means it must be reviewed again
    if (new.title, new.type, new.city, new.area, new.description, new.photos, new.details, new.lat, new.lng)
       is distinct from (old.title, old.type, old.city, old.area, old.description, old.photos, old.details, old.lat, old.lng) then
      new.updated_at := clock_timestamp();
      if direct then
        new.approved_at := null;
        if new.status in ('published','paused','unavailable') then new.status := 'pending'; end if;
      end if;
    end if;
    if direct and new.status is distinct from old.status then
      if new.status = 'rejected' or (new.status in ('published','paused','unavailable') and new.approved_at is null) then
        raise exception 'This listing has not been approved';
      end if;
    end if;
  end if;
  new.published := new.status = 'published';
  return new;
end $$;
create trigger listings_workflow before insert or update on public.listings for each row execute function public.listing_workflow();

revoke insert (published), update (published) on public.listings from authenticated;
grant insert (status, details), update (status, details) on public.listings to authenticated;

create table public.listing_reviews (
  id bigint generated always as identity primary key,
  listing_id bigint not null references public.listings on delete cascade,
  reviewer_id uuid not null references public.profiles on delete cascade,
  decision text not null check (decision in ('approved','rejected')),
  reason text not null default '',
  created_at timestamptz not null default now()
);
alter table public.listing_reviews enable row level security;
create policy lr_read on public.listing_reviews for select
  using (public.has_permission('moderate_listings') or public.owns_listing(listing_id));
revoke insert, update, delete on public.listing_reviews from anon, authenticated;

-- "seen" is the updated_at the reviewer looked at, so a late edit cannot be approved unseen
create function public.review_listing(listing bigint, approve boolean, reason text, seen text) returns void
language plpgsql security definer set search_path = public as $$
declare l listings;
begin
  if not has_permission('moderate_listings') then raise exception 'Not allowed'; end if;
  select * into l from listings where id = listing for update;
  if not found or l.status <> 'pending' then raise exception 'This listing is not waiting for review'; end if;
  if l.updated_at <> seen::timestamptz then raise exception 'The owner changed this listing. Review it again.'; end if;
  if not approve and char_length(trim(coalesce(reason, ''))) < 3 then raise exception 'Give a reason for rejecting'; end if;
  update listings set
    status = case when approve then 'published' else 'rejected' end,
    approved_at = case when approve then now() end,
    rejection_reason = case when approve then '' else left(trim(reason), 500) end
  where id = listing;
  insert into listing_reviews (listing_id, reviewer_id, decision, reason)
    values (listing, auth.uid(), case when approve then 'approved' else 'rejected' end, case when approve then '' else left(trim(reason), 500) end);
end $$;
revoke execute on function public.review_listing(bigint,boolean,text,text) from public, anon;
grant execute on function public.review_listing(bigint,boolean,text,text) to authenticated;

-- Neighbourhoods that administrators can edit
create table public.locations (
  id bigint generated always as identity primary key,
  city text not null check (char_length(city) between 2 and 60),
  area text not null check (char_length(area) between 2 and 60),
  active boolean not null default true
);
create unique index locations_name on public.locations (city, lower(area));
insert into public.locations (city, area)
  select 'Addis Ababa', unnest(array['Bole','Kazanchis','Sarbet','CMC','Ayat','Old Airport','Piassa','Megenagna']);
insert into public.permissions values ('manage_locations');
insert into public.role_permissions values ('admin', 'manage_locations');
alter table public.locations enable row level security;
create policy lo_read on public.locations for select using (active or public.has_permission('manage_locations'));
create policy lo_add on public.locations for insert with check (public.has_permission('manage_locations'));
create policy lo_edit on public.locations for update using (public.has_permission('manage_locations'));

-- Stage 4. Run once in Supabase after 0003: SQL Editor > New query > paste > Run.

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
select 'RentSpace database updated' as result;
