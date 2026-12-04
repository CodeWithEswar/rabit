-- Run after migrations against a disposable local database.
begin;

insert into auth.users(id, email)
select ('18598000-a213-4c48-8001-' || lpad(i::text, 12, '0'))::uuid,
  'leaderboard-test-' || i || '@example.com'
from generate_series(1, 5) i;

insert into public.profiles(id, display_name)
select id, 'Board fixture ' || right(id::text, 1)
from auth.users where id::text like '18598000-a213-4c48-8001-%'
on conflict (id) do update set display_name = excluded.display_name;

insert into public.user_progression(user_id, leaderboard_joined_at, public_show_level, public_show_rank)
select id, case when right(id::text, 1) <> '5' then now() - interval '60 days' end, false, false
from auth.users where id::text like '18598000-a213-4c48-8001-%'
on conflict (user_id) do update set leaderboard_joined_at = excluded.leaderboard_joined_at,
  public_show_level = false, public_show_rank = false;

insert into public.xp_transactions(user_id, reward_rule_key, source_type, source_resource_id, amount, idempotency_key, created_at)
select ('18598000-a213-4c48-8001-' || lpad(entry.user_number::text, 12, '0'))::uuid,
  entry.rule, entry.event, entry.resource, entry.amount, entry.key,
  (date_trunc('week', statement_timestamp() at time zone 'UTC') at time zone 'UTC') + entry.shift
from (values
  (1, 'topic.first_completion', 'article.completed', 'cs.algorithms.demo', 601, 'first', interval '0'),
  (1, 'topic.first_completion', 'article.completed', 'cs.algorithms.demo', -1, 'correction', interval '0'),
  (2, 'topic.first_completion', 'article.completed', 'cs.algorithms.demo', 510, 'first', interval '0'),
  (3, 'topic.first_completion', 'article.completed', 'aptitude.demo', 510, 'first', interval '0'),
  (4, 'roadmap.completed', 'roadmap.completed', 'roadmap', 380, 'first', interval '0'),
  (4, 'study_session.completed', 'study_session.completed', 'apt-practice:fixture', 500, 'unverified', interval '0'),
  (5, 'topic.first_completion', 'article.completed', 'cs.algorithms.demo', 900, 'hidden', interval '0'),
  (4, 'topic.first_completion', 'article.completed', 'docs.demo', 80, 'previous', interval '-1 second'),
  (1, 'topic.first_completion', 'article.completed', 'docs.demo', 90, 'previous', interval '-1 second')
) as entry(user_number, rule, event, resource, amount, key, shift);

do $$
declare
  v_board jsonb;
  v_algorithms jsonb;
  v_filtered jsonb;
  v_archive jsonb;
  v_viewer uuid := '18598000-a213-4c48-8001-000000000004';
  v_start date := date_trunc('week', statement_timestamp() at time zone 'UTC')::date - 7;
begin
  v_board := public.service_leaderboard_read('weekly', 'overall', '', 1, v_viewer);
  assert v_board->'total' = '4'::jsonb;
  assert (select jsonb_agg(entry->'rank') from jsonb_array_elements(v_board->'rows') as a(entry)) = '[1,2,2,4]'::jsonb;
  assert v_board #>> '{rows,0,xp}' = '600';
  assert v_board #>> '{me,xp}' = '380';
  assert v_board #>> '{nextXp}' = '131';
  assert v_board #>> '{previousRank}' = '2';
  assert v_board #>> '{me,change}' = '-2';
  assert v_board #> '{me,level}' = 'null'::jsonb;
  assert v_board #> '{me,rankKey}' = 'null'::jsonb;
  assert v_board #> '{me,username}' = 'null'::jsonb;
  assert v_board::text not like '%18598000-a213-4c48-8001-%';
  assert jsonb_array_length(v_board->'nearby') = 3;
  v_algorithms := public.service_leaderboard_read('weekly', 'algorithms', '', 1);
  assert v_algorithms->'total' = '2'::jsonb;
  v_filtered := public.service_leaderboard_read('weekly', 'overall', 'fixture 4', 1);
  assert v_filtered #>> '{rows,0,rank}' = '4';
  assert v_filtered->>'version' = v_board->>'version';
  v_archive := public.service_leaderboard_read('weekly', 'overall', '', 1, null, v_start);
  assert v_archive #>> '{rows,0,xp}' = '90';
  assert public.service_leaderboard_history(v_viewer, 'weekly') #>> '{0,rank}' = '2';
  update public.user_progression set leaderboard_joined_at = null
  where user_id = '18598000-a213-4c48-8001-000000000001';
  -- Capture this category for the first time after the original leader has left.
  v_archive := public.service_leaderboard_read('weekly', 'documentation', '', 1, null, v_start);
  assert v_archive #>> '{rows,0,rank}' = '2';
  assert v_archive #>> '{total}' = '1';
  update public.user_progression set leaderboard_joined_at = null where user_id = v_viewer;
  assert (public.service_leaderboard_read('weekly', 'overall', '', 1, null, v_start)->>'total')::integer = 0;
  update public.user_progression set leaderboard_joined_at = now()
  where user_id = '18598000-a213-4c48-8001-000000000001';
  assert (public.service_leaderboard_read('weekly', 'overall', '', 1)->>'total')::integer = 3;
  assert (public.service_leaderboard_read('weekly', 'overall', '', 1, null, v_start)->>'total')::integer = 0;
