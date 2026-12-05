# PRD: Quiz Verdadeiro ou Falso sobre Claude Code

> **Status:** Pronto para implementação (MVP)
> **Data:** 2026-12-05 (rev. 2: ranking no Supabase, dark mode laranja, nickname ao final)
> **Consumidor deste documento:** Claude Code (implementação autônoma do projeto)

---

## 1. Visão geral

Aplicação web pública, sem login, com ranking global, com um quiz de **Verdadeiro ou Falso** sobre o **Claude Code**. Cada partida tem **10 perguntas** sorteadas de um banco de **60 perguntas**, misturando três níveis de dificuldade: de conceitos de negócio até recursos avançados. Após cada resposta, o usuário recebe feedback imediato com explicação e link para a documentação oficial.

### 1.1 Problema
Muitas pessoas ouviram falar do Claude Code, mas não sabem o que ele faz, para quem serve ou quais são seus recursos mais poderosos (hooks, MCP, subagentes, modo headless). Ler a documentação inteira é uma barreira.

### 1.2 Solução
Um quiz rápido (~4 minutos), divertido e educativo, em que cada pergunta ensina algo, mesmo quando o usuário erra.

### 1.3 Objetivos de negócio
| Objetivo | Métrica | Meta inicial |
|---|---|---|
| Engajar a comunidade | Partidas iniciadas | Acompanhar crescimento semanal |
| Garantir uma experiência fluida | Taxa de conclusão (partidas finalizadas / iniciadas) | ≥ 70% |
| Estimular a repetição | Cliques em "Jogar novamente" / partidas finalizadas | ≥ 30% |
| Educar | Cliques em "Saiba mais" (link da documentação) | Acompanhar |
| Competição | Partidas finalizadas que salvam pontuação no ranking | ≥ 25% |

### 1.4 Público-alvo
Público aberto (comunidade), em três perfis:
- **Negócio/curioso:** gestores, PMs e interessados em IA. Sabem pouco ou nada de terminal.
- **Desenvolvedor iniciante no Claude Code:** já programa e começou a usar a ferramenta.
- **Usuário avançado:** usa hooks, MCP, subagentes e automação em CI.

### 1.5 Fora do escopo (MVP)
- Login, cadastro ou perfis de usuário (o ranking usa apenas um nickname livre)
- Back-end próprio além do Supabase (sem servidor Node, sem Edge Functions no MVP)
- Compartilhamento de resultado em redes sociais
- Badges/títulos gamificados
- Outros idiomas além de PT-BR
- Painel administrativo para editar perguntas (o conteúdo fica num arquivo JSON versionado)

> Os itens acima são candidatos para versões futuras (ver seção 12).

---

## 2. Decisões do brainstorm

| Tema | Decisão |
|---|---|
| Público | Aberto/comunidade |
| Tipo de pergunta | Verdadeiro ou Falso |
| Dificuldade | Misto aleatório: perguntas dos 3 níveis embaralhadas, com resultado por nível |
| Perguntas por partida | 10 |
| Banco inicial | 60 perguntas (20 por nível) |
| Feedback | Imediato. Em caso de erro ou tempo esgotado, mostra em destaque a resposta correta e a explicação; em caso de acerto, mostra a explicação de forma resumida. Sempre com link da documentação |
| Timer | 20 s por pergunta; tempo esgotado conta como erro; bônus por velocidade |
| Login | Nenhum |
| Ranking | Leaderboard **global** no **Supabase** (plano gratuito) |
| Nickname | Pedido **só ao final da partida**, opcional, para salvar a pontuação no ranking |
| Idioma | Português (BR); termos técnicos mantidos em inglês (hooks, MCP, slash commands etc.) |
| Visual | **Dark mode** com o **laranja Anthropic** (`#D97757`) como cor de destaque |
| Stack | React + Vite + TypeScript + Tailwind CSS (SPA) + `@supabase/supabase-js` |
| Infraestrutura | **Vercel** (front-end) + **Supabase** (banco Postgres do ranking) |
| Analytics | Vercel Analytics (sem cookies, sem dados pessoais) |
| Conteúdo | Gerado pelo Claude Code com base na documentação oficial, com fonte em cada pergunta, para revisão humana |

---

## 3. Requisitos funcionais

### RF-01: Tela inicial
- Título do quiz, subtítulo curto ("Teste o que você sabe sobre o Claude Code: do básico ao avançado").
- Resumo das regras: 10 perguntas, Verdadeiro ou Falso, 20 segundos por pergunta, níveis misturados.
- Botão principal **"Começar"**.
- Botão secundário **"Ver ranking"** (abre o leaderboard, RF-10).
- Rodapé com aviso: *"Projeto independente da comunidade. Não é afiliado nem endossado pela Anthropic."*

### RF-02: Sorteio da partida
- Sortear **10 perguntas** do banco, estratificadas por nível: **3 Iniciante, 4 Intermediário, 3 Avançado**.
- Embaralhar a ordem final (níveis misturados).
- Evitar repetição entre partidas seguidas: guardar no `localStorage` os IDs das últimas 2 partidas (até 20 IDs) e priorizar perguntas fora dessa lista. Se não houver perguntas suficientes de um nível, completar com as já vistas.
- Garantir equilíbrio de respostas: cada partida deve ter entre 4 e 6 respostas "Verdadeiro". Se o sorteio cair fora disso, sortear de novo (máximo de 20 tentativas; depois, aceitar o resultado).

