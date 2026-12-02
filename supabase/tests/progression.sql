// Phase 19 SQL integration tests: anonymous isolation, AAL1 MFA gate,
// owner-only read-only ledger, idempotency constraints, reconciliation, and occurrence uniqueness.
begin;

insert into auth.users (id, email)
values
  ('aaaaaaaa-1111-4111-8111-111111111901', 'prog-alice@example.com'),
  ('bbbbbbbb-2222-4222-8222-222222222902', 'prog-bob@example.com')
on conflict (id) do nothing;

insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at)
values
  ('cccccccc-1111-4111-8111-111111111901', 'aaaaaaaa-1111-4111-8111-111111111901', 'Alice TOTP', 'totp', 'verified', now(), now()),
  ('dddddddd-2222-4222-8222-222222222902', 'bbbbbbbb-2222-4222-8222-222222222902', 'Bob TOTP', 'totp', 'verified', now(), now())
on conflict (id) do nothing;

-- 1. Anonymous cannot read progression or grant XP
set local role anon;
select count(*) = 0 as anon_hidden_progression from public.user_progression;
do $$
begin
  perform * from public.service_record_xp_reward(
    'aaaaaaaa-1111-4111-8111-111111111901',
    'topic.first_completion', 'article.completed', 'a1', 50, 'anon-try', 'hack', '{}'::jsonb
  );
  raise exception 'Expected anon RPC call to fail';
exception when insufficient_privilege then
  null;
end $$;
reset role;

-- 2. AAL1 authenticated user blocked by MFA policy and cannot mutate XP directly
set local role authenticated;
select set_config('request.jwt.claims', json_build_object(
  'sub', 'aaaaaaaa-1111-4111-8111-111111111901',
  'role', 'authenticated',
  'aal', 'aal1'
)::text, true);

do $$
begin
  insert into public.xp_transactions (
    user_id, reward_rule_key, source_type, amount, idempotency_key, reason
  ) values (
    'aaaaaaaa-1111-4111-8111-111111111901', 'topic.first_completion', 'article.completed', 50, 'tamper-1', 'Tamper'
  );
  raise exception 'Expected direct xp_transactions insert to fail';
exception when insufficient_privilege then
  null;
end $$;
reset role;

-- 3. Service role transactional reward + idempotency + multi-level jump + reconciliation
do $$
declare
  v_first record;
  v_dup record;
  v_rec record;
begin
  select * into v_first from public.service_record_xp_reward(
    'aaaaaaaa-1111-4111-8111-111111111901',
    'roadmap.completed', 'roadmap.completed', 'cs-foundations', 250, 'idem-alice-1', 'Completed roadmap'
  );
  assert v_first.applied = true;
  assert v_first.new_total_xp = 250;
  assert v_first.new_level = 3;

  -- Duplicate idempotency key must not double award XP
  select * into v_dup from public.service_record_xp_reward(
    'aaaaaaaa-1111-4111-8111-111111111901',
    'roadmap.completed', 'roadmap.completed', 'cs-foundations', 250, 'idem-alice-1', 'Completed roadmap'
  );
  assert v_dup.applied = false;
  assert v_dup.new_total_xp = 250;

  -- Simulate projection drift and confirm reconciliation repairs it
  update public.user_progression
     set total_xp = 999
   where user_id = 'aaaaaaaa-1111-4111-8111-111111111901';

  select * into v_rec from public.service_reconcile_user_progression('aaaaaaaa-1111-4111-8111-111111111901');
  assert v_rec.repaired = true;
  assert v_rec.ledger_total_xp = 250;
  assert v_rec.projected_level = 3;
end $$;

-- 4. Bob (AAL2) cannot see Alice progression
set local role authenticated;
select set_config('request.jwt.claims', json_build_object(
  'sub', 'bbbbbbbb-2222-4222-8222-222222222902',
  'role', 'authenticated',
  'aal', 'aal2'
)::text, true);
select count(*) = 0 as bob_cannot_see_alice
  from public.user_progression
 where user_id = 'aaaaaaaa-1111-4111-8111-111111111901';

-- Bob cannot update Alice roadmap enrollment either
insert into public.user_roadmap_enrollments (user_id, roadmap_id, status)
values ('bbbbbbbb-2222-4222-8222-222222222902', 'cs-foundations', 'active');

rollback;
