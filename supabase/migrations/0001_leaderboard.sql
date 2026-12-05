-- Ranking global do Quiz Claude Code (PRD §5.7).
-- Escrita somente via public.submit_score (security definer); leitura pública via views.
--
-- ATENÇÃO: as regras abaixo têm espelho no front-end. Mude os dois juntos:
--   * nickname: src/lib/nickname.ts (tamanho, caracteres permitidos, sem espaços nas pontas)
--   * pontuação: src/lib/scoring.ts (cada acerto vale de 100 a 150 pontos)

create table public.scores (
  id            uuid primary key default gen_random_uuid(),
  nickname      text not null,
  score         integer not null,
  correct_count integer not null,
  created_at    timestamptz not null default now(),

  constraint scores_nickname_length  check (char_length(nickname) between 3 and 20),
  constraint scores_nickname_trimmed check (nickname = btrim(nickname)),
  -- Faixas explícitas (não [[:alnum:]]) para não depender do locale do banco.
  constraint scores_nickname_chars   check (nickname ~ '^[A-Za-z0-9À-ÖØ-öø-ÿ _.-]+$'),
  constraint scores_score_range      check (score between 0 and 1500),
  constraint scores_correct_range    check (correct_count between 0 and 10),
  constraint scores_score_consistent check (score between correct_count * 100 and correct_count * 150)
);

comment on table public.scores is 'Pontuações do ranking global. Moderação: apagar linhas pelo painel.';

create index scores_rank_idx    on public.scores (score desc, correct_count desc, created_at asc);
create index scores_created_idx on public.scores (created_at desc);
create index scores_nick_recent_idx on public.scores (lower(nickname), created_at desc);

-- RLS: leitura pública; nenhuma policy de escrita (insert/update/delete negados).
alter table public.scores enable row level security;

create policy scores_select_public on public.scores
  for select to anon, authenticated
  using (true);

-- Defesa em profundidade: além do RLS, sem privilégio de escrita direta.
revoke insert, update, delete, truncate on public.scores from anon, authenticated;
grant select on public.scores to anon, authenticated;

-- Envio de pontuação: valida (via constraints), aplica limite anti-spam e devolve a posição.
create or replace function public.submit_score(
  p_nickname      text,
  p_score         integer,
  p_correct_count integer
)
returns table (entry_id uuid, entry_rank bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nickname text := btrim(p_nickname);
  v_id       uuid;
  v_rank     bigint;
begin
  -- Anti-spam simples: no máximo 5 envios do mesmo nickname por minuto.
  if (
    select count(*)
    from public.scores s
    where lower(s.nickname) = lower(v_nickname)
      and s.created_at > now() - interval '1 minute'
  ) >= 5 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  insert into public.scores (nickname, score, correct_count)
  values (v_nickname, p_score, p_correct_count)
  returning id into v_id;

  -- Mesma ordem das views: score desc, correct_count desc, created_at asc.
  -- A entrada nova é a mais recente, então empates de (score, correct_count) ficam à frente.
  select count(*) + 1 into v_rank
  from public.scores s
  where s.id <> v_id
    and (s.score > p_score or (s.score = p_score and s.correct_count >= p_correct_count));

  return query select v_id, v_rank;
end;
$$;

revoke all on function public.submit_score(text, integer, integer) from public;
grant execute on function public.submit_score(text, integer, integer) to anon, authenticated;

-- Views do ranking com posição. security_invoker: respeitam o RLS da tabela.
create or replace view public.leaderboard_all
with (security_invoker = true) as
  select id, nickname, score, correct_count, created_at,
         rank() over (order by score desc, correct_count desc, created_at asc) as position
  from public.scores;

create or replace view public.leaderboard_week
with (security_invoker = true) as
  select id, nickname, score, correct_count, created_at,
         rank() over (order by score desc, correct_count desc, created_at asc) as position
  from public.scores
  where created_at > now() - interval '7 days';

grant select on public.leaderboard_all, public.leaderboard_week to anon, authenticated;