### RF-03: Tela de pergunta
- Indicador de progresso: "Pergunta 3 de 10" + barra de progresso.
- Etiqueta do nível (Iniciante / Intermediário / Avançado) e da categoria (ex.: "Hooks").
- Enunciado da afirmação.
- Dois botões grandes: **Verdadeiro** e **Falso**.
- Timer visual de 20 s (barra ou anel regressivo + número). Muda de cor nos últimos 5 s.
- Atalhos de teclado: `V` = Verdadeiro, `F` = Falso, `Enter` = avançar (na tela de feedback).
- Pontuação acumulada visível.

### RF-04: Timer
- 20 segundos por pergunta, começando quando a pergunta aparece.
- Ao zerar: registrar a resposta como **"tempo esgotado"** (conta como erro, 0 pontos) e mostrar o feedback.
- O timer para quando o usuário responde e fica parado durante o feedback.
- Se a aba ficar oculta (`visibilitychange`), pausar o timer e retomar ao voltar.

### RF-05: Feedback imediato
- Destacar se acertou (verde), errou (vermelho) ou esgotou o tempo (âmbar).
- **Em caso de erro ou tempo esgotado** (foco principal do feedback):
  - mostrar em destaque a **resposta correta** ("A resposta correta é **Verdadeiro**") e, no caso de erro, o que o usuário respondeu;
  - marcar visualmente o botão correto (borda/ícone ✓) e o botão escolhido (✗);
  - mostrar a **explicação completa** (1 a 3 frases), já aberta.
- **Em caso de acerto:** mensagem curta de confirmação + a explicação em formato compacto (mesmo texto, menor destaque), para reforçar o aprendizado.
- Link **"Saiba mais na documentação"** (abre em nova aba, `rel="noopener noreferrer"`).
- Pontos ganhos nesta pergunta.
- Botão **"Próxima"** (ou **"Ver resultado"** na última). Sem avanço automático.

### RF-06: Pontuação
- Acerto: **100 pontos + bônus de velocidade**.
- Bônus de velocidade: `Math.round(50 * tempoRestante / 20)` (0 a 50 pontos).
- Erro ou tempo esgotado: 0 pontos.
- Pontuação máxima teórica: 1.500.

### RF-07: Tela de resultado
- Pontuação total e número de acertos (ex.: "7/10").
- **Desempenho por nível:** acertos por nível (ex.: Iniciante 3/3, Intermediário 2/4, Avançado 2/3).
- Mensagem por faixa de acertos:
  - 0 a 4: "Bom começo! A documentação é sua amiga."
  - 5 a 7: "Mandou bem! Você já domina o essencial."
  - 8 a 9: "Excelente! Você conhece o Claude Code a fundo."
  - 10: "Perfeito! Gabaritou."
- **Revisão:** lista das 10 perguntas com a resposta do usuário, a correta, a explicação e o link (recolhível).
- Recorde pessoal salvo no `localStorage`, com destaque "Novo recorde!" quando superado.
- Bloco **"Salvar no ranking"** (RF-09), exibido antes da revisão.
- Botões **"Jogar novamente"**, **"Ver ranking"** e **"Voltar ao início"**.

### RF-09: Nickname e envio ao ranking (ao final da partida)
- Na tela de resultado, campo **Nickname** + botão **"Salvar no ranking"**. É **opcional**: o usuário pode simplesmente jogar de novo.
- Pré-preencher com o último nickname usado (`localStorage`).
- Validação (no cliente **e** no banco):
  - 3 a 20 caracteres, sem espaços no início ou no fim;
  - caracteres permitidos: letras (incluindo acentos), números, espaço, `_`, `-` e `.`;
  - bloqueio de palavrões/termos ofensivos por uma lista simples (`src/lib/nicknameBlocklist.ts`, PT-BR + EN), comparando sem acento e sem diferenciar maiúsculas.
- Cada partida pode ser salva **uma única vez**: após salvar, o botão vira "Salvo ✓" e fica desabilitado.
- Após salvar, mostrar a **posição** do usuário no ranking geral ("Você ficou em #37 de 1.204") e um link para o leaderboard com a linha dele destacada.
- Estados: carregando, sucesso, erro ("Não foi possível salvar agora. Tente de novo."). **Uma falha do Supabase nunca bloqueia o jogo**: o quiz funciona 100% offline do ranking.

### RF-10: Leaderboard global
- Tela **Ranking** acessível pela tela inicial e pela tela de resultado.
- Abas: **Geral** (todos os tempos) e **Últimos 7 dias**.
- Mostra o **Top 50**: posição, nickname, pontuação, acertos (x/10) e data relativa ("há 2 dias").
- Desempate: maior pontuação → mais acertos → envio mais antigo.
- Top 3 com destaque visual (ouro/prata/bronze discretos).
- Se o usuário acabou de salvar, destacar a linha dele; se estiver fora do Top 50, mostrar a linha dele fixada abaixo da tabela com a posição real.
- Estados: carregando (skeleton), vazio ("Seja o primeiro do ranking!"), erro com botão "Tentar de novo".

### RF-08: Analytics
Usar `@vercel/analytics` com eventos customizados:
| Evento | Propriedades |
|---|---|
| `quiz_start` | none |
| `question_answered` | `questionId`, `level`, `correct` (bool), `timedOut` (bool) |
| `quiz_complete` | `score`, `correctCount` |
| `learn_more_click` | `questionId` |
| `play_again` | none |
| `score_submitted` | `score`, `rank` |
| `leaderboard_view` | `tab` (`all` \| `week`) |

Nenhum dado pessoal é enviado ao analytics (o nickname **não** vai nos eventos). O `question_answered` permite identificar perguntas fáceis ou difíceis demais.

---

## 4. Requisitos não funcionais

