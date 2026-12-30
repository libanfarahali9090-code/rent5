-- Idempotency keys: a form sent twice is only carried out once. Run once in Supabase after 0008.
begin;

create table public.request_keys (
  key uuid primary key,
  user_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now()
);
create index request_keys_old on public.request_keys (user_id, created_at);
alter table public.request_keys enable row level security;
revoke all on public.request_keys from anon, authenticated;

-- False means this exact request was already taken
create function public.claim_key(k uuid) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return true; end if;
  delete from request_keys where user_id = auth.uid() and created_at < now() - interval '1 day';
  insert into request_keys (key, user_id) values (k, auth.uid()) on conflict do nothing;
  return found;
end $$;
-- Given back when the request failed, so it can be tried again
create function public.release_key(k uuid) returns void language sql security definer set search_path = public as
$$ delete from request_keys where key = k and user_id = auth.uid() $$;

revoke execute on function public.claim_key(uuid), public.release_key(uuid) from public, anon;
grant execute on function public.claim_key(uuid), public.release_key(uuid) to authenticated;

commit;
