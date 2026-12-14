-- Apply in the user's private Supabase project. The website receives only a
-- publishable key. A per-device upload credential is hashed by the Edge Function.
create table if not exists public.bg_game_journals (
 owner_id text not null check(owner_id ~ '^[a-f0-9]{64}$'),
 id uuid not null,
 revision integer not null check (revision between 1 and 3000),
 profile text not null,
 engine text not null,
 mode text not null,
 status text not null,
 payload jsonb not null,
 received_at timestamptz not null default now(),
 primary key (owner_id,id)
);
alter table public.bg_game_journals enable row level security;
revoke all on public.bg_game_journals from anon, authenticated;
-- There are deliberately no browser SELECT policies. Only the project owner
-- and trusted server administration can read game logs for analysis.

create or replace function public.bg_ingest_game(game jsonb, owner_key text)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
 uploader text := owner_key;
 game_id uuid;
 rev integer;
 saved_revision integer;
begin
 if uploader is null or uploader !~ '^[a-f0-9]{64}$' then
  raise exception 'Authentication required' using errcode='42501';
 end if;
 if jsonb_typeof(game) <> 'object' or octet_length(game::text) > 1500000 then
  raise exception 'Invalid journal size';
 end if;
 game_id := (game->>'id')::uuid;
 rev := (game->>'revision')::integer;
 if coalesce((game->>'schema')::integer,0) <> 1 or rev not between 1 and 3000
  or coalesce(game->>'profile','') !~ '^[a-z][a-z0-9_-]{0,31}$'
  or coalesce(game->>'mode','') not in ('ai','two','train')
  or coalesce(game->>'status','') not in ('in_progress','completed','abandoned')
  or coalesce((game->>'level')::integer,0) not between 1 and 10
  or length(coalesce(game->>'engine','')) not between 1 and 80
  or jsonb_typeof(game->'events') is distinct from 'array' then
  raise exception 'Invalid game metadata';
 end if;
 if jsonb_array_length(game->'events') <> rev or exists (
  select 1 from jsonb_array_elements(game->'events') with ordinality as e(value,n)
  where coalesce((e.value->>'seq')::integer,0) <> e.n
   or coalesce(e.value->>'type','') not in
    ('start','roll','move','turn_end','decision','flag','undo','resume','result','abandon','level')
 ) then
  raise exception 'Invalid event sequence';
 end if;
 if not exists (select 1 from public.bg_game_journals where owner_id=uploader and id=game_id)
  and (select count(*) from public.bg_game_journals where owner_id=uploader) >= 2000 then
  raise exception 'Device journal limit reached';
 end if;
 insert into public.bg_game_journals(owner_id,id,revision,profile,engine,mode,status,payload)
 values(uploader,game_id,rev,game->>'profile',game->>'engine',game->>'mode',game->>'status',game)
 on conflict (owner_id,id) do update set
  revision=excluded.revision,profile=excluded.profile,engine=excluded.engine,
  mode=excluded.mode,status=excluded.status,payload=excluded.payload,received_at=now()
 where public.bg_game_journals.revision < excluded.revision;
 select revision into saved_revision from public.bg_game_journals
 where owner_id=uploader and id=game_id;
 return jsonb_build_object('id',game_id,'revision',saved_revision);
end;
$$;
revoke all on function public.bg_ingest_game(jsonb,text) from public, anon, authenticated;
grant all on public.bg_game_journals to service_role;
grant execute on function public.bg_ingest_game(jsonb,text) to service_role;
create index if not exists bg_game_journals_analysis
 on public.bg_game_journals(profile,engine,status);
