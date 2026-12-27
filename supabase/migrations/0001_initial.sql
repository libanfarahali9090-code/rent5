-- RentSpace database. Run once in Supabase: SQL Editor > New query > paste > Run.
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default 'User' check (char_length(name) between 1 and 80),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.listings (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references public.profiles on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  type text not null check (type in ('Room','Apartment','House','Shared room','Studio','Commercial')),
  city text not null default 'Valencia',
  area text not null,
  price int not null check (price between 1 and 100000),
  beds int not null default 1 check (beds between 0 and 50),
  baths int not null default 1 check (baths between 0 and 50),
  size int not null check (size between 1 and 100000),
  description text not null default '' check (char_length(description) <= 4000),
  amenities text[] not null default '{}',
  photos text[] not null default '{}' check (cardinality(photos) <= 8),
  lat double precision, lng double precision,
  reference_index text not null default '',
  registry_number text not null default '',
  published boolean not null default true,
  blocked boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.bookings (
  id bigint generated always as identity primary key,
  listing_id bigint not null references public.listings on delete restrict,
  renter_id uuid not null default auth.uid() references public.profiles on delete cascade,
  move_in date not null,
  move_out date not null,
  reason text not null check (char_length(reason) between 3 and 500),
  status text not null default 'requested' check (status in ('requested','approved','declined','cancelled')),
  created_at timestamptz not null default now(),
  check (move_out - move_in > 31 and move_out <= (move_in + interval '12 months')::date)
);

create table public.messages (
  id bigint generated always as identity primary key,
  listing_id bigint not null references public.listings on delete cascade,
  renter_id uuid not null references public.profiles on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table public.favorites (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  listing_id bigint not null references public.listings on delete cascade,
  primary key (user_id, listing_id)
);

create table public.reports (
  id bigint generated always as identity primary key,
  listing_id bigint not null references public.listings on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  reason text not null check (char_length(reason) between 3 and 500),
  created_at timestamptz not null default now()
);

-- Helpers (security definer: they read tables without tripping row rules)
create function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select coalesce((select is_admin from profiles where id = auth.uid()), false) $$;
create function public.owns_listing(l bigint) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from listings where id = l and owner_id = auth.uid()) $$;
create function public.is_open(l bigint) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from listings where id = l and published and not blocked) $$;
create function public.has_contact(l bigint, r uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from messages where listing_id = l and renter_id = r)
       or exists(select 1 from bookings where listing_id = l and renter_id = r) $$;
create function public.has_booked(l bigint) returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from bookings where listing_id = l and renter_id = auth.uid()) $$;

-- A profile is created automatically at sign-up
create function public.new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name)
  values (new.id, left(coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), 'User'), 80));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.new_user();

-- Row level security: who can see and change what
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.bookings enable row level security;
alter table public.messages enable row level security;
alter table public.favorites enable row level security;
alter table public.reports enable row level security;

create policy p_read on public.profiles for select using (true);
create policy p_edit on public.profiles for update using (id = auth.uid());

create policy l_read on public.listings for select
  using ((published and not blocked) or owner_id = auth.uid() or public.is_admin() or public.has_booked(id));
create policy l_add on public.listings for insert with check (owner_id = auth.uid());
create policy l_edit on public.listings for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy l_del on public.listings for delete using (owner_id = auth.uid());

create policy b_read on public.bookings for select using (renter_id = auth.uid() or public.owns_listing(listing_id));
create policy b_add on public.bookings for insert with check (
  renter_id = auth.uid() and status = 'requested' and public.is_open(listing_id) and not public.owns_listing(listing_id));

create policy m_read on public.messages for select using (renter_id = auth.uid() or public.owns_listing(listing_id));
create policy m_add on public.messages for insert with check (
  sender_id = auth.uid() and (
    (renter_id = auth.uid() and not public.owns_listing(listing_id)
      and (public.is_open(listing_id) or public.has_contact(listing_id, renter_id)))
    or (public.owns_listing(listing_id) and renter_id <> auth.uid() and public.has_contact(listing_id, renter_id))));

create policy f_all on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy r_add on public.reports for insert with check (user_id = auth.uid());
create policy r_read on public.reports for select using (public.is_admin());
create policy r_del on public.reports for delete using (public.is_admin());

-- Column permissions: users can never set is_admin, blocked or a booking status directly
revoke insert, update on public.profiles, public.listings, public.bookings from anon, authenticated;
grant update (name) on public.profiles to authenticated;
grant insert (title,type,city,area,price,beds,baths,size,description,amenities,photos,lat,lng,reference_index,registry_number,published)
  on public.listings to authenticated;
grant update (title,type,city,area,price,beds,baths,size,description,amenities,photos,lat,lng,reference_index,registry_number,published)
  on public.listings to authenticated;
grant insert (listing_id,move_in,move_out,reason) on public.bookings to authenticated;

-- Booking decisions
create function public.set_booking(booking bigint, new_status text) returns void
language plpgsql security definer set search_path = public as $$
declare b bookings; owner uuid;
begin
  select * into b from bookings where id = booking;
  if not found then raise exception 'Booking not found'; end if;
  select owner_id into owner from listings where id = b.listing_id for update;
  select * into b from bookings where id = booking for update;
  if auth.uid() = owner and b.status = 'requested' and new_status in ('approved','declined') then
    if new_status = 'approved' and exists(select 1 from bookings where listing_id = b.listing_id and status = 'approved'
        and daterange(move_in, move_out) && daterange(b.move_in, b.move_out)) then
      raise exception 'Those dates overlap an approved booking';
    end if;
  elsif not (auth.uid() = b.renter_id and b.status in ('requested','approved') and new_status = 'cancelled') then
    raise exception 'Not allowed';
  end if;
  update bookings set status = new_status where id = booking;
end $$;

-- Admin moderation
create function public.set_blocked(listing bigint, value boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  update listings set blocked = value where id = listing;
end $$;
revoke execute on function public.set_booking(bigint,text), public.set_blocked(bigint,boolean) from public, anon;
grant execute on function public.set_booking(bigint,text), public.set_blocked(bigint,boolean) to authenticated;

-- Photo storage: public to view, each user writes only to their own folder
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos','photos',true,2097152,array['image/jpeg']);
create policy ph_add on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy ph_read on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy ph_del on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
