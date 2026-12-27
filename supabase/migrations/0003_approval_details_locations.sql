-- Stage 3. Run once in Supabase after 0002: SQL Editor > New query > paste > Run.
begin;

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

commit;
