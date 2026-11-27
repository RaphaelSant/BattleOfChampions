-- Battle of Champions: schema inicial (substitui as coleções do Firestore)
--
-- Modelo de acesso: o app é administrado por usuários logados (criados no
-- painel do Supabase). Qualquer usuário autenticado e não anônimo pode ler e
-- alterar os dados do torneio. Visitantes sem login não têm acesso a nada.

-- =====================================================================
-- Jogadores (antiga coleção "players")
-- As estatísticas não são mais gravadas aqui: são calculadas a partir das
-- partidas na view player_standings, então nunca ficam dessincronizadas.
-- =====================================================================
create table public.players (
  id bigint generated always as identity primary key,
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now()
);

alter table public.players enable row level security;

create policy "players: acesso total para usuários logados"
  on public.players for all
  to authenticated
  using ((select (auth.jwt() ->> 'is_anonymous')::boolean) is not true)
  with check ((select (auth.jwt() ->> 'is_anonymous')::boolean) is not true);

-- =====================================================================
-- Partidas (antiga coleção "matches")
-- =====================================================================
create table public.matches (
  id bigint generated always as identity primary key,
  player1_id bigint not null references public.players (id) on delete cascade,
  player2_id bigint not null references public.players (id) on delete cascade,
  player1_goals integer not null default 0 check (player1_goals >= 0),
  player2_goals integer not null default 0 check (player2_goals >= 0),
  -- pending = não jogada; win/loss/draw do ponto de vista do player1
  result text not null default 'pending'
    check (result in ('pending', 'win', 'loss', 'draw')),
  round integer not null check (round >= 0),
  turno smallint not null check (turno in (1, 2)),
  created_at timestamptz not null default now(),
  check (player1_id <> player2_id)
);

create index matches_player1_id_idx on public.matches (player1_id);
create index matches_player2_id_idx on public.matches (player2_id);

alter table public.matches enable row level security;

create policy "matches: acesso total para usuários logados"
  on public.matches for all
  to authenticated
  using ((select (auth.jwt() ->> 'is_anonymous')::boolean) is not true)
  with check ((select (auth.jwt() ->> 'is_anonymous')::boolean) is not true);

-- =====================================================================
-- Classificação calculada a partir das partidas já jogadas
-- security_invoker = true faz a view respeitar o RLS das tabelas.
-- =====================================================================
create view public.player_standings
with (security_invoker = true)
as
with games as (
  select player1_id as player_id, player1_goals as gf, player2_goals as ga
  from public.matches
  where result <> 'pending'
  union all
  select player2_id, player2_goals, player1_goals
  from public.matches
  where result <> 'pending'
)
select
  p.id,
  p.name,
  p.created_at,
  (count(g.player_id) filter (where g.gf > g.ga))::int as wins,
  (count(g.player_id) filter (where g.gf = g.ga))::int as draws,
  (count(g.player_id) filter (where g.gf < g.ga))::int as losses,
  coalesce(sum(g.gf), 0)::int as goals_for,
  coalesce(sum(g.ga), 0)::int as goals_against,
  coalesce(sum(g.gf - g.ga), 0)::int as goal_difference,
  (3 * count(g.player_id) filter (where g.gf > g.ga)
     + count(g.player_id) filter (where g.gf = g.ga))::int as points
from public.players p
left join games g on g.player_id = p.id
group by p.id, p.name, p.created_at;

-- =====================================================================
-- Reset do torneio (apaga partidas e jogadores numa única transação)
-- security invoker: continua sujeito ao RLS de quem chama.
-- =====================================================================
create function public.reset_tournament()
returns void
language sql
security invoker
set search_path = ''
as $$
  delete from public.matches where true;
  delete from public.players where true;
$$;

revoke execute on function public.reset_tournament() from public, anon;
grant execute on function public.reset_tournament() to authenticated;

-- =====================================================================
-- Acesso pela Data API: só usuários autenticados (o RLS filtra as linhas)
-- =====================================================================
revoke all on public.players, public.matches, public.player_standings from anon;

grant select, insert, update, delete on public.players, public.matches to authenticated;
grant select on public.player_standings to authenticated;
