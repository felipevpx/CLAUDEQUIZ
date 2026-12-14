# Quiz Claude Code: Verdadeiro ou Falso

Quiz web sobre o **Claude Code**: 10 afirmações de verdadeiro ou falso por partida, sorteadas de um banco de 60 (do nível de negócio ao avançado). O jogador tem 20 segundos por pergunta, recebe uma explicação com link para a documentação oficial depois de cada resposta e pode salvar a pontuação num ranking global.

> Projeto independente da comunidade. Não é afiliado nem endossado pela Anthropic.

- **Front-end:** React 19 + Vite + TypeScript + Tailwind CSS v4, hospedado na **Vercel**.
- **Ranking:** **Supabase** (Postgres, plano gratuito). É opcional: sem ele, o quiz funciona normalmente.
- **Especificação completa:** [quiz-claude-code.prd.md](quiz-claude-code.prd.md).

## Rodar localmente

Requisito: Node.js 22 ou mais recente (o projeto usa a versão do `.nvmrc`).

```bash
npm install
npm run dev          # http://localhost:5173
```

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Checagem de tipos + build de produção em `dist/` |
| `npm run preview` | Serve o build de produção localmente |
| `npm test` | Testes (Vitest + Testing Library) |
| `npx vitest run src/lib/scoring.test.ts` | Roda um arquivo de teste |
| `npm run lint` | Lint (oxlint) |
| `npm run format` | Formata com Prettier |
| `npm run preflight` | Lint + formatação + testes + build (tudo que o CI roda) |
| `npm run build:questions` | Regera `src/data/questions.json` e `docs/questions-review.md` |
| `npm run build:og` | Regera a imagem de compartilhamento `public/og-image.png` a partir do SVG |

Sem o arquivo `.env.local`, os botões de ranking ficam ocultos e o jogo funciona sem ele.

## Configurar o ranking (Supabase)

1. Crie um projeto gratuito em [supabase.com](https://supabase.com). Para usuários no Brasil, a região **South America (São Paulo)** tem menor latência.
2. No painel, abra **SQL Editor**, cole todo o conteúdo de [`supabase/migrations/0001_leaderboard.sql`](supabase/migrations/0001_leaderboard.sql) e execute.
   - Alternativa com a Supabase CLI: `supabase link --project-ref <ref>` e depois `supabase db push`.
3. **Teste o banco:** no SQL Editor, cole [`supabase/tests/leaderboard_checks.sql`](supabase/tests/leaderboard_checks.sql) e execute. O resultado esperado é uma linha `TODOS OS TESTES PASSARAM`. O script roda numa transação desfeita no final, então nada fica gravado.
4. Em **Project Settings → API**, copie a **Project URL** e a chave **anon public**.
5. Crie o `.env.local` a partir do exemplo:
   ```bash
   cp .env.example .env.local
   # edite VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
   ```

> Use somente a chave **anon**. A chave `service_role` nunca deve ir para o código, para o `.env` nem para a Vercel.

### Como o ranking é protegido

- O RLS está ativo: o público só tem leitura, e não há permissão de insert, update ou delete direto.
- A única forma de gravar é a função `submit_score`. Ela valida o nickname (3 a 20 caracteres e caracteres permitidos) e a pontuação (cada acerto vale de 100 a 150 pontos, máximo de 1.500), e limita cada nickname a 5 envios por minuto.
- No navegador, o nickname também passa por uma lista de termos bloqueados ([`src/lib/nicknameBlocklist.ts`](src/lib/nicknameBlocklist.ts)).
- **Limitação conhecida:** a pontuação é calculada no navegador, então alguém com conhecimento técnico pode enviar uma pontuação falsa, desde que dentro dos limites válidos. A moderação é manual (veja abaixo).

### Moderar o ranking

No painel do Supabase, abra **Table Editor → scores**, encontre a linha (por nickname ou data) e apague-a. As views `leaderboard_all` e `leaderboard_week` se atualizam na hora.

### Plano gratuito: pausa por inatividade

O Supabase pausa projetos gratuitos que ficam 7 dias sem uso. O workflow opcional [`.github/workflows/keepalive.yml`](.github/workflows/keepalive.yml) faz uma consulta leve toda semana. Para ativá-lo, crie os secrets `SUPABASE_URL` e `SUPABASE_ANON_KEY` no repositório do GitHub. Se o projeto for pausado, o quiz continua funcionando sem o ranking.

## Deploy na Vercel

1. Envie o repositório para o GitHub.
2. Na Vercel, clique em **Add New → Project** e importe o repositório. O preset **Vite** é detectado automaticamente; as configurações ficam em [`vercel.json`](vercel.json).
3. Em **Settings → Environment Variables**, adicione `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` para **Production** e **Preview**.
4. (Opcional) Se usar um **domínio próprio**, adicione também `VITE_SITE_URL` (ex.: `https://quiz.seudominio.com.br`). Sem ela, as imagens de compartilhamento usam o domínio de produção da Vercel automaticamente.
5. Em **Analytics**, habilite o **Vercel Analytics**. Os eventos não usam cookies e não incluem dados pessoais, nem o nickname.
6. Faça o deploy. Cada push na `main` publica em produção, e cada pull request ganha uma URL de preview.

O `vercel.json` também define cabeçalhos de segurança (CSP restrita a `'self'`, Supabase e Vercel Analytics) e cache longo para `/assets`.

## Adicionar ou editar perguntas

As perguntas ficam em [`scripts/questions-source.mjs`](scripts/questions-source.mjs), num formato compacto e fácil de revisar.

1. Edite o arquivo. Cada pergunta tem: `id`, nível (`iniciante` | `intermediario` | `avancado`), categoria (`negocio` | `uso-basico` | `avancado` | `automacao`), resposta (`true` = Verdadeiro), afirmação (até 200 caracteres), explicação (até 300 caracteres) e a página da documentação em `code.claude.com/docs/en/`.
2. Rode `npm run build:questions` para gerar `src/data/questions.json` e `docs/questions-review.md`.
3. Rode `npm test`. O teste de validação falha se houver ID duplicado, campo vazio, texto longo demais, URL inválida, menos de 10 perguntas num nível ou um nível com menos de 40% ou mais de 60% de respostas Verdadeiras.
4. Revise em [`docs/questions-review.md`](docs/questions-review.md), conferindo cada afirmação no link da documentação.

Regras de redação (PRD §6.1): cada afirmação precisa ter base na documentação oficial, ser claramente verdadeira ou falsa e evitar fatos que mudam rápido (preços, limites, versões). As falsas devem ser equívocos plausíveis.

## Estrutura

```
src/
  state/quizReducer.ts     máquina de estados do jogo (pura)
  lib/                     sorteio, pontuação, storage, ranking, nickname, analytics
  hooks/                   useTimer (baseado no relógio), atalhos de teclado
  components/              telas: início, pergunta/feedback, resultado, ranking
  data/questions.json      banco de perguntas (gerado)
supabase/
  migrations/              tabela, RLS, função submit_score, views
  tests/                   testes SQL para rodar no SQL Editor
scripts/                   fonte das perguntas e geradores
```
