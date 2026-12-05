-- Testes do ranking. Cole no SQL Editor do Supabase DEPOIS de aplicar a migration
-- e execute tudo. Roda como o papel `anon` (o mesmo do site) dentro de uma transação
-- que é desfeita no final: nada fica gravado.
--
-- Resultado esperado: uma linha "TODOS OS TESTES PASSARAM".
-- Se algum teste falhar, a execução para com a mensagem "FALHOU: ...".

begin;
set local role anon;

-- 1. Insert direto na tabela é negado
do $$
begin
  begin
    insert into public.scores (nickname, score, correct_count) values ('direto', 100, 1);
    raise exception 'FALHOU 1: insert direto foi permitido';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 2. RPC válida é aceita (inclusive com acento no nickname)
do $$
declare r record;
begin
  select * into r from public.submit_score('João_CC', 1234, 9);
  if r.entry_id is null or r.entry_rank < 1 then
    raise exception 'FALHOU 2: submit_score válido não devolveu id/rank';
  end if;
end $$;

-- 3. Pontuação incompatível com acertos é rejeitada
do $$
begin
  begin
    perform public.submit_score('teste_sql', 1500, 5);
    raise exception 'FALHOU 3: score 1500 com 5 acertos foi aceito';
  exception when check_violation then null;
  end;
  begin
    perform public.submit_score('teste_sql', 99999, 10);
    raise exception 'FALHOU 3: score acima de 1500 foi aceito';
  exception when check_violation then null;
  end;
end $$;

-- 4. Nicknames inválidos são rejeitados
do $$
declare
  bad text;
begin
  foreach bad in array array['ab', repeat('a', 21), 'emoji😀', 'semi;colon', 'tab	x'] loop
    begin
      perform public.submit_score(bad, 100, 1);
      raise exception 'FALHOU 4: nickname inválido aceito: %', bad;
    exception when check_violation then null;
    end;
  end loop;
end $$;

-- 5. Rate limit: o 6º envio do mesmo nickname no mesmo minuto é bloqueado
do $$
begin
  for i in 1..5 loop
    perform public.submit_score('spammer', 100, 1);
  end loop;
  begin
    perform public.submit_score('SPAMMER', 100, 1);
    raise exception 'FALHOU 5: 6º envio não foi bloqueado';
  exception when raise_exception then
    if sqlerrm <> 'rate_limited' then raise; end if;
  end;
end $$;

-- 6. A posição devolvida bate com a view do ranking
do $$
declare
  r record;
  v_pos bigint;
begin
  perform public.submit_score('empate_a', 700, 5);
  select * into r from public.submit_score('empate_b', 700, 5);
  select position into v_pos from public.leaderboard_all where id = r.entry_id;
  if v_pos is distinct from r.entry_rank then
    raise exception 'FALHOU 6: rank da função (%) difere da view (%)', r.entry_rank, v_pos;
  end if;
end $$;

-- 7. anon lê as views; update/delete continuam negados
do $$
declare n bigint;
begin
  select count(*) into n from public.leaderboard_week;
  if n < 1 then raise exception 'FALHOU 7: leaderboard_week vazio para anon'; end if;
  begin
    delete from public.scores;
    raise exception 'FALHOU 7: delete permitido';
  exception when insufficient_privilege then null;
  end;
end $$;

select 'TODOS OS TESTES PASSARAM' as resultado;

rollback;
