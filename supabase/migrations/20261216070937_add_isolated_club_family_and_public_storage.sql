create table public.club_family_config (
 id boolean primary key default true check(id),
 salt text not null, pin_hash text not null,
 profiles jsonb not null
);
create table public.club_family_sessions (
 token_hash text primary key, expires_at timestamptz not null
);
create table public.club_gate_limits (
 bucket text primary key, opened_at timestamptz not null default now(), attempts integer not null
);
create table public.club_practice (
 id uuid primary key, owner_id text not null,
 audience text not null check(audience in ('public','family')),
 profile text not null, game text not null check(game in ('chess','backgammon','draughts')),
 lesson smallint not null check(lesson between 1 and 10),
 task smallint not null check(task between 1 and 3),
 outcome text not null check(outcome in ('wrong_piece','illegal','wrong_target','hint','solved','assisted','win','draw','loss')),
 practiced_at timestamptz not null, received_at timestamptz not null default now()
);
alter table public.club_family_config enable row level security;
alter table public.club_family_sessions enable row level security;
alter table public.club_gate_limits enable row level security;
alter table public.club_practice enable row level security;
revoke all on public.club_family_config, public.club_family_sessions, public.club_gate_limits, public.club_practice from public,anon,authenticated;
grant all on public.club_family_config, public.club_family_sessions, public.club_gate_limits, public.club_practice to service_role;
create function public.club_gate_attempt(bucket_key text) returns boolean
language plpgsql security invoker set search_path='' as $$
declare attempts_now integer;
begin
 insert into public.club_gate_limits(bucket,attempts) values(bucket_key,1)
 on conflict(bucket) do update set
 attempts=case when public.club_gate_limits.opened_at < now()-interval '15 minutes' then 1 else public.club_gate_limits.attempts+1 end,
 opened_at=case when public.club_gate_limits.opened_at < now()-interval '15 minutes' then now() else public.club_gate_limits.opened_at end
 returning attempts into attempts_now;
 return attempts_now<=8;
end;$$;
revoke all on function public.club_gate_attempt(text) from public,anon,authenticated;
grant execute on function public.club_gate_attempt(text) to service_role;
-- Apply in the user's private Supabase project. The website receives only a
-- publishable key. A per-device upload credential is hashed by the Edge Function.
create table if not exists public.club_game_journals (
 owner_id text not null check(owner_id ~ '^[a-f0-9]{64}$'),
 id uuid not null,
 revision integer not null check (revision between 1 and 3000),
 profile text not null,
 engine text not null,
 mode text not null,
 status text not null,
 payload jsonb not null,
 audience text not null check(audience in ('public','family')),
 received_at timestamptz not null default now(),
 primary key (owner_id,id)
);
alter table public.club_game_journals enable row level security;
revoke all on public.club_game_journals from anon, authenticated;
-- There are deliberately no browser SELECT policies. Only the project owner
-- and trusted server administration can read game logs for analysis.

create or replace function public.club_ingest_game(game jsonb, owner_key text)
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
  or coalesce((game->>'level')::integer,0) not between 1 and 11
  or length(coalesce(game->>'engine','')) not between 1 and 80
  or jsonb_typeof(game->'events') is distinct from 'array' then
  raise exception 'Invalid game metadata';
 end if;
 if jsonb_array_length(game->'events') <> rev or exists (
  select 1 from jsonb_array_elements(game->'events') with ordinality as e(value,n)
  where coalesce((e.value->>'seq')::integer,0) <> e.n
   or coalesce(e.value->>'type','') not in
    ('start','roll','move','turn_end','decision','flag','undo','resume','result','abandon','level','cube','match')
 ) then
  raise exception 'Invalid event sequence';
 end if;
 if coalesce(game->>'audience','') not in ('family','public') then raise exception 'Invalid audience'; end if;
 if not exists (select 1 from public.club_game_journals where owner_id=uploader and id=game_id)
  and (select count(*) from public.club_game_journals where owner_id=uploader) >= 2000 then
  raise exception 'Device journal limit reached';
 end if;
 insert into public.club_game_journals(owner_id,id,revision,profile,engine,mode,status,payload,audience)
 values(uploader,game_id,rev,game->>'profile',game->>'engine',game->>'mode',game->>'status',game,game->>'audience')
 on conflict (owner_id,id) do update set
  revision=excluded.revision,profile=excluded.profile,engine=excluded.engine,
  mode=excluded.mode,status=excluded.status,payload=excluded.payload,audience=excluded.audience,received_at=now()
 where public.club_game_journals.revision < excluded.revision;
 select revision into saved_revision from public.club_game_journals
 where owner_id=uploader and id=game_id;
 return jsonb_build_object('id',game_id,'revision',saved_revision);
end;
$$;
revoke all on function public.club_ingest_game(jsonb,text) from public, anon, authenticated;
grant all on public.club_game_journals to service_role;
grant execute on function public.club_ingest_game(jsonb,text) to service_role;
create index if not exists club_game_journals_analysis
 on public.club_game_journals(profile,engine,status);
