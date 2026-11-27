-- Depois que o mata-mata é gerado, os jogos da fase de grupos ficam travados
-- (senão a classificação mudaria sem refletir no chaveamento).
create or replace function private.validate_match()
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

  -- com o mata-mata já gerado, a fase de grupos fica travada
  if new.stage = 'group' and exists (
    select 1 from public.matches
    where tournament_id = new.tournament_id and stage in ('knockout', 'third_place')
  ) then
    raise exception 'O mata-mata já foi gerado: os jogos da fase de grupos não podem mais ser alterados.'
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

revoke execute on function private.validate_match() from public, anon, authenticated;
