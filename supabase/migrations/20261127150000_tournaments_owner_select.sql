-- O INSERT ... RETURNING de um torneio precisa passar na policy de SELECT
-- antes de o trigger criar a linha de membro "owner"; por isso o dono
-- também é liberado diretamente pela coluna owner_id.
drop policy "tournaments: membros veem" on public.tournaments;

create policy "tournaments: dono e membros veem"
  on public.tournaments for select to authenticated
  using (owner_id = (select auth.uid()) or (select private.has_tournament_role(id, 'viewer')));
