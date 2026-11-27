-- Battle of Champions 2.0: multiusuário, elenco reutilizável e vários formatos.
--
-- Modelo de acesso
--   * Cada usuário mantém o próprio elenco (players) e cria torneios.
--   * Quem cria o torneio é "owner"; pode convidar "editor" (lança placares,
--     gerencia participantes) e "viewer" (só leitura).
--   * Torneios com is_public = true podem ser lidos sem login, apenas pela
--     função get_public_tournament(slug).
--   * Jogos só são criados pelas RPCs start_tournament / start_knockout_stage;
--     o avanço do mata-mata é feito por trigger.

-- =====================================================================
-- Remove o schema da versão 1 (as tabelas estavam vazias)
-- =====================================================================
drop view if exists public.player_standings;
drop function if exists public.reset_tournament();
drop table if exists public.matches;
drop table if exists public.players;

create schema if not exists private;
grant usage on schema private to authenticated;

-- =====================================================================
-- Perfis
-- =====================================================================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (length(trim(display_name)) between 1 and 60),
  avatar_url text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
                  split_part(new.email, '@', 1), 'Organizador'), 60)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Perfis dos usuários que já existiam
insert into public.profiles (id, display_name)
select u.id, left(coalesce(split_part(u.email, '@', 1), 'Organizador'), 60)
from auth.users u
on conflict (id) do nothing;

-- =====================================================================
-- Elenco
-- =====================================================================
create table public.players (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  nickname text check (nickname is null or length(nickname) <= 30),
  team_name text check (team_name is null or length(team_name) <= 60),
  avatar_url text,
  archived_at timestamptz,
  created_at timestamptz not null default now()
);

create index players_owner_id_idx on public.players (owner_id);

alter table public.players enable row level security;

-- =====================================================================
-- Torneios
-- =====================================================================
create table public.tournaments (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  format text not null
    check (format in ('league_single', 'league_double', 'knockout', 'groups_knockout')),
  status text not null default 'draft'
    check (status in ('draft', 'active', 'finished')),
  -- points_win, points_draw, knockout_legs (1|2), third_place (bool),
  -- groups_count, qualifiers_per_group, tiebreakers (array)
  settings jsonb not null default '{}'::jsonb
    check (jsonb_typeof(settings) = 'object'),
  is_public boolean not null default false,
  public_slug text unique
    check (public_slug is null or public_slug ~ '^[a-z0-9-]{6,40}$'),
  champion_player_id bigint references public.players (id) on delete set null,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);

create index tournaments_owner_id_idx on public.tournaments (owner_id);
create index tournaments_champion_player_id_idx on public.tournaments (champion_player_id);

alter table public.tournaments enable row level security;

