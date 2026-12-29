-- Deposit records, agent earnings and promo banners. Run once in Supabase after 0007.
-- RentSpace only records money here. It never receives or holds it.
begin;

create table public.deposits (
  id bigint generated always as identity primary key,
  listing_id bigint references public.listings on delete set null,
  home text not null,
  landlord_id uuid not null references public.profiles on delete cascade,
  tenant_id uuid not null references public.profiles on delete cascade,
  amount int not null check (amount between 1 and 10000000),
  returned int check (returned between 0 and amount),
  status text not null default 'waiting' check (status in ('waiting','held','returned','disputed','settled')),
  deduction text not null default '',
  dispute text not null default '',
  decision text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index deposits_open on public.deposits (listing_id, tenant_id) where status <> 'settled';
alter table public.deposits enable row level security;
create policy dp_read on public.deposits for select
  using (auth.uid() in (landlord_id, tenant_id) or public.has_permission('handle_support'));
revoke insert, update, delete on public.deposits from anon, authenticated;

-- Only for a tenant who wrote to the landlord about this home
create function public.record_deposit(listing bigint, tenant uuid, birr int) returns void
language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if auth.uid() is null or is_suspended(auth.uid()) or not owns_listing(listing) then raise exception 'Not allowed'; end if;
  if birr is null or birr not between 1 and 10000000 then raise exception 'Write the amount in whole birr'; end if;
  if not exists(select 1 from messages where listing_id = listing and renter_id = tenant and sender_id = tenant) then
    raise exception 'Choose a tenant who has messaged you about this home';
  end if;
  if exists(select 1 from deposits d where d.listing_id = listing and d.tenant_id = tenant and d.status <> 'settled') then
    raise exception 'This tenant already has an open deposit for this home';
  end if;
  select title into t from listings where id = listing;
  insert into deposits (listing_id, home, landlord_id, tenant_id, amount) values (listing, t, auth.uid(), tenant, birr);
  insert into notifications (user_id, body, link)
    values (tenant, left('Please confirm your deposit of ' || birr || ' ETB for ' || t, 200), '/deposits');
end $$;

-- The tenant agrees or disagrees, first with the amount and later with what came back
create function public.answer_deposit(deposit bigint, agree boolean, reason text) returns void
language plpgsql security definer set search_path = public as $$
declare d deposits;
begin
  select * into d from deposits where id = deposit and tenant_id = auth.uid() for update;
  if d.id is null or d.status not in ('waiting','returned') then raise exception 'There is nothing to answer here'; end if;
  if not agree and char_length(trim(coalesce(reason, ''))) < 3 then raise exception 'Say what is wrong'; end if;
  update deposits set updated_at = now(),
    status = case when not agree then 'disputed' when d.status = 'waiting' then 'held' else 'settled' end,
    dispute = case when agree then dispute else left(trim(reason), 500) end
    where id = d.id;
  insert into notifications (user_id, body, link)
    values (d.landlord_id, left(case when agree then 'Your tenant agreed: ' else 'Your tenant disputes the deposit: ' end || d.home, 200), '/deposits');
end $$;

create function public.return_deposit(deposit bigint, birr int, reason text) returns void
language plpgsql security definer set search_path = public as $$
declare d deposits;
begin
  select * into d from deposits where id = deposit and landlord_id = auth.uid() for update;
  if d.id is null or d.status <> 'held' then raise exception 'This deposit cannot be returned now'; end if;
  if birr is null or birr not between 0 and d.amount then raise exception 'Return between 0 and the full deposit'; end if;
  if birr < d.amount and char_length(trim(coalesce(reason, ''))) < 3 then raise exception 'Say why part of the deposit is kept'; end if;
  update deposits set status = 'returned', returned = birr, updated_at = now(),
    deduction = case when birr < d.amount then left(trim(reason), 500) else '' end where id = d.id;
  insert into notifications (user_id, body, link)
    values (d.tenant_id, left('Please confirm you received ' || birr || ' ETB back for ' || d.home, 200), '/deposits');
end $$;

create function public.settle_dispute(deposit bigint, verdict text) returns void
language plpgsql security definer set search_path = public as $$
declare d deposits;
begin
  if not has_permission('handle_support') then raise exception 'Not allowed'; end if;
  if char_length(trim(coalesce(verdict, ''))) < 3 then raise exception 'Write your decision'; end if;
  update deposits set status = 'settled', decision = left(trim(verdict), 500), updated_at = now()
    where id = deposit and status = 'disputed' returning * into d;
  if d.id is null then raise exception 'This deposit is not in dispute'; end if;
  insert into notifications (user_id, body, link)
    select u, left('RentSpace decided the deposit dispute: ' || d.home, 200), '/deposits' from unnest(array[d.landlord_id, d.tenant_id]) u;
  perform log_action('Decided a deposit dispute', d.home);
end $$;

-- What RentSpace owes agents who bring tenants. The admin sends the money and records it here.
create table public.agent_shares (
  id bigint generated always as identity primary key,
  agent_id uuid not null references public.profiles on delete cascade,
  listing_id bigint references public.listings on delete set null,
  amount int not null check (amount between 1 and 10000000),
  note text not null check (char_length(note) between 3 and 200),
  status text not null default 'owed' check (status in ('owed','paid','cancelled')),
  reference text not null default '',
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
alter table public.agent_shares enable row level security;
create policy as_read on public.agent_shares for select using (agent_id = auth.uid() or public.is_admin());
revoke insert, update, delete on public.agent_shares from anon, authenticated;

create function public.add_share(agent uuid, listing bigint, birr int, reason text) returns void
language plpgsql security definer set search_path = public as $$
declare who text;
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  if not exists(select 1 from user_roles where user_id = agent and role = 'agency') then raise exception 'Choose an agent'; end if;
  if birr is null or birr not between 1 and 10000000 then raise exception 'Write the amount in whole birr'; end if;
  if char_length(trim(coalesce(reason, ''))) not between 3 and 200 then raise exception 'Say what this is for, in 3 to 200 characters'; end if;
  insert into agent_shares (agent_id, listing_id, amount, note) values (agent, listing, birr, trim(reason));
  insert into notifications (user_id, body, link) values (agent, 'You earned ' || birr || ' ETB', '/earnings');
  select name into who from profiles where id = agent;
  perform log_action('Added an agent share', who || ': ' || birr || ' ETB');
end $$;

create function public.close_share(share bigint, paid boolean, proof text) returns void
language plpgsql security definer set search_path = public as $$
declare s agent_shares;
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  if paid and char_length(trim(coalesce(proof, ''))) < 3 then raise exception 'Write the transfer reference'; end if;
  update agent_shares set status = case when paid then 'paid' else 'cancelled' end, closed_at = now(),
    reference = case when paid then left(trim(proof), 100) else '' end
    where id = share and status = 'owed' returning * into s;
  if s.id is null then raise exception 'This share is already closed'; end if;
  insert into notifications (user_id, body, link)
    values (s.agent_id, case when paid then 'Paid to you: ' else 'Cancelled: ' end || s.amount || ' ETB', '/earnings');
  perform log_action(case when paid then 'Marked an agent share paid' else 'Cancelled an agent share' end, s.amount || ' ETB');
end $$;

-- The owner's own adverts on the home page
create table public.promos (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 3 and 60),
  body text not null default '' check (char_length(body) <= 140),
  link text not null check (link ~ '^(/([A-Za-z0-9_-][A-Za-z0-9/_?=&-]*)?|https://[A-Za-z0-9.-]+(/[^\s]*)?)$' and char_length(link) <= 300),
  image text not null default '' check (image = '' or image ~ '^https://[a-z0-9-]+\.supabase\.co/storage/v1/object/public/photos/[0-9a-f-]+/[A-Za-z0-9-]+\.jpg$'),
  starts date not null,
  ends date not null check (ends >= starts),
  created_at timestamptz not null default now()
);
alter table public.promos enable row level security;
create policy pr_read on public.promos for select using (
  (now() at time zone 'Africa/Addis_Ababa')::date between starts and ends or public.has_permission('manage_site'));
create policy pr_add on public.promos for insert with check (public.has_permission('manage_site'));
create policy pr_del on public.promos for delete using (public.has_permission('manage_site'));
revoke update on public.promos from anon, authenticated;

revoke execute on function public.record_deposit(bigint,uuid,int), public.answer_deposit(bigint,boolean,text),
  public.return_deposit(bigint,int,text), public.settle_dispute(bigint,text),
  public.add_share(uuid,bigint,int,text), public.close_share(bigint,boolean,text) from public, anon;
grant execute on function public.record_deposit(bigint,uuid,int), public.answer_deposit(bigint,boolean,text),
  public.return_deposit(bigint,int,text), public.settle_dispute(bigint,text),
  public.add_share(uuid,bigint,int,text), public.close_share(bigint,boolean,text) to authenticated;

commit;