| ID | Requisito |
|---|---|
| RNF-01 | **Responsivo**, mobile-first (a partir de 360 px). Botões V/F com área de toque ≥ 48 px. |
| RNF-02 | **Acessibilidade** WCAG 2.1 AA: contraste adequado (atenção ao laranja no dark mode, ver seção 7.1), foco visível, navegação completa por teclado, `aria-live="polite"` para o feedback e anúncio do timer só nos últimos 5 s (sem anunciar cada segundo). Respeitar `prefers-reduced-motion`. |
| RNF-03 | **Performance:** Lighthouse ≥ 90 em Performance, Accessibility e Best Practices. Bundle JS inicial < 150 KB gzip: o `@supabase/supabase-js` deve ser carregado por **import dinâmico** (só ao abrir o ranking ou salvar a pontuação). |
| RNF-04 | **Arquitetura:** front-end estático na Vercel; perguntas empacotadas no build; o Supabase é usado **apenas** para o ranking. O quiz funciona mesmo se o Supabase estiver fora do ar. |
| RNF-05 | **Privacidade/LGPD:** sem cookies e sem login. O único dado salvo no servidor é o nickname (público por natureza) com a pontuação. Mostrar, junto ao campo, o aviso: "Seu nickname e sua pontuação ficarão visíveis publicamente no ranking. Não use seu nome completo nem dados pessoais." O `localStorage` guarda recorde, IDs de perguntas recentes e o último nickname. |
| RNF-06 | **Marca:** o laranja (`#D97757`) é usado como cor de destaque, mas **não** usar logos, o ícone/símbolo do Claude, mascotes ou fontes proprietárias da Anthropic. Nome descritivo ("Quiz Claude Code") + aviso de projeto não oficial. |
| RNF-08 | **Segurança do ranking:** só a chave pública `anon` do Supabase vai no front-end; **RLS** ativo; inserções apenas via função `submit_score` com validação (seção 5.7). A `service_role` key **nunca** vai para o repositório nem para a Vercel. |
| RNF-07 | **Navegadores:** últimas 2 versões de Chrome, Edge, Firefox e Safari (desktop e mobile). |

---

## 5. Arquitetura técnica

### 5.1 Stack
- **React 19** com **TypeScript 7** (modo `strict`)
- **Vite** (build)
- **Tailwind CSS v4** (estilo; tokens definidos via `@theme` em `src/index.css`, sem `tailwind.config.js`)
- **Vitest** + **React Testing Library** (testes)
- **oxlint** (linter padrão do template Vite atual, compatível com as regras do ESLint) + **Prettier**
- **@vercel/analytics**
- **@supabase/supabase-js** v2 (carregado sob demanda)
- **Supabase CLI** para migrations (`supabase/migrations/`)
- Sem bibliotecas de estado globais: `useReducer` + Context basta.
- Sem roteador: a navegação entre telas é controlada por estado (`screen`), incluindo a tela `leaderboard`.

### 5.2 Estrutura de pastas
```
/
├── public/
│   └── favicon.svg              # ícone original (ex.: "V/F" estilizado)
├── src/
│   ├── data/
│   │   └── questions.json       # banco de perguntas
│   ├── types/
│   │   └── quiz.ts              # tipos TypeScript
│   ├── lib/
│   │   ├── selectQuestions.ts   # sorteio estratificado + equilíbrio V/F
│   │   ├── scoring.ts           # cálculo de pontos e mensagens
│   │   ├── storage.ts           # wrapper seguro de localStorage
│   │   ├── analytics.ts         # wrapper de eventos
│   │   ├── supabase.ts          # cliente Supabase (import dinâmico, singleton)
│   │   ├── leaderboard.ts       # submitScore(), fetchLeaderboard(), getRank()
│   │   ├── nickname.ts          # validação de nickname
│   │   ├── nicknameBlocklist.ts # termos bloqueados (em qualquer posição / só palavra inteira)
│   │   └── validateQuestions.ts # validação do banco (usado em teste)
│   ├── state/
│   │   └── quizReducer.ts       # máquina de estados do quiz
│   ├── hooks/
│   │   ├── useTimer.ts
│   │   └── useKeyboardShortcuts.ts
│   ├── components/
│   │   ├── StartScreen.tsx
│   │   ├── QuestionScreen.tsx
│   │   ├── TimerBar.tsx
│   │   ├── FeedbackPanel.tsx
│   │   ├── ResultScreen.tsx
│   │   ├── ReviewList.tsx
│   │   ├── SaveScoreForm.tsx    # nickname + salvar no ranking
│   │   ├── LeaderboardScreen.tsx
│   │   ├── LeaderboardTable.tsx
│   │   ├── LevelBadge.tsx
│   │   └── Footer.tsx
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── supabase/
│   ├── config.toml
│   └── migrations/
│       └── 0001_leaderboard.sql # tabela, RLS, funções (seção 5.7)
├── tests/                        # ou *.test.ts ao lado dos arquivos
├── .env.example                  # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

### 5.3 Modelo de dados

```ts
// src/types/quiz.ts
export type Level = 'iniciante' | 'intermediario' | 'avancado';

export type Category =
  | 'negocio'        // o que é, para quem, planos, segurança, casos de uso
  | 'uso-basico'     // instalação, CLI, IDE, desktop/web, slash commands, CLAUDE.md, permissões
  | 'avancado'       // hooks, MCP, subagentes, skills, plugins, settings, plan mode, worktrees
  | 'automacao';     // headless (-p), GitHub Actions, Agent SDK, CI/CD

export interface Question {
  id: string;            // ex.: "q001", único
  level: Level;
  category: Category;
  statement: string;     // afirmação, máx. 200 caracteres
  answer: boolean;       // true = Verdadeiro
  explanation: string;   // 1 a 3 frases, máx. 300 caracteres
  sourceUrl: string;     // link da documentação oficial
}

