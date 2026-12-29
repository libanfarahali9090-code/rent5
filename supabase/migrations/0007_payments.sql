-- Stage 7: payments for RentSpace's own services. Run once in Supabase after 0006.
begin;

alter table public.site_settings drop constraint site_settings_key_check;
alter table public.site_settings add constraint site_settings_key_check
  check (key in ('announcement','announcement_on','contact_email','contact_phone','featured_price','plan_price'));
-- A price is whole birr, or empty to leave that payment switched off
alter table public.site_settings add constraint site_settings_price_check
  check (key not in ('featured_price','plan_price') or value ~ '^([1-9][0-9]{0,6})?$');

-- Empty means featured by an administrator, with no end date
alter table public.featured add column expires_at timestamptz;

create table public.plans (
  user_id uuid primary key references public.profiles on delete cascade,
  until timestamptz not null
);
create table public.payments (
  id bigint generated always as identity primary key,
  tx_ref text not null unique default 'rs-' || replace(gen_random_uuid()::text, '-', ''),
  user_id uuid references public.profiles on delete set null,
  kind text not null check (kind in ('featured','plan')),
  listing_id bigint references public.listings on delete set null,
  amount int not null check (amount > 0),
  status text not null default 'pending' check (status in ('pending','paid')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
alter table public.plans enable row level security;
alter table public.payments enable row level security;
create policy pl_read on public.plans for select using (user_id = auth.uid() or public.is_admin());
create policy pay_read on public.payments for select using (user_id = auth.uid() or public.is_admin());
revoke insert, update, delete on public.plans, public.payments from anon, authenticated;

-- True when no plan is charged for, or this person has one
create function public.plan_ok() returns boolean language sql stable security definer set search_path = public as $$
  select not exists(select 1 from site_settings where key = 'plan_price' and value <> '')
    or is_admin() or exists(select 1 from plans where user_id = auth.uid() and until > now())
$$;
create policy l_add_plan on public.listings as restrictive for insert with check (public.plan_ok());

-- The price always comes from the settings, never from the browser
create function public.start_payment(what text, listing bigint) returns table (ref text, birr int)
language plpgsql security definer set search_path = public as $$
declare price int;
begin
  if auth.uid() is null or is_suspended(auth.uid()) then raise exception 'Not allowed'; end if;
  if what not in ('featured','plan') then raise exception 'Unknown payment'; end if;
  select nullif(value, '')::int into price from site_settings where key = what || '_price';
  if price is null then raise exception 'This payment is not switched on'; end if;
  if (select count(*) from payments where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many attempts. Try again in an hour.';
  end if;
  if what = 'featured' then
    if not (owns_listing(listing) and is_open(listing)) then raise exception 'Only your own live listings can be featured'; end if;
    if exists(select 1 from featured where listing_id = listing and expires_at is null) then raise exception 'This home is already featured'; end if;
    if not exists(select 1 from featured where listing_id = listing and expires_at > now())
      and (select count(*) from featured where expires_at is null or expires_at > now()) >= 24 then
      raise exception 'All featured places are taken. Try again later.';
    end if;
  end if;
  return query insert into payments (user_id, kind, listing_id, amount)
    values (auth.uid(), what, case when what = 'featured' then listing end, price) returning tx_ref, amount;
end $$;

-- Called only by the website's server, after Chapa confirms the money arrived
create function public.complete_payment(ref text, paid numeric, currency text) returns boolean
language plpgsql security definer set search_path = public as $$
declare p payments;
begin
  select * into p from payments where tx_ref = ref for update;
  if p.id is null then return false; end if;
  if p.status = 'paid' then return true; end if;
  if currency is distinct from 'ETB' or paid is null or paid < p.amount then return false; end if;
  update payments set status = 'paid', paid_at = now() where id = p.id;
  if p.kind = 'featured' and p.listing_id is not null then
    insert into featured (listing_id, expires_at) values (p.listing_id, now() + interval '30 days')
    on conflict (listing_id) do update set created_at = now(),
      expires_at = case when featured.expires_at is null then null else greatest(featured.expires_at, now()) + interval '30 days' end;
  elsif p.kind = 'plan' and p.user_id is not null then
    insert into plans (user_id, until) values (p.user_id, now() + interval '30 days')
    on conflict (user_id) do update set until = greatest(plans.until, now()) + interval '30 days';
  end if;
  if p.user_id is not null then
    insert into notifications (user_id, body, link) values (p.user_id, 'Payment received: ' || p.amount || ' ETB', '/billing');
  end if;
  return true;
end $$;

-- A home an administrator features has no end date, even if it was paid for before
create or replace function public.set_featured(listing bigint, value boolean) returns void
language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if not has_permission('moderate_listings') then raise exception 'Not allowed'; end if;
  select title into t from listings where id = listing;
  if value then
    if not is_open(listing) then raise exception 'Only live listings can be featured'; end if;
    insert into featured (listing_id) values (listing) on conflict (listing_id) do update set expires_at = null, created_at = now();
  else
    delete from featured where listing_id = listing;
  end if;
  perform log_action(case when value then 'Featured a listing' else 'Removed a featured listing' end, t);
end $$;

revoke execute on function public.start_payment(text,bigint) from public, anon;
grant execute on function public.start_payment(text,bigint) to authenticated;
revoke execute on function public.complete_payment(text,numeric,text) from public, anon, authenticated;
grant execute on function public.complete_payment(text,numeric,text) to service_role;

commit;
