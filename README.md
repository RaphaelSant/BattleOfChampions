# Battle of Champions ⚽ 🏆

Plataforma para organizar campeonatos de futebol (de botão, videogame, society…) entre amigos.
Um único código gera o **site**, o app **Android** e o app **iOS**.

## ✨ O que dá para fazer

- **Conta própria para cada organizador**: cadastro com e-mail e senha, recuperação de senha.
- **Elenco reutilizável**: cadastre seus jogadores uma vez (nome, apelido, time) e use-os em quantos torneios quiser. Dá para colar uma lista de nomes de uma só vez. Cada jogador tem estatísticas de carreira e títulos.
- **Quatro formatos de torneio**
  - Pontos corridos, só ida
  - Pontos corridos, ida e volta (turno e returno)
  - Mata-mata (jogo único ou ida e volta, disputa de 3º lugar opcional, folgas automáticas)
  - Grupos + mata-mata (estilo Copa)
- **Sorteio com prévia**: veja os confrontos antes de começar e sorteie de novo quantas vezes quiser.
- **Lançamento de placar** com botões +/− e pênaltis quando o confronto de mata-mata empata.
- **Classificação automática** com critérios de desempate configuráveis (vitórias, saldo, gols pró, confronto direto) e gráfico de pontos.
- **Chaveamento visual** do mata-mata, com avanço automático dos vencedores.
- **Co-organizadores**: convide por link como *editor* (lança placares) ou *visualizador*. Os placares atualizam ao vivo para todos.
- **Página pública**: compartilhe um link de classificação/chaveamento que qualquer pessoa abre sem conta.
- Tema claro/escuro, layout responsivo (abas embaixo no celular, barra lateral no computador).

## 🛠️ Tecnologias

| Camada | Tecnologia |
|---|---|
| App (web + mobile) | [Expo](https://expo.dev) SDK 58, React Native, Expo Router, TypeScript |
| Interface | React Native Paper (Material 3), react-native-gifted-charts |
| Dados no app | TanStack Query, react-hook-form + zod |
| Backend | Supabase: Auth, Postgres com Row Level Security, Realtime |
| Testes | jest-expo |

## 📁 Estrutura

```
src/
  app/                  rotas (Expo Router): (auth), (app)/(tabs), tournaments/, players/, invite/, p/
  api/                  acesso ao Supabase + hooks do TanStack Query
  components/           componentes visuais (MatchCard, StandingsTable, BracketView…)
  components/tournament abas da página do torneio
  lib/fixtures/         geração de jogos: pontos corridos, mata-mata, grupos (funções puras, com testes)
  lib/standings.ts      classificação e desempates
  types/database.ts     tipos gerados do banco
supabase/migrations/    schema do banco (tabelas, RLS, RPCs, triggers)
```

## 📊 Banco de dados

O schema completo está em `supabase/migrations/`.

| Tabela / View | Descrição |
|---|---|
| `profiles` | Perfil de cada usuário (criado automaticamente no cadastro) |
| `players` | Elenco: jogadores de cada organizador |
| `tournaments` | Torneios (`format`, `status`, `settings`, link público, campeão) |
| `tournament_members` | Quem organiza cada torneio e com qual papel (`owner`, `editor`, `viewer`) |
| `tournament_invites` | Convites por link |
| `tournament_players` | Participantes de cada torneio (e o grupo, quando houver) |
| `matches` | Jogos (`stage`, `round`, `position`, `leg`, placar, pênaltis, vencedor) |
| `tournament_standings` | View: classificação por torneio/grupo |
| `player_career_stats` | View: estatísticas de carreira por jogador |

Regras importantes ficam no banco: cada usuário só enxerga o que é dele ou dos torneios de que participa (RLS); jogos só são criados pelas funções `start_tournament` / `start_knockout_stage`; o avanço do mata-mata e a validação de placares são feitos por triggers.

## ⚙️ Configuração

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Aplique as migrations de `supabase/migrations/` no projeto Supabase (MCP, SQL Editor ou `supabase db push`).
3. No painel do Supabase:
   - **Authentication → Sign In / Providers**: deixe o cadastro por e-mail **habilitado**.
   - **Authentication → URL Configuration**: adicione às *Redirect URLs* a URL do site (ex.: `http://localhost:8081/**` e a de produção) e `battleofchampions://**` para o app.
   - **Authentication → Attack Protection**: ative a proteção contra senhas vazadas.
4. Copie `.env.example` para `.env` e preencha:
   ```
   EXPO_PUBLIC_SUPABASE_URL=
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
   ```
   (opcional) `EXPO_PUBLIC_SITE_URL=` com a URL pública do site, usada nos links de convite gerados pelo app mobile.

## ▶️ Rodando

```bash
npm run web        # navegador
npm start          # QR code para abrir no Expo Go (Android/iOS)
npm test           # testes da lógica de jogos e classificação
npm run typecheck  # TypeScript
npm run lint       # ESLint
npm run build:web  # gera o site estático em dist/
```

Builds para as lojas são feitos com EAS (`eas.json`): `npx eas-cli@latest build -p android --profile preview`.

## 👨‍💻 Autores

© 2026 Santiago, Inc. 🏢 · Dúvidas: raphael.sant.emp@gmail.com