export interface AnswerRecord {
  questionId: string;
  userAnswer: boolean | null; // null = tempo esgotado
  correct: boolean;
  timeRemaining: number;      // segundos
  points: number;
}
```

### 5.4 Máquina de estados

```
idle ──START──▶ question ──ANSWER / TIMEOUT──▶ feedback ──NEXT──▶ question
  │                                                │
  │                                                └──NEXT (última)──▶ result ──RESTART──▶ question
  │                                                                     ├──HOME──▶ idle
  │                                                                     └──SHOW_LEADERBOARD──▶ leaderboard
  └──SHOW_LEADERBOARD──▶ leaderboard ──BACK──▶ (tela anterior: idle ou result)
```

```ts
type Screen = 'idle' | 'question' | 'feedback' | 'result' | 'leaderboard';

interface QuizState {
  screen: Screen;
  questions: Question[];   // as 10 da partida
  currentIndex: number;
  answers: AnswerRecord[];
  score: number;
  previousScreen: 'idle' | 'result' | null; // para o BACK do leaderboard
  submittedEntryId: string | null;          // evita salvar a mesma partida duas vezes
}

type Action =
  | { type: 'START'; questions: Question[] }
  | { type: 'ANSWER'; answer: boolean; timeRemaining: number }
  | { type: 'TIMEOUT' }
  | { type: 'NEXT' }
  | { type: 'RESTART'; questions: Question[] }
  | { type: 'HOME' }
  | { type: 'SHOW_LEADERBOARD' }
  | { type: 'BACK' }
  | { type: 'SCORE_SUBMITTED'; entryId: string };
```

Ao voltar do leaderboard para `result`, os dados da partida e o `submittedEntryId` são preservados.

Regras: o reducer deve ser puro. O sorteio (`selectQuestions`) acontece fora dele, e as perguntas chegam no payload, o que facilita os testes. Ignorar `ANSWER`/`TIMEOUT` fora do estado `question` (evita duplo clique e corrida com o timer).

### 5.5 Timer (`useTimer`)
- Baseado em `Date.now()` / `performance.now()` (não em contagem de ticks), para não acumular desvio.
- Atualiza a interface a cada ~100 ms.
- API: `{ timeRemaining, start(), stop(), reset() }` + callback `onExpire`.
- Pausa com `document.visibilitychange`.

### 5.6 Persistência (`storage.ts`)
Chaves no `localStorage`:
- `ccquiz:bestScore` → number
- `ccquiz:recentIds` → string[] (máx. 20)
- `ccquiz:nickname` → string (último nickname usado)

Envolver em `try/catch`: se o `localStorage` não estiver disponível (modo privado), o app funciona normalmente, sem persistência.

### 5.7 Supabase (ranking)

**Variáveis de ambiente** (Vercel + `.env.local`; documentar em `.env.example`):
```
VITE_SUPABASE_URL=https://<projeto>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-public-key>
```
Se as variáveis não existirem, esconder os botões de ranking (o quiz continua funcionando).

**Migration `supabase/migrations/0001_leaderboard.sql`.** O SQL abaixo é o rascunho original. A versão canônica é o arquivo da migration, que corrige: (1) as colunas de saída de `submit_score` passaram a se chamar `entry_id`/`entry_rank`, para evitar conflito com a coluna `id` no PL/pgSQL; (2) o rank devolvido considera o desempate por `created_at`, igual às views; (3) há `grant select` explícito nas views; (4) a regex do nickname usa faixas explícitas (`A-Za-z0-9À-ÖØ-öø-ÿ`) em vez de `[[:alnum:]]`, para não depender do locale do banco. Testes SQL: `supabase/tests/leaderboard_checks.sql`.
```sql
create table public.scores (
  id            uuid primary key default gen_random_uuid(),
  nickname      text not null
                check (char_length(nickname) between 3 and 20
                       and nickname ~ '^[[:alnum:]À-ÿ _.\-]+$'
                       and nickname = btrim(nickname)),
  score         int  not null check (score between 0 and 1500),
  correct_count int  not null check (correct_count between 0 and 10),
  created_at    timestamptz not null default now(),
  -- consistência: cada acerto vale de 100 a 150 pontos
  check (score between correct_count * 100 and correct_count * 150)
);

create index scores_rank_idx on public.scores (score desc, correct_count desc, created_at asc);
create index scores_created_idx on public.scores (created_at desc);

alter table public.scores enable row level security;

-- Leitura pública do ranking
create policy "scores_select_public" on public.scores
  for select to anon, authenticated using (true);

-- Sem policy de insert/update/delete: escrita só via função abaixo.

-- Envio de pontuação com validação + limite simples anti-spam
create or replace function public.submit_score(
  p_nickname text, p_score int, p_correct_count int
) returns table (id uuid, rank bigint)
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  -- anti-spam: no máx. 5 envios do mesmo nickname por minuto
  if (select count(*) from scores
      where lower(nickname) = lower(btrim(p_nickname))
        and created_at > now() - interval '1 minute') >= 5 then
    raise exception 'rate_limited';
  end if;

  insert into scores (nickname, score, correct_count)
  values (btrim(p_nickname), p_score, p_correct_count)
  returning scores.id into v_id;

  return query
    select v_id, (select count(*) + 1 from scores s
                  where s.score > p_score
                     or (s.score = p_score and s.correct_count > p_correct_count));
end $$;

revoke all on function public.submit_score from public;
grant execute on function public.submit_score to anon, authenticated;

