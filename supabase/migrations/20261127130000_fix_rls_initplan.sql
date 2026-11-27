-- Otimização das policies: (select auth.jwt()) é avaliado uma única vez por
-- consulta, em vez de uma vez por linha (lint 0003_auth_rls_initplan).

alter policy "players: acesso total para usuários logados"
  on public.players
  using (((select auth.jwt()) ->> 'is_anonymous')::boolean is not true)
  with check (((select auth.jwt()) ->> 'is_anonymous')::boolean is not true);

alter policy "matches: acesso total para usuários logados"
  on public.matches
  using (((select auth.jwt()) ->> 'is_anonymous')::boolean is not true)
  with check (((select auth.jwt()) ->> 'is_anonymous')::boolean is not true);