create table public.tournament_members (
  tournament_id bigint not null references public.tournaments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('owner', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (tournament_id, user_id)
);

create index tournament_members_user_id_idx on public.tournament_members (user_id);

alter table public.tournament_members enable row level security;

create table public.tournament_invites (
  id bigint generated always as identity primary key,
  tournament_id bigint not null references public.tournaments (id) on delete cascade,
  role text not null default 'editor' check (role in ('editor', 'viewer')),
  token text not null unique default encode(extensions.gen_random_bytes(18), 'hex'),
  created_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_by uuid references public.profiles (id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create index tournament_invites_tournament_id_idx on public.tournament_invites (tournament_id);
create index tournament_invites_created_by_idx on public.tournament_invites (created_by);
create index tournament_invites_accepted_by_idx on public.tournament_invites (accepted_by);

alter table public.tournament_invites enable row level security;

create table public.tournament_players (
  tournament_id bigint not null references public.tournaments (id) on delete cascade,
  player_id bigint not null references public.players (id) on delete restrict,
  group_label text check (group_label is null or group_label ~ '^[A-Z]$'),
  seed integer,
  created_at timestamptz not null default now(),
  primary key (tournament_id, player_id)
);

create index tournament_players_player_id_idx on public.tournament_players (player_id);

alter table public.tournament_players enable row level security;

-- =====================================================================
-- Jogos
--   stage = league | group | knockout | third_place
--   No mata-mata cada confronto é identificado por (round, position):
--   o vencedor vai para (round + 1, position / 2), lado home se position
--   for par e away se for ímpar. Ida e volta = leg 1 e leg 2 do mesmo
--   (round, position), com mandos invertidos.
-- =====================================================================
create table public.matches (
  id bigint generated always as identity primary key,
  tournament_id bigint not null references public.tournaments (id) on delete cascade,
  stage text not null check (stage in ('league', 'group', 'knockout', 'third_place')),
  group_label text check (group_label is null or group_label ~ '^[A-Z]$'),
  round integer not null check (round >= 0),
  position integer not null default 0 check (position >= 0),
  leg smallint not null default 1 check (leg in (1, 2)),
  home_player_id bigint references public.players (id) on delete restrict,
  away_player_id bigint references public.players (id) on delete restrict,
  home_goals integer check (home_goals between 0 and 99),
  away_goals integer check (away_goals between 0 and 99),
  home_penalties integer check (home_penalties between 0 and 99),
  away_penalties integer check (away_penalties between 0 and 99),
  status text not null default 'scheduled' check (status in ('scheduled', 'finished')),
  winner_player_id bigint references public.players (id) on delete restrict,
  played_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (home_player_id is null or away_player_id is null or home_player_id <> away_player_id),
  check (status = 'scheduled' or (home_goals is not null and away_goals is not null
                                  and home_player_id is not null and away_player_id is not null))
);

create index matches_tournament_stage_round_idx on public.matches (tournament_id, stage, round, position);
create index matches_home_player_id_idx on public.matches (home_player_id);
create index matches_away_player_id_idx on public.matches (away_player_id);
create index matches_winner_player_id_idx on public.matches (winner_player_id);

alter table public.matches enable row level security;

-- =====================================================================
-- Funções auxiliares para as policies (schema private, não exposto)
-- =====================================================================
create function private.role_rank(r text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case r when 'owner' then 3 when 'editor' then 2 when 'viewer' then 1 else 0 end;
$$;

create function private.has_tournament_role(tid bigint, min_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.tournament_members m
    where m.tournament_id = tid
      and m.user_id = (select auth.uid())
      and private.role_rank(m.role) >= private.role_rank(min_role)
  );
$$;

-- Jogador visível: do próprio elenco ou participante de um torneio do qual o
-- usuário é membro.
create function private.can_view_player(pid bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.players p
    where p.id = pid and p.owner_id = (select auth.uid())
  ) or exists (
    select 1
    from public.tournament_players tp
    join public.tournament_members m
      on m.tournament_id = tp.tournament_id and m.user_id = (select auth.uid())
    where tp.player_id = pid
  );
$$;

create function private.shares_tournament_with(other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.tournament_members a
    join public.tournament_members b on b.tournament_id = a.tournament_id
    where a.user_id = (select auth.uid()) and b.user_id = other
  );
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.role_rank(text) to authenticated;
grant execute on function private.has_tournament_role(bigint, text) to authenticated;
grant execute on function private.can_view_player(bigint) to authenticated;
grant execute on function private.shares_tournament_with(uuid) to authenticated;

-- =====================================================================
-- Policies
-- =====================================================================

-- profiles
create policy "profiles: ver o próprio e de quem compartilha torneio"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.shares_tournament_with(id)));

create policy "profiles: editar o próprio"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- players
create policy "players: ver"
  on public.players for select to authenticated
  using (owner_id = (select auth.uid()) or (select private.can_view_player(id)));

create policy "players: criar no próprio elenco"
  on public.players for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "players: editar o próprio elenco"
  on public.players for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "players: excluir do próprio elenco"
  on public.players for delete to authenticated
  using (owner_id = (select auth.uid()));

-- tournaments
create policy "tournaments: membros veem"
  on public.tournaments for select to authenticated
  using ((select private.has_tournament_role(id, 'viewer')));

create policy "tournaments: criar"
  on public.tournaments for insert to authenticated
  with check (owner_id = (select auth.uid()) and status = 'draft');

create policy "tournaments: dono edita"
  on public.tournaments for update to authenticated
  using ((select private.has_tournament_role(id, 'owner')))
  with check (owner_id = (select auth.uid()));

create policy "tournaments: dono exclui"
  on public.tournaments for delete to authenticated
  using ((select private.has_tournament_role(id, 'owner')));

-- tournament_members
create policy "members: membros veem"
  on public.tournament_members for select to authenticated
  using ((select private.has_tournament_role(tournament_id, 'viewer')));

create policy "members: dono altera papel"
  on public.tournament_members for update to authenticated
  using ((select private.has_tournament_role(tournament_id, 'owner')) and role <> 'owner')
  with check (role in ('editor', 'viewer'));

create policy "members: dono remove ou o próprio sai"
  on public.tournament_members for delete to authenticated
  using (role <> 'owner' and (
    user_id = (select auth.uid())
    or (select private.has_tournament_role(tournament_id, 'owner'))));

-- tournament_invites (aceite é feito por accept_invite)
create policy "invites: dono vê"
  on public.tournament_invites for select to authenticated
  using ((select private.has_tournament_role(tournament_id, 'owner')));

create policy "invites: dono cria"
  on public.tournament_invites for insert to authenticated
  with check ((select private.has_tournament_role(tournament_id, 'owner'))
              and created_by = (select auth.uid()));

create policy "invites: dono revoga"
  on public.tournament_invites for delete to authenticated
  using ((select private.has_tournament_role(tournament_id, 'owner')));

-- tournament_players (só editáveis enquanto o torneio é rascunho, ver trigger)
create policy "tournament_players: membros veem"
  on public.tournament_players for select to authenticated
  using ((select private.has_tournament_role(tournament_id, 'viewer')));

create policy "tournament_players: editores adicionam"
  on public.tournament_players for insert to authenticated
  with check ((select private.has_tournament_role(tournament_id, 'editor'))
              and (select private.can_view_player(player_id)));

create policy "tournament_players: editores alteram"
  on public.tournament_players for update to authenticated
  using ((select private.has_tournament_role(tournament_id, 'editor')))
  with check ((select private.has_tournament_role(tournament_id, 'editor')));

create policy "tournament_players: editores removem"
  on public.tournament_players for delete to authenticated
  using ((select private.has_tournament_role(tournament_id, 'editor')));

-- matches (inserção apenas por RPC)
create policy "matches: membros veem"
  on public.matches for select to authenticated
  using ((select private.has_tournament_role(tournament_id, 'viewer')));

create policy "matches: editores lançam placar"
  on public.matches for update to authenticated
  using ((select private.has_tournament_role(tournament_id, 'editor')))
  with check ((select private.has_tournament_role(tournament_id, 'editor')));

-- =====================================================================
-- Privilégios da Data API
-- =====================================================================
revoke all on all tables in schema public from anon;

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.players to authenticated;
grant select, insert, delete on public.tournaments to authenticated;
grant update (name, settings, is_public, public_slug) on public.tournaments to authenticated;
grant select, update, delete on public.tournament_members to authenticated;
grant select, insert, delete on public.tournament_invites to authenticated;
grant select, insert, update, delete on public.tournament_players to authenticated;
grant select on public.matches to authenticated;
grant update (home_goals, away_goals, home_penalties, away_penalties, status, played_at)
  on public.matches to authenticated;

-- =====================================================================
-- Triggers de integridade
-- =====================================================================

-- Dono vira membro "owner" automaticamente
create function private.add_owner_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.tournament_members (tournament_id, user_id, role)
  values (new.id, new.owner_id, 'owner');
  return new;
end;
$$;

create trigger tournaments_add_owner
  after insert on public.tournaments
  for each row execute function private.add_owner_membership();

-- Participantes só mudam com o torneio em rascunho
create function private.guard_tournament_players()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  tid bigint := coalesce(new.tournament_id, old.tournament_id);
  st text;
begin
  select status into st from public.tournaments where id = tid;
  -- st nulo = torneio sendo excluído (cascade)
  if st is not null and st <> 'draft'
     and not (tg_op = 'UPDATE' and new.group_label is not distinct from old.group_label
              and new.seed is not distinct from old.seed) then
    raise exception 'Os participantes só podem ser alterados antes de o torneio começar.'
      using errcode = 'check_violation';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger tournament_players_guard
  before insert or update or delete on public.tournament_players
  for each row execute function private.guard_tournament_players();

-- Validação de placar e bloqueio de torneio encerrado
create function private.validate_match()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  st text;
begin
  select status into st from public.tournaments where id = new.tournament_id;
  if st = 'finished' then
    raise exception 'O torneio está encerrado. Reabra-o para alterar resultados.'
      using errcode = 'check_violation';
  end if;

  if new.status = 'scheduled' then
    new.home_goals := null;
    new.away_goals := null;
    new.home_penalties := null;
    new.away_penalties := null;
    new.winner_player_id := null;
    new.played_at := null;
  else
    if new.home_player_id is null or new.away_player_id is null then
      raise exception 'Os dois jogadores do confronto ainda não estão definidos.'
        using errcode = 'check_violation';
    end if;
    -- pênaltis só fazem sentido no mata-mata
    if new.stage in ('league', 'group') then
      new.home_penalties := null;
      new.away_penalties := null;
    end if;
    new.played_at := coalesce(new.played_at, now());
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create trigger matches_validate
  before update on public.matches
  for each row execute function private.validate_match();

-- Avanço do mata-mata: define o vencedor do confronto e o coloca na próxima fase
create function private.advance_knockout()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t record;
  legs integer;
  last_round integer;
  a bigint;   -- mandante do jogo de ida
  b bigint;   -- visitante do jogo de ida
  goals_a integer;
  goals_b integer;
  last_leg public.matches%rowtype;
  pen_a integer;
  pen_b integer;
  winner bigint;
  loser bigint;
  finished_legs integer;
  next_pos integer;
  slot text;
begin
  if new.stage <> 'knockout' then
    return new;
  end if;

  select * into t from public.tournaments where id = new.tournament_id;
  legs := coalesce((t.settings ->> 'knockout_legs')::int, 1);

  select max(round) into last_round
  from public.matches
  where tournament_id = new.tournament_id and stage = 'knockout';

  select home_player_id, away_player_id into a, b
  from public.matches
  where tournament_id = new.tournament_id and stage = 'knockout'
    and round = new.round and position = new.position and leg = 1;

  select count(*) filter (where status = 'finished') into finished_legs
  from public.matches
  where tournament_id = new.tournament_id and stage = 'knockout'
    and round = new.round and position = new.position;

  -- A final é sempre jogo único
  if new.round = last_round then
    legs := 1;
  end if;

  if finished_legs >= legs then
    select
      coalesce(sum(case when home_player_id = a then home_goals else away_goals end), 0),
      coalesce(sum(case when home_player_id = b then home_goals else away_goals end), 0)
      into goals_a, goals_b
    from public.matches
    where tournament_id = new.tournament_id and stage = 'knockout'
      and round = new.round and position = new.position;

    select * into last_leg
    from public.matches
    where tournament_id = new.tournament_id and stage = 'knockout'
      and round = new.round and position = new.position
    order by leg desc limit 1;

    if goals_a > goals_b then
      winner := a;
    elsif goals_b > goals_a then
      winner := b;
    else
      pen_a := case when last_leg.home_player_id = a then last_leg.home_penalties else last_leg.away_penalties end;
      pen_b := case when last_leg.home_player_id = b then last_leg.home_penalties else last_leg.away_penalties end;
      if pen_a is null or pen_b is null or pen_a = pen_b then
        raise exception 'Empate no confronto: informe a disputa de pênaltis com um vencedor.'
          using errcode = 'check_violation';
      end if;
      winner := case when pen_a > pen_b then a else b end;
    end if;
    loser := case when winner = a then b else a end;
  else
    winner := null;
    loser := null;
  end if;

  update public.matches
     set winner_player_id = winner
   where tournament_id = new.tournament_id and stage = 'knockout'
     and round = new.round and position = new.position
     and winner_player_id is distinct from winner;

  if new.round < last_round then
    next_pos := new.position / 2;
    slot := case when new.position % 2 = 0 then 'home' else 'away' end;

    if exists (
      select 1 from public.matches
      where tournament_id = new.tournament_id and stage = 'knockout'
        and round = new.round + 1 and position = next_pos and status = 'finished'
    ) then
      if exists (
        select 1 from public.matches
        where tournament_id = new.tournament_id and stage = 'knockout'
          and round = new.round + 1 and position = next_pos
          and ((leg = 1 and slot = 'home' and home_player_id is distinct from winner)
            or (leg = 1 and slot = 'away' and away_player_id is distinct from winner))
      ) then
        raise exception 'A fase seguinte já tem jogo finalizado com este confronto. Reabra-o primeiro.'
          using errcode = 'check_violation';
      end if;
    end if;

    -- ida: lado definido pela posição; volta: lado invertido
    update public.matches
       set home_player_id = case
             when (leg = 1 and slot = 'home') or (leg = 2 and slot = 'away') then winner
             else home_player_id end,
           away_player_id = case
             when (leg = 1 and slot = 'away') or (leg = 2 and slot = 'home') then winner
             else away_player_id end
     where tournament_id = new.tournament_id and stage = 'knockout'
       and round = new.round + 1 and position = next_pos;

    -- perdedores das semifinais vão para a disputa de 3º lugar
    if new.round = last_round - 1 then
      update public.matches
         set home_player_id = case when slot = 'home' then loser else home_player_id end,
             away_player_id = case when slot = 'away' then loser else away_player_id end
       where tournament_id = new.tournament_id and stage = 'third_place' and status = 'scheduled';
    end if;
  end if;

  return new;
end;
$$;

create trigger matches_advance_knockout
  after update of home_goals, away_goals, home_penalties, away_penalties, status
  on public.matches
  for each row
  when (pg_trigger_depth() < 2)
  execute function private.advance_knockout();

-- Vencedor da disputa de 3º lugar / jogo único sem fase seguinte
create function private.set_single_match_winner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.stage = 'third_place' then
    if new.status = 'finished' then
      if new.home_goals > new.away_goals then
        new.winner_player_id := new.home_player_id;
      elsif new.away_goals > new.home_goals then
        new.winner_player_id := new.away_player_id;
      elsif new.home_penalties is not null and new.away_penalties is not null
            and new.home_penalties <> new.away_penalties then
        new.winner_player_id := case when new.home_penalties > new.away_penalties
                                     then new.home_player_id else new.away_player_id end;
      else
        raise exception 'Empate no confronto: informe a disputa de pênaltis com um vencedor.'
          using errcode = 'check_violation';
      end if;
    else
      new.winner_player_id := null;
    end if;
  end if;
  return new;
end;
$$;

create trigger matches_third_place_winner
  before update on public.matches
  for each row execute function private.set_single_match_winner();

revoke execute on all functions in schema private from public, anon;
grant execute on function private.role_rank(text) to authenticated;
grant execute on function private.has_tournament_role(bigint, text) to authenticated;
grant execute on function private.can_view_player(bigint) to authenticated;
grant execute on function private.shares_tournament_with(uuid) to authenticated;

-- =====================================================================
-- Views
-- =====================================================================
create view public.tournament_standings
with (security_invoker = true)
as
with games as (
  select m.tournament_id, m.group_label, m.home_player_id as player_id,
         m.home_goals as gf, m.away_goals as ga
  from public.matches m
  where m.status = 'finished' and m.stage in ('league', 'group')
  union all
  select m.tournament_id, m.group_label, m.away_player_id,
         m.away_goals, m.home_goals
  from public.matches m
  where m.status = 'finished' and m.stage in ('league', 'group')
)
select
  tp.tournament_id,
  tp.group_label,
  tp.player_id,
  p.name,
  p.nickname,
  p.team_name,
  p.avatar_url,
  count(g.player_id)::int as played,
  (count(g.player_id) filter (where g.gf > g.ga))::int as wins,
  (count(g.player_id) filter (where g.gf = g.ga))::int as draws,
  (count(g.player_id) filter (where g.gf < g.ga))::int as losses,
  coalesce(sum(g.gf), 0)::int as goals_for,
  coalesce(sum(g.ga), 0)::int as goals_against,
  coalesce(sum(g.gf - g.ga), 0)::int as goal_difference,
  (coalesce((t.settings ->> 'points_win')::int, 3) * count(g.player_id) filter (where g.gf > g.ga)
   + coalesce((t.settings ->> 'points_draw')::int, 1) * count(g.player_id) filter (where g.gf = g.ga))::int
    as points
from public.tournament_players tp
join public.tournaments t on t.id = tp.tournament_id
join public.players p on p.id = tp.player_id
left join games g
  on g.tournament_id = tp.tournament_id and g.player_id = tp.player_id
group by tp.tournament_id, tp.group_label, tp.player_id, p.name, p.nickname,
         p.team_name, p.avatar_url, t.settings;

create view public.player_career_stats
with (security_invoker = true)
as
with games as (
  select home_player_id as player_id, home_goals as gf, away_goals as ga
  from public.matches where status = 'finished'
  union all
  select away_player_id, away_goals, home_goals
  from public.matches where status = 'finished'
)
select
  p.id as player_id,
  p.owner_id,
  p.name,
  (select count(*) from public.tournament_players tp where tp.player_id = p.id)::int as tournaments,
  (select count(*) from public.tournaments t where t.champion_player_id = p.id)::int as titles,
  count(g.player_id)::int as played,
  (count(g.player_id) filter (where g.gf > g.ga))::int as wins,
  (count(g.player_id) filter (where g.gf = g.ga))::int as draws,
  (count(g.player_id) filter (where g.gf < g.ga))::int as losses,
  coalesce(sum(g.gf), 0)::int as goals_for,
  coalesce(sum(g.ga), 0)::int as goals_against
from public.players p
left join games g on g.player_id = p.id
group by p.id, p.owner_id, p.name;

grant select on public.tournament_standings, public.player_career_stats to authenticated;

-- =====================================================================
-- RPCs
-- =====================================================================

-- Insere os jogos gerados pelo app e ativa o torneio (atômico)
-- matches: [{stage, group_label, round, position, leg, home_player_id, away_player_id}]
create function public.start_tournament(tid bigint, matches jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.tournaments%rowtype;
  n_players integer;
begin
  if not private.has_tournament_role(tid, 'editor') then
    raise exception 'Sem permissão para iniciar este torneio.' using errcode = 'insufficient_privilege';
  end if;

  select * into t from public.tournaments where id = tid for update;
  if t.status <> 'draft' then
    raise exception 'O torneio já foi iniciado.' using errcode = 'check_violation';
  end if;

  select count(*) into n_players from public.tournament_players where tournament_id = tid;
  if n_players < 2 then
    raise exception 'O torneio precisa de pelo menos 2 jogadores.' using errcode = 'check_violation';
  end if;

  if jsonb_typeof(matches) <> 'array' or jsonb_array_length(matches) = 0 then
    raise exception 'Nenhum jogo informado.' using errcode = 'check_violation';
  end if;

  insert into public.matches
    (tournament_id, stage, group_label, round, position, leg, home_player_id, away_player_id)
  select tid, m.stage, m.group_label, m.round, coalesce(m.position, 0), coalesce(m.leg, 1),
         m.home_player_id, m.away_player_id
  from jsonb_to_recordset(matches) as m(
    stage text, group_label text, round int, position int, leg smallint,
    home_player_id bigint, away_player_id bigint);

  -- todo jogador citado precisa ser participante
  if exists (
    select 1 from public.matches m
    where m.tournament_id = tid
      and ((m.home_player_id is not null and not exists (
              select 1 from public.tournament_players tp
              where tp.tournament_id = tid and tp.player_id = m.home_player_id))
        or (m.away_player_id is not null and not exists (
              select 1 from public.tournament_players tp
              where tp.tournament_id = tid and tp.player_id = m.away_player_id)))
  ) then
    raise exception 'Há jogadores nos jogos que não participam do torneio.' using errcode = 'check_violation';
  end if;

  if t.format = 'groups_knockout' and exists (
    select 1 from public.matches where tournament_id = tid and stage not in ('group')
  ) then
    raise exception 'Na fase de grupos só podem ser criados jogos de grupo.' using errcode = 'check_violation';
  end if;

  update public.tournaments set status = 'active', started_at = now() where id = tid;
end;
$$;

-- Cria o mata-mata depois da fase de grupos
create function public.start_knockout_stage(tid bigint, matches jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.tournaments%rowtype;
begin
  if not private.has_tournament_role(tid, 'editor') then
    raise exception 'Sem permissão.' using errcode = 'insufficient_privilege';
  end if;

  select * into t from public.tournaments where id = tid for update;
  if t.format <> 'groups_knockout' or t.status <> 'active' then
    raise exception 'O torneio não está na fase de grupos.' using errcode = 'check_violation';
  end if;
  if exists (select 1 from public.matches where tournament_id = tid and stage = 'group' and status <> 'finished') then
    raise exception 'Finalize todos os jogos da fase de grupos antes do mata-mata.' using errcode = 'check_violation';
  end if;
  if exists (select 1 from public.matches where tournament_id = tid and stage in ('knockout', 'third_place')) then
    raise exception 'O mata-mata já foi criado.' using errcode = 'check_violation';
  end if;

  insert into public.matches
    (tournament_id, stage, group_label, round, position, leg, home_player_id, away_player_id)
  select tid, m.stage, null, m.round, coalesce(m.position, 0), coalesce(m.leg, 1),
         m.home_player_id, m.away_player_id
  from jsonb_to_recordset(matches) as m(
    stage text, round int, position int, leg smallint,
    home_player_id bigint, away_player_id bigint)
  where m.stage in ('knockout', 'third_place');

  if exists (
    select 1 from public.matches m
    where m.tournament_id = tid and m.stage = 'knockout'
      and ((m.home_player_id is not null and not exists (
              select 1 from public.tournament_players tp
              where tp.tournament_id = tid and tp.player_id = m.home_player_id))
        or (m.away_player_id is not null and not exists (
              select 1 from public.tournament_players tp
              where tp.tournament_id = tid and tp.player_id = m.away_player_id)))
  ) then
    raise exception 'Há jogadores nos jogos que não participam do torneio.' using errcode = 'check_violation';
  end if;
end;
$$;

-- Apaga os jogos e volta o torneio para rascunho (re-sorteio)
create function public.reset_tournament(tid bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_tournament_role(tid, 'owner') then
    raise exception 'Somente o dono pode reiniciar o torneio.' using errcode = 'insufficient_privilege';
  end if;
  update public.tournaments
     set status = 'draft', started_at = null, finished_at = null, champion_player_id = null
   where id = tid;
  delete from public.matches where tournament_id = tid;
end;
$$;

-- Encerra (ou reabre) o torneio registrando o campeão
create function public.finish_tournament(tid bigint, champion bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_tournament_role(tid, 'owner') then
    raise exception 'Somente o dono pode encerrar o torneio.' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from public.tournaments where id = tid and status = 'active') then
    raise exception 'Só torneios em andamento podem ser encerrados.' using errcode = 'check_violation';
  end if;
  if champion is not null and not exists (
    select 1 from public.tournament_players where tournament_id = tid and player_id = champion
  ) then
    raise exception 'O campeão precisa ser participante.' using errcode = 'check_violation';
  end if;
  update public.tournaments
     set status = 'finished', finished_at = now(), champion_player_id = champion
   where id = tid;
end;
$$;

create function public.reopen_tournament(tid bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_tournament_role(tid, 'owner') then
    raise exception 'Somente o dono pode reabrir o torneio.' using errcode = 'insufficient_privilege';
  end if;
  update public.tournaments
     set status = 'active', finished_at = null, champion_player_id = null
   where id = tid and status = 'finished';
end;
$$;

-- Aceita um convite e vira membro do torneio
create function public.accept_invite(invite_token text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  inv public.tournament_invites%rowtype;
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'Faça login para aceitar o convite.' using errcode = 'insufficient_privilege';
  end if;

  select * into inv from public.tournament_invites where token = invite_token for update;
  if not found or inv.accepted_at is not null or inv.expires_at < now() then
    raise exception 'Convite inválido ou expirado.' using errcode = 'check_violation';
  end if;

  insert into public.tournament_members (tournament_id, user_id, role)
  values (inv.tournament_id, uid, inv.role)
  on conflict (tournament_id, user_id) do nothing;

  update public.tournament_invites
     set accepted_by = uid, accepted_at = now()
   where id = inv.id;

  return inv.tournament_id;
end;
$$;

-- Leitura pública (sem login) de torneios marcados como públicos
create function public.get_public_tournament(slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'tournament', jsonb_build_object(
      'id', t.id, 'name', t.name, 'format', t.format, 'status', t.status,
      'settings', t.settings, 'champion_player_id', t.champion_player_id,
      'started_at', t.started_at, 'finished_at', t.finished_at),
    'players', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.name, 'nickname', p.nickname, 'team_name', p.team_name,
        'avatar_url', p.avatar_url, 'group_label', tp.group_label))
      from public.tournament_players tp
      join public.players p on p.id = tp.player_id
      where tp.tournament_id = t.id), '[]'::jsonb),
    'matches', coalesce((
      select jsonb_agg(to_jsonb(m) - 'tournament_id' - 'created_at' - 'updated_at'
                       order by m.stage, m.round, m.position, m.leg)
      from public.matches m
      where m.tournament_id = t.id), '[]'::jsonb)
  )
  from public.tournaments t
  where t.public_slug = slug and t.is_public;
$$;

revoke execute on function public.start_tournament(bigint, jsonb) from public, anon;
revoke execute on function public.start_knockout_stage(bigint, jsonb) from public, anon;
revoke execute on function public.reset_tournament(bigint) from public, anon;
revoke execute on function public.finish_tournament(bigint, bigint) from public, anon;
revoke execute on function public.reopen_tournament(bigint) from public, anon;
revoke execute on function public.accept_invite(text) from public, anon;
grant execute on function public.start_tournament(bigint, jsonb) to authenticated;
grant execute on function public.start_knockout_stage(bigint, jsonb) to authenticated;
grant execute on function public.reset_tournament(bigint) to authenticated;
grant execute on function public.finish_tournament(bigint, bigint) to authenticated;
grant execute on function public.reopen_tournament(bigint) to authenticated;
grant execute on function public.accept_invite(text) to authenticated;
grant execute on function public.get_public_tournament(text) to anon, authenticated;

-- =====================================================================
-- Realtime: placares ao vivo para os co-organizadores (respeita o RLS)
-- =====================================================================
alter publication supabase_realtime add table public.matches;