-- Views do ranking com posição (também usadas para o usuário fora do Top 50)
create or replace view public.leaderboard_all with (security_invoker = true) as
  select id, nickname, score, correct_count, created_at,
         rank() over (order by score desc, correct_count desc, created_at asc) as position
  from scores;

create or replace view public.leaderboard_week with (security_invoker = true) as
  select id, nickname, score, correct_count, created_at,
         rank() over (order by score desc, correct_count desc, created_at asc) as position
  from scores where created_at > now() - interval '7 days';
```
> `security_invoker = true` (Postgres 15+) faz as views respeitarem o RLS da tabela.

**Uso no front-end (`lib/leaderboard.ts`):**
- `submitScore(nickname, score, correctCount)` → `supabase.rpc('submit_score', {...})` → `{ id, rank }`
- `fetchLeaderboard(tab)` → `from('leaderboard_all' | 'leaderboard_week').select('*').order('position').limit(50)`
- `getEntryPosition(id, tab)` → `select('position').eq('id', id).single()`
- Timeout de 8 s nas chamadas; mapear erros (`rate_limited`, violação de check, rede) para mensagens amigáveis em PT-BR.

**Limitação conhecida (anti-trapaça):** como a pontuação é calculada no navegador, um usuário técnico pode enviar uma pontuação falsa dentro dos limites válidos. No MVP isso é aceitável: as constraints limitam valores impossíveis e a moderação é manual (apagar linhas pelo painel do Supabase). Validação no servidor (Edge Function recalculando as respostas) fica no roadmap.

---

## 6. Conteúdo: banco de perguntas

### 6.1 Diretrizes de redação
1. **Fonte obrigatória:** toda pergunta deve ter base na **documentação oficial do Claude Code** (https://code.claude.com/docs, ou a URL oficial vigente da Anthropic). O `sourceUrl` deve apontar para a página específica do tema. **Verificar os fatos e os links na documentação no momento da geração**, já que o produto evolui rápido.
2. **Afirmações sem ambiguidade:** devem ser inequivocamente verdadeiras ou falsas. Evitar "sempre", "nunca" e "apenas", a menos que sejam o ponto da pergunta e estejam corretos.
3. **Afirmações falsas plausíveis:** o erro deve ser um equívoco comum, não um absurdo.
4. **Evitar fatos voláteis:** nada de preços exatos, limites numéricos de uso, nomes de versão ou datas que mudam com frequência.
5. **Equilíbrio:** em cada nível, entre 45% e 55% de respostas Verdadeiras.
6. **A explicação ensina:** diz *por que* é verdadeiro ou falso e, quando a afirmação é falsa, qual é o correto.
7. **Linguagem:** PT-BR claro; termos técnicos em inglês com `código` quando forem comandos (ex.: `/init`, `claude -p`).

### 6.2 Distribuição (60 perguntas)

| Nível | Qtde | Público | Categorias predominantes |
|---|---|---|---|
| Iniciante | 20 | Negócio/curioso | `negocio` (~12), `uso-basico` (~8) |
| Intermediário | 20 | Dev começando | `uso-basico` (~12), `avancado` (~5), `automacao` (~3) |
| Avançado | 20 | Power user | `avancado` (~12), `automacao` (~8) |

### 6.3 Temas sugeridos por nível
- **Iniciante:** o que é o Claude Code (ferramenta de programação agêntica); onde roda (terminal, IDEs como VS Code e JetBrains, app desktop, web); capacidade de ler, editar arquivos e executar comandos; pedido de permissão antes de ações; conceitos de segurança e privacidade; casos de uso (entender código, corrigir bugs, criar features, escrever testes); relação com os modelos Claude.
- **Intermediário:** `CLAUDE.md` e memória; `/init`; slash commands comuns (`/help`, `/clear`, `/compact`, `/model`); modos de permissão; plan mode; referenciar arquivos com `@`; retomar conversas (`--continue`/`--resume`); integração com git; `settings.json` (usuário × projeto).
- **Avançado:** hooks (eventos como `PreToolUse`/`PostToolUse`, executados pelo harness e não pelo modelo); servidores MCP e escopos de configuração; subagentes; skills; plugins; slash commands customizados; modo headless (`claude -p`) e saída JSON; GitHub Actions; Claude Agent SDK; git worktrees para sessões paralelas; regras de permissão allow/deny.

### 6.4 Exemplos (formato de referência; validar na documentação antes de usar)
```json
[
  {
    "id": "q001",
    "level": "iniciante",
    "category": "negocio",
    "statement": "O Claude Code pode ler arquivos do seu projeto, editar código e executar comandos no terminal.",
    "answer": true,
    "explanation": "O Claude Code é uma ferramenta de programação agêntica: ele entende a base de código, edita arquivos e executa comandos, pedindo permissão conforme a configuração.",
    "sourceUrl": "https://code.claude.com/docs/en/overview"
  },
  {
    "id": "q021",
    "level": "intermediario",
    "category": "uso-basico",
    "statement": "O comando /init gera um arquivo CLAUDE.md com informações sobre o projeto.",
    "answer": true,
    "explanation": "O /init analisa o repositório e cria um CLAUDE.md, que o Claude Code carrega como contexto em sessões futuras.",
    "sourceUrl": "https://code.claude.com/docs/en/memory"
  },
  {
    "id": "q041",
    "level": "avancado",
    "category": "avancado",
    "statement": "Hooks são sugestões que o modelo pode decidir ignorar.",
    "answer": false,
    "explanation": "Hooks são comandos executados pelo próprio harness do Claude Code em eventos definidos (ex.: PreToolUse). Por isso, rodam de forma determinística, sem depender da decisão do modelo.",
    "sourceUrl": "https://code.claude.com/docs/en/hooks"
  },
  {
    "id": "q042",
    "level": "avancado",
    "category": "automacao",
    "statement": "A flag -p (print) executa o Claude Code de forma não interativa, útil para scripts e CI.",
    "answer": true,
    "explanation": "Com `claude -p \"prompt\"` o Claude Code responde e encerra, sem abrir a sessão interativa. É a base do uso headless em pipelines.",
    "sourceUrl": "https://code.claude.com/docs/en/headless"
  }
]
```

### 6.4.1 Onde editar
As perguntas são escritas em `scripts/questions-source.mjs` e `npm run build:questions` gera `src/data/questions.json` e `docs/questions-review.md`. As URLs seguem o formato `https://code.claude.com/docs/en/<página>`.

