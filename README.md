# Battle of Champions ⚽ 🏆

Bem-vindo à melhor competição de futebol! 🌟

Battle of Champions é um sistema de gerenciamento de competições de futebol de 2 rodadas de pontos corridos, disponível em versões web e mobile, projetado para organizar torneios de maneira simples e eficiente.

## 📱 Interfaces do Sistema

O sistema possui duas interfaces principais:

### 📱 Mobile
![Interface Mobile](/src/components/screenshots/mobile-interface.png)

- Design otimizado para smartphones
- Navegação intuitiva
- Menu hamburguer
- Botões adaptados para touch

### 🖥️ Web
![Interface Web](/src/components/screenshots/web-interface.png)

- Layout responsivo
- Menu superior completo
- Interface moderna
- Visualização em grid

## 🎮 Guia de Utilização do Sistema

### 1. Cadastro de Jogadores 👥
- Acesse a seção "Cadastro de Jogadores"
- Registre todos os participantes do torneio
- Cada jogador terá suas estatísticas iniciadas automaticamente
- O cadastro é necessário para iniciar o torneio

### 2. Sorteio de Confrontos 🎲
- Após cadastrar todos os jogadores, vá para "Sorteio de Confrontos"
- O sistema realizará o sorteio automático dos confrontos
- Os confrontos serão salvos e poderão ser visualizados nesta seção
- Cada jogador terá seus adversários definidos aleatoriamente

### 3. Registro de Resultados ⚽
- Na seção "Inserir Resultados", registre os placares das partidas
- Insira o número de gols de cada jogador
- O sistema atualizará automaticamente:
  - Pontuação dos jogadores
  - Saldo de gols
  - Estatísticas gerais

### 4. Correção de Resultados 📝
- Caso necessite corrigir algum resultado, acesse "Histórico de Partidas"
- Localize a partida que precisa ser corrigida
- Faça a alteração necessária
- O sistema recalculará automaticamente todas as estatísticas

### 5. Acompanhamento da Classificação 🏆
- A seção "Classificação" pode ser consultada a qualquer momento
- Visualize em tempo real:
  - Pontuação atual
  - Número de vitórias
  - Número de derrotas
  - Empates
  - Saldo de gols
  - Gols marcados e sofridos

### 6. Novo Torneio 🔄
- Para iniciar um novo torneio, acesse o menu "Sistema"
- Utilize a opção de Reset para zerar todas as estatísticas
- ⚠️ Atenção: Esta ação não pode ser desfeita
- Após o reset, o sistema estará pronto para um novo torneio

## 🛠️ Tecnologias Utilizadas

- ⚛️ React (Web)
- 📱 React Native (Mobile)
- ⚡ Supabase (Backend)
  - 🔐 Supabase Auth
  - 💾 Postgres (com Row Level Security)

## 📊 Estrutura do Banco de Dados

O schema completo está em `supabase/migrations/`.

| Tabela / View | Descrição |
|---|---|
| `players` | Jogadores (`id`, `name`) |
| `matches` | Confrontos (`player1_id`, `player2_id`, `player1_goals`, `player2_goals`, `result`, `round`, `turno`) |
| `player_standings` | View com a classificação (vitórias, empates, derrotas, gols, saldo e pontos), calculada a partir das partidas já jogadas |

`result` assume `pending`, `win`, `loss` ou `draw` (do ponto de vista do `player1`).
O reset do torneio é feito pela função `reset_tournament()`.

## ⚙️ Configuração

1. Clone o repositório
2. Instale as dependências:
```bash
npm install
```
3. Aplique a migration de `supabase/migrations/` no projeto Supabase (SQL Editor, MCP ou `supabase db push`).
4. Crie os usuários em **Authentication > Users** no painel do Supabase e desative novos cadastros em **Authentication > Sign In / Providers**.
5. Copie `.env.example` para `.env` e preencha:
```
REACT_APP_SUPABASE_URL=
REACT_APP_SUPABASE_PUBLISHABLE_KEY=
```
6. Execute o projeto:
```bash
npm start
```

## 💻 Requisitos

### 👨‍💻 Desenvolvimento
- Node.js
- NPM ou Yarn
- Projeto no Supabase

### 👥 Usuários
- 🌐 Web: Navegador moderno
- 📱 Mobile: Android 5.0+ ou iOS 11+

## ⚠️ Observações Importantes
- ✅ Certifique-se de seguir a ordem das etapas para o correto funcionamento
- 💾 Todos os dados são salvos automaticamente
- 🔄 Mantenha o navegador atualizado para melhor experiência
- ❓ Em caso de dúvidas ou interesses, raphael.sant.emp@gmail.com

## 👨‍💻 Autores

© 2025 Santiago, Inc. 🏢