-- Anonymous clients can submit bounded practice events, never query results.
create table public.chess_practice (
 id uuid primary key,
 profile text not null check(profile in ('emil','nur','dad')),
 lesson smallint not null check(lesson between 1 and 10),
 task smallint not null check(task between 1 and 3),
 outcome text not null check(outcome in ('wrong_piece','illegal','wrong_target','hint','solved','assisted','win','draw','loss')),
 practiced_at timestamptz not null,
 received_at timestamptz not null default now()
);
alter table public.chess_practice enable row level security;
revoke all on public.chess_practice from public, anon, authenticated;
grant insert(id,profile,lesson,task,outcome,practiced_at) on public.chess_practice to anon;
create policy practice_submit on public.chess_practice for insert to anon
 with check (practiced_at <= now()+interval '1 day');