### 6.5 Validação automática do banco
Criar um teste (`validateQuestions.test.ts`) que falhe se:
- algum `id` estiver duplicado;
- algum campo obrigatório estiver ausente ou vazio;
- `level`/`category` tiverem valores fora dos tipos;
- `statement` > 200 ou `explanation` > 300 caracteres;
- `sourceUrl` não for uma URL `https://` válida;
- algum nível tiver menos de 10 perguntas (o sorteio precisa de folga);
- a proporção de Verdadeiras de algum nível estiver fora de 40% a 60%.

### 6.6 Revisão humana
Gerar também o arquivo `docs/questions-review.md`: uma tabela com ID, nível, afirmação, resposta e link, para o responsável revisar antes do deploy em produção.

---

## 7. UI/UX

### 7.1 Diretrizes visuais (dark mode + laranja Anthropic)
Tema **escuro único** (sem alternância claro/escuro no MVP), moderno e limpo, com o laranja como cor de destaque.

**Paleta (tokens `@theme` em `src/index.css`, ex.: `bg-surface`, `text-accent`):**
| Token | Hex | Uso |
|---|---|---|
| `bg` | `#141413` | fundo da página |
| `surface` | `#1F1E1D` | cards |
| `surface-2` | `#2A2927` | inputs, linhas alternadas da tabela, hover |
| `border` | `#3A3937` | bordas sutis |
| `text` | `#F5F4EF` | texto principal |
| `text-muted` | `#A8A69F` | texto secundário |
| `accent` | `#D97757` | **laranja Anthropic**: botões primários, barra de progresso, timer, foco, destaques |
| `accent-hover` | `#E38A6C` | hover do primário |
| `success` | `#4ADE80` | acerto |
| `error` | `#F87171` | erro |
| `warning` | `#FBBF24` | tempo esgotado / timer nos últimos 5 s |

**Regras de contraste (obrigatórias):**
- **Texto sobre botão laranja deve ser escuro** (`#141413`): contraste ≈ 5,9:1. Texto branco sobre `#D97757` (≈ 3:1) **não passa** no AA para texto normal.
- Laranja como **texto** sobre `bg`/`surface` é permitido (≈ 5,5:1+), mas apenas para destaques curtos (pontuação, links).
- Anel de foco: `outline` 2 px `accent` com `offset` 2 px.

**Demais diretrizes:**
- Cards `surface` com cantos arredondados (`rounded-2xl`) e borda `border`. Evitar sombras pesadas; usar um leve brilho laranja (`shadow-[0_0_24px_rgba(217,119,87,0.15)]`) só no card ativo.
- Feedback sempre com ícone + texto, nunca só cor.
- Tipografia sans-serif do sistema ou Inter; números (pontuação, timer) com `tabular-nums`. Enunciado ≥ 20 px no desktop.
- Etiquetas de nível em tons dessaturados para não competir com o laranja: Iniciante (verde-água), Intermediário (azul), Avançado (lilás).
- Definir `color-scheme: dark` e `<meta name="theme-color" content="#141413">`.
- Microanimações sutis (transição entre perguntas, preenchimento da barra), desligadas com `prefers-reduced-motion`.

### 7.2 Wireframe: pergunta
```
┌──────────────────────────────────────────┐
│ Pergunta 3 de 10        ★ 340 pts        │
│ ▓▓▓▓▓▓░░░░░░░░░░░░░░                     │
│                                          │
│ [Intermediário]  [Uso básico]            │
│                                          │
│ O comando /init gera um arquivo          │
│ CLAUDE.md com informações do projeto.    │
│                                          │
│ ⏱ ████████████░░░░░░  14s                │
│                                          │
│ ┌──────────────┐   ┌──────────────┐      │
│ │ ✓ Verdadeiro │   │  ✗ Falso     │      │
│ └──────────────┘   └──────────────┘      │
│        atalhos: V / F                    │
└──────────────────────────────────────────┘
```

### 7.3 Wireframe: feedback em caso de erro (destaque principal)
```
┌──────────────────────────────────────────┐
│ ✗ Não foi dessa vez              +0 pts  │
│                                          │
│ Você respondeu: FALSO                    │
│ ┌──────────────────────────────────────┐ │
│ │ ✓ Resposta correta: VERDADEIRO       │ │  ← caixa com borda laranja
│ └──────────────────────────────────────┘ │
│                                          │
│ Por quê?                                 │
│ O /init analisa o repositório e cria um  │
│ CLAUDE.md, carregado em sessões futuras. │
│                                          │
│ 📖 Saiba mais na documentação ↗          │
│                     [ Próxima → ]        │
└──────────────────────────────────────────┘
```
Tempo esgotado: mesmo layout, com o título "⏱ Tempo esgotado" e sem a linha "Você respondeu".

### 7.3.1 Wireframe: feedback em caso de acerto (compacto)
```
┌──────────────────────────────────────────┐
│ ✓ Você acertou!               +135 pts   │
│ O /init cria um CLAUDE.md com o contexto │
│ do projeto.   📖 Documentação ↗          │
│                     [ Próxima → ]        │
└──────────────────────────────────────────┘
```