end $$;

do $$
begin
  assert not has_function_privilege('anon', 'public.service_leaderboard_read(text,text,text,integer,uuid,date,text)', 'execute');
  assert not has_function_privilege('authenticated', 'public.service_leaderboard_history(uuid,text)', 'execute');
  assert not has_table_privilege('authenticated', 'private.leaderboard_entries', 'select');
  assert not has_column_privilege('authenticated', 'public.user_progression', 'leaderboard_joined_at', 'update');
end $$;

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"18598000-a213-4c48-8001-000000000005","role":"authenticated","aal":"aal1"}', true);
do $$
begin
  perform public.leaderboard_set_participation(true);
  raise exception 'Expected AAL1 participation to fail';
exception when insufficient_privilege then null;
end $$;
select set_config('request.jwt.claims',
  '{"sub":"18598000-a213-4c48-8001-000000000005","role":"authenticated","aal":"aal2"}', true);
select public.leaderboard_set_participation(true);
reset role;

do $$
begin
  assert (public.service_leaderboard_read('weekly', 'overall', '', 1) #>> '{rows,0,xp}') = '900';
end $$;

insert into auth.users(id, email)
select ('18598000-a213-4c48-8001-' || lpad(i::text, 12, '0'))::uuid,
  'leaderboard-test-' || i || '@example.com'
from generate_series(6, 26) i;

insert into public.profiles(id, display_name)
select id, 'Pagination fixture' from auth.users
where id between '18598000-a213-4c48-8001-000000000006' and '18598000-a213-4c48-8001-000000000026'
on conflict (id) do update set display_name = excluded.display_name;

insert into public.user_progression(user_id, leaderboard_joined_at)
select id, now() from auth.users
where id between '18598000-a213-4c48-8001-000000000006' and '18598000-a213-4c48-8001-000000000026';

insert into public.xp_transactions(user_id, reward_rule_key, source_type, amount, idempotency_key, created_at)
select id, 'topic.first_completion', 'article.completed', 10, 'pagination', now() - interval '1 microsecond'
from auth.users where id between '18598000-a213-4c48-8001-000000000006' and '18598000-a213-4c48-8001-000000000026';

do $$
declare
  v_first jsonb;
  v_second jsonb;
  v_changed jsonb;
begin
  v_first := public.service_leaderboard_read('weekly', 'overall', '', 1);
  v_second := public.service_leaderboard_read('weekly', 'overall', '', 2, null, null, v_first->>'version');
  assert v_second #>> '{page}' = '2';
  assert v_second #>> '{rows,0,rank}' = '5';
  assert jsonb_array_length(v_first->'rows') = 20;
  assert jsonb_array_length(v_second->'rows') = 5;
  assert not exists (
    select 1 from jsonb_array_elements(v_first->'rows') a, jsonb_array_elements(v_second->'rows') b
    where a->>'id' = b->>'id'
  );
  update public.user_progression set leaderboard_joined_at = null
  where user_id = '18598000-a213-4c48-8001-000000000006';
  v_changed := public.service_leaderboard_read('weekly', 'overall', '', 2, null, null, v_first->>'version');
  assert v_changed #>> '{page}' = '1';
  assert v_changed->>'version' <> v_first->>'version';
end $$;

rollback;
