# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

The spec is [quiz-claude-code.prd.md](quiz-claude-code.prd.md): a PRD (in Portuguese) for a public True/False quiz web app about Claude Code, with a global leaderboard. Read the relevant PRD section before implementing anything; follow its implementation order (section 11) and its acceptance checklist (section 10). When the code diverges from the PRD on purpose, update the PRD in the same change.

All user-facing text is **PT-BR**. Technical terms stay in English (hooks, MCP, slash commands, etc.).

## Commands

```bash
npm run dev            # Vite dev server
npm run build          # tsc -b && vite build (fails on type errors)
npm run preview
npm run test           # Vitest
npx vitest run src/lib/scoring.test.ts      # single test file
npx vitest run -t "nome do teste"           # single test by name
npm run lint           # oxlint --deny-warnings
npm run format         # prettier (format:check in CI)
npm run preflight      # lint + format:check + test + build (used by the code-reviewer skill)
npm run build:og       # public/og-image.svg → public/og-image.png (social share image)
npm run build:questions   # scripts/questions-source.mjs → src/data/questions.json + docs/questions-review.md
```

There is no local Supabase (no Docker/Supabase CLI on this machine). Validate SQL by running `supabase/tests/leaderboard_checks.sql` in the Supabase SQL Editor after the migration; it runs as `anon` inside a rolled-back transaction.

Node.js is a portable install at `%LOCALAPPDATA%/nodejs` (on the user PATH). A shell started before the install may need it prepended: `export PATH="/c/Users/FELIPE LOJA/AppData/Local/nodejs:$PATH"`.

## Architecture (the big picture)

**Stack:** React 19 + Vite 8 + TypeScript 7 (strict) + Tailwind v4 SPA on Vercel. Theme tokens live in `@theme` in `src/index.css` (there is no `tailwind.config.js`); use classes like `bg-surface`, `text-accent`, `text-on-accent`. Supabase (Postgres) is used **only** for the leaderboard.

**Game flow is a pure reducer state machine** (`src/state/quizReducer.ts`), with screens `idle → question → feedback → … → result`, plus `leaderboard` reachable from `idle` and `result` (`BACK` returns to the previous screen and preserves the match result). There is no router. Key rules:
- Randomness lives outside the reducer: `selectQuestions()` picks the 10 questions and passes them in the `START`/`RESTART` payload.
- `ANSWER`/`TIMEOUT` are ignored outside the `question` screen (guards against a double click racing the timer).
- `submittedEntryId` in state prevents saving the same match to the leaderboard twice.

**Question selection** (`src/lib/selectQuestions.ts`): stratified at 3 iniciante / 4 intermediario / 3 avancado, shuffled, with 4–6 "true" answers per match (re-roll up to 20 times), and it deprioritizes IDs seen recently (`localStorage`).

**Scoring** (`src/lib/scoring.ts`): correct = `100 + round(50 * timeRemaining / 20)`; wrong or timeout = 0; max 1500. The DB `check` constraint (`score between correct_count*100 and correct_count*150`) mirrors this formula: **change both together**.

**Timer** (`useTimer`): wall-clock based (not tick counting), 20 s, pauses on `visibilitychange`, and is stopped during feedback.

**Question bank:** edit `scripts/questions-source.mjs` (compact rows), never `src/data/questions.json` directly. `npm run build:questions` regenerates the JSON and `docs/questions-review.md`. 60 questions (20 per level, 10 true / 10 false), each with a `sourceUrl` under `https://code.claude.com/docs/en/<page>` (no `.md`). `validateQuestions.test.ts` enforces the schema and balance rules in PRD §6.5. Content rules are in PRD §6.1: verify facts against the current docs, and avoid volatile facts (prices, limits, versions).

**Leaderboard / Supabase** (`supabase/migrations/`, `src/lib/supabase.ts`, `src/lib/leaderboard.ts`):
- The client only ever uses the `anon` key. RLS allows `select` only. **All writes go through the `submit_score` RPC** (`security definer`), which validates input and rate-limits. Never add an insert policy.
- Reads go through the `leaderboard_all` / `leaderboard_week` views (`security_invoker = true`), which expose a `position` column. `submit_score` returns `(entry_id, entry_rank)`; its rank must match the views' order (`score desc, correct_count desc, created_at asc`).
- The migration in `supabase/migrations/` is the canonical SQL; the SQL in PRD §5.7 is an earlier draft.
- `@supabase/supabase-js` must be **dynamically imported** (bundle budget < 150 KB gzip).
- **The quiz must work with Supabase down or with the env vars missing**: hide the ranking UI when `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are absent, and never let a leaderboard error block gameplay.
- Nickname length, trimming and the allowed character set (`^[A-Za-z0-9À-ÖØ-öø-ÿ _.-]+$`, explicit ranges, not `[[:alnum:]]`) exist both in `src/lib/nickname.ts` and in the DB `check`: keep them in sync. The blocklist (`src/lib/nicknameBlocklist.ts`) is client-only and has two tiers: substring terms and whole-word terms, to avoid false positives like "computador".
- Do not create Supabase or Vercel projects yourself; provide the migrations, `.env.example` and README steps.

**Analytics:** `@vercel/analytics` custom events go through `src/lib/analytics.ts` (event list in PRD RF-08). Never send the nickname. `question_answered` is emitted from an effect over `state.answers` (one event per answer the reducer actually recorded), not from the click/timeout handlers, so a timeout racing a click is counted once.

**Async results vs. match identity:** `App` keeps a `matchId` (bumped on start/restart/home). A leaderboard save that resolves after the player started another match is discarded; never let async callbacks write match-scoped state without checking it.

**Open Graph:** `index.html` uses `%SITE_URL%`, replaced at build by a plugin in `vite.config.ts` (`VITE_SITE_URL` → `VERCEL_PROJECT_PRODUCTION_URL` → empty/relative). Social networks need the PNG (`npm run build:og`), not the SVG.

## Visual and brand constraints

- Dark theme only. Use the tokens in PRD §7.1 (accent orange `#D97757`).
- **Text on orange buttons must be dark (`#141413`)**: white on `#D97757` fails WCAG AA.
- Feedback states always pair color with an icon and text.
- Do not use Anthropic or Claude logos, the Claude symbol, or proprietary fonts. Keep the "projeto não oficial" disclaimer in the footer.