### 7.4 Wireframe: resultado
```
┌──────────────────────────────────────────┐
│          Você fez 1.120 pontos           │
│              7 de 10 acertos             │
│    "Mandou bem! Você já domina o         │
│          essencial."                     │
│                                          │
│  Iniciante      ███ 3/3                  │
│  Intermediário  ██░░ 2/4                 │
│  Avançado       ██░ 2/3                  │
│                                          │
│  Recorde: 1.240                          │
│                                          │
│  ── Salvar no ranking global ──          │
│  Nickname: [ dev_felino_____ ] [Salvar]  │
│  ⓘ Nickname e pontuação ficam públicos.  │
│  (após salvar: "Você ficou em #37 🏆")   │
│                                          │
│  ▸ Revisar respostas                     │
│                                          │
│ [ Jogar novamente ] [ Ranking ] [Início] │
└──────────────────────────────────────────┘
```

### 7.5 Wireframe: ranking
```
┌──────────────────────────────────────────┐
│ ← Voltar            🏆 Ranking global    │
│ [ Geral ]  [ Últimos 7 dias ]            │
│                                          │
│  #  Nickname        Pontos  Acertos      │
│ 🥇1 ana.dev          1.462   10/10       │
│ 🥈2 Joao_CC          1.418   10/10       │
│ 🥉3 mari-ops         1.305    9/10       │
│  4 ...                                   │
│ ...                                      │
│ ───────────────────────────────────────  │
│ 37 dev_felino (você) 1.120    7/10       │  ← destacado em laranja
└──────────────────────────────────────────┘
```

---

## 8. Testes

### 8.1 Unitários (Vitest)
- `selectQuestions`: retorna 10 perguntas; respeita 3/4/3 por nível; sem IDs duplicados; equilíbrio V/F entre 4 e 6; prioriza perguntas não recentes; funciona com banco pequeno.
- `scoring`: acerto com 20 s restantes = 150; acerto com 0 s = 100; erro = 0; timeout = 0; mensagens por faixa.
- `quizReducer`: todas as transições; ignora `ANSWER` fora de `question`; `RESTART` zera o estado.
- `useTimer`: expira em 20 s (com fake timers); para ao responder; pausa com aba oculta.
- `storage`: funciona quando o `localStorage` lança exceção.
- `validateQuestions`: regras da seção 6.5 aplicadas ao `questions.json` real.
- `nickname`: aceita "ana.dev", "João_CC"; rejeita "ab", 21+ caracteres, espaços nas pontas, emojis, termos da blocklist (inclusive com acento ou maiúsculas variadas).
- `leaderboard`: com o cliente Supabase **mockado**, testar o mapeamento de sucesso, `rate_limited`, erro de rede e timeout.

### 8.2 Componentes (React Testing Library)
- Fluxo completo: início → 10 respostas → resultado.
- Atalhos `V`/`F`/`Enter`.
- Feedback mostra explicação e link com `target="_blank"`.
- Tempo esgotado mostra o estado de "tempo esgotado".
- Em caso de erro, o feedback mostra a resposta do usuário, a resposta correta e a explicação completa.
- `SaveScoreForm`: valida o nickname, desabilita após salvar, mostra a posição, mostra o erro sem quebrar a tela.
- `LeaderboardScreen`: estados carregando, vazio, erro e lista; troca de abas; destaque da linha do usuário.
- Sem variáveis do Supabase, os botões de ranking não aparecem.

### 8.2.1 Banco (opcional, recomendado)
- Rodar a migration no Supabase local (`supabase start` + `supabase db reset`) e testar, via SQL, que: insert direto pelo papel `anon` é negado; `submit_score` aceita valores válidos; rejeita `score` incompatível com `correct_count`; rejeita nickname inválido; aplica o rate limit.

### 8.3 Comandos
- `npm run dev`, `npm run build`, `npm run preview`, `npm run test`, `npm run lint`
- O build deve falhar se `tsc` ou os testes falharem (`"build": "tsc -b && vite build"`; testes rodam no CI).

---

## 9. Deploy e infraestrutura (Vercel + Supabase)

```
Navegador ──HTTPS──▶ Vercel (SPA estática + Vercel Analytics)
    │
    └──HTTPS (supabase-js, anon key)──▶ Supabase (Postgres: tabela scores, RLS, RPC submit_score)
```

### 9.1 Supabase (plano gratuito)
1. Criar o projeto no Supabase (região `sa-east-1` / São Paulo, para menor latência no Brasil).
2. Aplicar a migration: `supabase link --project-ref <ref>` + `supabase db push` (ou colar o SQL no SQL Editor).
3. Copiar `Project URL` e a chave `anon public` para as variáveis da Vercel.
4. **Atenção ao plano gratuito:** projetos sem atividade por 7 dias são **pausados**. Mitigação: o próprio uso do ranking mantém o projeto ativo; opcionalmente, um GitHub Action semanal fazendo um `select` leve (`.github/workflows/keepalive.yml`). Se pausado, o app continua funcionando sem ranking (RNF-04).
5. Limites do plano gratuito (500 MB de banco) são muito maiores que a necessidade (cada linha tem menos de 100 bytes).

### 9.2 Vercel
- Framework preset "Vite", output `dist/`.
- Variáveis de ambiente `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em Production e Preview.
- Deploy automático a cada push na `main`; preview por pull request.
- Habilitar Vercel Analytics no projeto (o componente `<Analytics />` em `main.tsx`).
- Header `Content-Security-Policy` em `vercel.json` permitindo `connect-src` para `https://*.supabase.co` e para o Vercel Analytics.
- Metatags: `title`, `description`, Open Graph básico (título, descrição, imagem original simples) e `lang="pt-BR"`.
- (Opcional) GitHub Actions rodando `lint` + `test` + `build` em PRs.

