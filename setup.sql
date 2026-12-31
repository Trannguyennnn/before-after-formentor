begin;

create schema if not exists ba_private;
revoke all on schema ba_private from public, anon, authenticated;
create table if not exists ba_private.docs (
  id text primary key check (id ~ '^[0-9a-f]{32}$'),
  rev bigint not null check (rev between 1 and 9007199254740991),
  data jsonb not null
);
alter table ba_private.docs enable row level security;
revoke all on ba_private.docs from public, anon, authenticated;

create or replace function public.ba_load(p_key text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('rev', rev, 'data', data)
  from ba_private.docs where id = p_key;
$$;

create or replace function public.ba_revision(p_key text) returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce((select rev from ba_private.docs where id = p_key), 0);
$$;

-- Zero means no row matched the expected revision.
create or replace function public.ba_save(p_key text, p_rev bigint, p_data jsonb) returns bigint
language plpgsql security definer set search_path = '' as $$
declare next_rev bigint;
begin
  if p_rev = 0 then
    insert into ba_private.docs (id, rev, data)
    values (p_key, 1, coalesce(p_data, 'null'::jsonb))
    on conflict (id) do nothing returning rev into next_rev;
  else
    update ba_private.docs set rev = rev + 1, data = coalesce(p_data, 'null'::jsonb)
    where id = p_key and rev = p_rev returning rev into next_rev;
  end if;
  return coalesce(next_rev, 0);
end;
$$;

revoke all on function public.ba_load(text), public.ba_revision(text),
  public.ba_save(text, bigint, jsonb) from public, anon, authenticated;
grant execute on function public.ba_load(text), public.ba_revision(text),
  public.ba_save(text, bigint, jsonb) to anon;

commit;
