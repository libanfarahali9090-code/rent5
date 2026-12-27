-- Stage 2. Run once in Supabase: SQL Editor > New query > paste > Run. Run it just before publishing the new site.
begin;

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

commit;