---

## 10. Critérios de aceite do MVP

- [ ] Usuário joga uma partida completa de 10 perguntas, no desktop e no mobile, sem login.
- [ ] Cada partida tem 3 Iniciante, 4 Intermediário e 3 Avançado, em ordem embaralhada.
- [ ] Timer de 20 s funciona; tempo esgotado conta como erro e mostra o feedback.
- [ ] Feedback imediato; em caso de erro ou tempo esgotado, mostra em destaque a resposta correta e a explicação completa, com link da documentação.
- [ ] Ao final, o usuário pode (opcionalmente) informar um nickname e salvar a pontuação no ranking global do Supabase, uma vez por partida, e vê sua posição.
- [ ] Leaderboard com abas Geral e Últimos 7 dias, Top 50 e destaque da linha do usuário.
- [ ] Inserção direta na tabela pelo papel `anon` é bloqueada (RLS); só `submit_score` grava.
- [ ] Com o Supabase fora do ar ou sem variáveis de ambiente, o quiz funciona normalmente.
- [ ] Dark mode com o laranja `#D97757` aplicado conforme a seção 7.1, com contraste AA verificado.
- [ ] Pontuação segue a regra da seção RF-06.
- [ ] Tela de resultado mostra total, acertos, desempenho por nível, recorde e revisão.
- [ ] Banco com 60 perguntas válidas (passa no teste de validação), cada uma com `sourceUrl` verificado.
- [ ] `docs/questions-review.md` gerado para revisão humana.
- [ ] Navegação completa por teclado; Lighthouse ≥ 90 (Performance, Accessibility, Best Practices).
- [ ] Eventos de analytics da seção RF-08 disparando.
- [ ] Aviso "projeto não oficial" visível; nenhum logo/marca da Anthropic.
- [ ] `npm run build`, `npm run test` e `npm run lint` passam sem erros.
- [ ] README com instruções de execução, setup do Supabase, deploy na Vercel e como adicionar perguntas e moderar o ranking.

---

## 11. Plano de implementação sugerido (para o Claude Code)

1. **Setup:** criar o projeto Vite React-TS, configurar Tailwind v4, oxlint, Prettier e Vitest.
2. **Tipos e dados:** `types/quiz.ts`; `questions.json` com 6 perguntas provisórias (2 por nível) para desenvolver.
3. **Lógica pura + testes:** `selectQuestions`, `scoring`, `quizReducer`, `storage`.
4. **Hooks:** `useTimer`, `useKeyboardShortcuts` + testes.
5. **Telas:** Start → Question/Timer → Feedback → Result/Review.
6. **Supabase:** migration (seção 5.7), `.env.example`, `lib/supabase.ts` (import dinâmico), `lib/leaderboard.ts`, validação de nickname + testes com mock.
7. **Ranking na interface:** `SaveScoreForm` na tela de resultado e `LeaderboardScreen`.
8. **Analytics:** wrapper + eventos.
9. **Tema e acessibilidade:** tokens do dark mode, verificação de contraste, revisão com teclado e leitor de tela.
10. **Conteúdo:** pesquisar a documentação oficial e gerar as 60 perguntas seguindo a seção 6; rodar o teste de validação; gerar `docs/questions-review.md`.
11. **Polimento:** metatags, favicon original, `vercel.json` (CSP), README com passo a passo do Supabase e da Vercel.
12. **Verificação final:** checklist da seção 10.

> O Claude Code **não** deve criar o projeto no Supabase nem configurar a Vercel por conta própria: deve deixar migration, `.env.example` e README prontos, e o responsável executa os passos da seção 9 com as próprias contas.

---

## 12. Roadmap pós-MVP (ideias)

- Card de resultado para compartilhar (LinkedIn, X, WhatsApp)
- Títulos/badges por desempenho
- Validação de pontuação no servidor (Supabase Edge Function recalculando as respostas da partida)
- Captcha (ex.: Cloudflare Turnstile) no envio ao ranking, se houver spam
- Rankings por período (mensal) e por nível
- Modo por nível ou por categoria escolhida pelo usuário
- Versão em inglês (i18n)
- Partidas configuráveis (10/20/30 perguntas)
- Processo periódico de atualização das perguntas conforme a evolução do Claude Code (usando o evento `question_answered` para identificar perguntas problemáticas)

---

## 13. Riscos e mitigações

| Risco | Mitigação |
|---|---|
| Perguntas desatualizadas (o Claude Code evolui rápido) | Evitar fatos voláteis; `sourceUrl` em cada pergunta; revisão periódica |
| Perguntas ambíguas geram frustração | Diretrizes da seção 6.1; revisão humana; análise da taxa de acerto por pergunta |
| Confusão com produto oficial / uso de marca | Aviso de projeto não oficial visível; o laranja é usado só como cor de destaque, sem logos, símbolo do Claude ou fontes proprietárias |
| Pontuações falsas no ranking | Constraints e `submit_score` limitam valores impossíveis; moderação manual no painel do Supabase; validação no servidor no roadmap |
| Nicknames ofensivos | Blocklist no cliente; remoção manual pelo painel; aviso de uso no campo |
| Spam de envios | Rate limit por nickname na função; captcha no roadmap |
| Projeto Supabase pausado (plano gratuito) | Keepalive semanal opcional; o app degrada sem quebrar |
| Banco pequeno gera repetição | 60 perguntas + priorização de perguntas não vistas recentemente |
