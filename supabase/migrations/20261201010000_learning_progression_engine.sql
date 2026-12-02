-- Phase 19: Rabit Roadmaps, XP & Gamification Engine
-- Strict owner isolation, mandatory MFA (AAL2) for browser access,
-- server-only authoritative XP/achievement/streak/milestone mutations,
-- idempotency constraints, and zero client XP tampering vectors.

-- 1. Authoritative User Progression Projection
create table if not exists public.user_progression (
  user_id uuid primary key references auth.users(id) on delete cascade,
  total_xp integer not null default 0,
  current_level integer not null default 1,
  current_rank_key text not null default 'curious_learner',
  progression_version integer not null default 1,
  revision integer not null default 1,
  motion_preference text not null default 'full',
  public_profile_enabled boolean not null default false,
  public_show_level boolean not null default true,
  public_show_rank boolean not null default true,
  public_show_streaks boolean not null default false,
  public_show_roadmaps boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_progression_xp_check check (total_xp >= 0 and total_xp <= 100000000),
  constraint user_progression_level_check check (current_level >= 1 and current_level <= 500),
  constraint user_progression_motion_check check (motion_preference in ('full', 'reduced', 'minimal'))
);

create or replace trigger user_progression_set_updated_at
  before update on public.user_progression
  for each row execute function private.set_updated_at();

-- 2. Append-only Authoritative XP Ledger
create table if not exists public.xp_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_event_id uuid null,
  reward_rule_key text not null,
  reward_rule_version integer not null default 1,
  source_type text not null,
  source_resource_id text null,
  amount integer not null,
  idempotency_key text not null,
  reason text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint xp_transactions_amount_check check (amount <> 0 and amount >= -10000 and amount <= 10000),
  constraint xp_transactions_user_idem_uniq unique (user_id, idempotency_key)
);

create index if not exists xp_transactions_user_created_idx
  on public.xp_transactions (user_id, created_at desc);

create index if not exists xp_transactions_user_rule_idx
  on public.xp_transactions (user_id, reward_rule_key, created_at desc);

-- 3. Achievements (user unlocks + incremental progress)
create table if not exists public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_key text not null,
  achievement_version integer not null default 1,
  rarity text not null default 'common',
  is_showcased boolean not null default false,
  showcase_order integer null,
  unlocked_at timestamptz not null default now(),
  constraint user_achievements_uniq unique (user_id, achievement_key),
  constraint user_achievements_rarity_check check (rarity in ('common', 'uncommon', 'rare', 'epic', 'legendary'))
);

create index if not exists user_achievements_user_unlocked_idx
  on public.user_achievements (user_id, unlocked_at desc);

create table if not exists public.achievement_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_key text not null,
  current_value integer not null default 0,
  target_value integer not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, achievement_key),
  constraint achievement_progress_nonneg check (current_value >= 0 and target_value >= 1)
);

create or replace trigger achievement_progress_set_updated_at
  before update on public.achievement_progress
  for each row execute function private.set_updated_at();

-- 4. Roadmap Enrollments & Milestones (canonical roadmaps defined in @rabit/progression)
create table if not exists public.user_roadmap_enrollments (
  user_id uuid not null references auth.users(id) on delete cascade,
  roadmap_id text not null,
  roadmap_version integer not null default 1,
  status text not null default 'active',
  target_date date null,
  enrolled_at timestamptz not null default now(),
  paused_at timestamptz null,
  completed_at timestamptz null,
  updated_at timestamptz not null default now(),
  primary key (user_id, roadmap_id),
  constraint user_roadmap_enroll_status_check check (status in ('active', 'paused', 'completed', 'archived'))
);

create index if not exists user_roadmap_enrollments_user_status_idx
  on public.user_roadmap_enrollments (user_id, status, updated_at desc);

create or replace trigger user_roadmap_enrollments_set_updated_at
  before update on public.user_roadmap_enrollments
  for each row execute function private.set_updated_at();

create table if not exists public.user_milestone_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  roadmap_id text not null,
  milestone_key text not null,
  completed_at timestamptz not null default now(),
  constraint user_milestone_uniq unique (user_id, roadmap_id, milestone_key)
);

-- 5. Daily & Weekly Objectives
create table if not exists public.user_objectives (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  objective_key text not null,
  period text not null,
  period_key text not null,
  title text not null,
  description text not null default '',
  target_count integer not null default 1,
  current_count integer not null default 0,
  xp_reward integer not null default 40,
  status text not null default 'available',
  href text not null default '/learning',
  expires_at timestamptz not null,
  completed_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_objectives_period_check check (period in ('daily', 'weekly')),
  constraint user_objectives_status_check check (status in ('available', 'in_progress', 'completed', 'expired', 'dismissed')),
  constraint user_objectives_counts_check check (target_count >= 1 and current_count >= 0),
  constraint user_objectives_uniq unique (user_id, objective_key, period_key)
);

create index if not exists user_objectives_user_period_idx
  on public.user_objectives (user_id, period, period_key, status);

create or replace trigger user_objectives_set_updated_at
  before update on public.user_objectives
  for each row execute function private.set_updated_at();

-- 6. Qualifying Learning Days & Streak Projection
create table if not exists public.learning_activity_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  activity_date date not null,
  timezone text not null default 'UTC',
  qualifying_event_type text not null,
  source_resource_id text null,
  recorded_at timestamptz not null default now(),
  primary key (user_id, activity_date)
);

create index if not exists learning_activity_days_user_desc_idx
  on public.learning_activity_days (user_id, activity_date desc);

create table if not exists public.user_streaks (
  user_id uuid primary key references auth.users(id) on delete cascade,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  last_qualifying_date date null,
  total_active_days integer not null default 0,
  rest_days integer[] not null default '{}',
  updated_at timestamptz not null default now(),
  constraint user_streaks_nonneg check (current_streak >= 0 and longest_streak >= 0 and total_active_days >= 0),
  constraint user_streaks_rest_days_len check (cardinality(rest_days) <= 2)
);

create or replace trigger user_streaks_set_updated_at
  before update on public.user_streaks
  for each row execute function private.set_updated_at();

-- 7. Spaced Revision Scheduling & Occurrence Deduplicated Reviews
create table if not exists public.revision_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  article_key text not null,
  subject_key text null,
  interval_days integer not null default 1,
  ease_step integer not null default 0,
  repetitions integer not null default 0,
  last_rating text null,
  due_at timestamptz not null default now(),
  last_reviewed_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint revision_items_uniq unique (user_id, article_key),
  constraint revision_items_interval_check check (interval_days >= 1 and interval_days <= 365),
  constraint revision_items_rating_check check (last_rating is null or last_rating in ('again', 'hard', 'good', 'easy'))
);

create index if not exists revision_items_user_due_idx
  on public.revision_items (user_id, due_at asc);

create or replace trigger revision_items_set_updated_at
  before update on public.revision_items
  for each row execute function private.set_updated_at();

create table if not exists public.revision_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  revision_item_id uuid not null references public.revision_items(id) on delete cascade,
  occurrence_key text not null,
  rating text not null,
  notes text not null default '',
  previous_interval_days integer not null,
  next_interval_days integer not null,
  reviewed_at timestamptz not null default now(),
  constraint revision_reviews_rating_check check (rating in ('again', 'hard', 'good', 'easy')),
  constraint revision_reviews_occurrence_uniq unique (user_id, revision_item_id, occurrence_key)
);

create index if not exists revision_reviews_user_reviewed_idx
  on public.revision_reviews (user_id, reviewed_at desc);

-- 8. Persisted Reward Notifications (decouples earned vs viewed/animated delivery)
create table if not exists public.reward_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  transaction_id uuid not null references public.xp_transactions(id) on delete cascade,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  delivered_at timestamptz not null default now(),
  viewed_at timestamptz null,
  presented_at timestamptz null,
  constraint reward_notifications_tx_uniq unique (user_id, transaction_id)
);

create index if not exists reward_notifications_user_unseen_idx
  on public.reward_notifications (user_id, delivered_at desc)
  where presented_at is null;

-- RLS & Mandatory MFA Policies (owner-only; XP/achievement/streak tables strictly read-only from browser)
do $$
declare
  tbl text;
  read_only_tbls text[] := array[
    'user_progression',
    'xp_transactions',
    'user_achievements',
    'achievement_progress',
    'user_milestone_completions',
    'user_objectives',
    'learning_activity_days',
    'user_streaks',
    'revision_reviews',
    'reward_notifications'
  ];
begin
  foreach tbl in array read_only_tbls loop
    execute format('alter table public.%I enable row level security;', tbl);
    execute format('alter table public.%I force row level security;', tbl);
    execute format('revoke all on public.%I from anon, authenticated;', tbl);
    execute format('grant select on public.%I to authenticated;', tbl);
    execute format('drop policy if exists %I on public.%I;', tbl || '_owner_select_aal2', tbl);
    execute format(
      'create policy %I on public.%I for select to authenticated using ((select auth.uid()) = user_id and (select private.mfa_assurance_satisfied()));',
      tbl || '_owner_select_aal2', tbl
    );
  end loop;
end $$;

-- Tables with safe owner CRUD (enrollment & scheduling items)
alter table public.user_roadmap_enrollments enable row level security;
alter table public.user_roadmap_enrollments force row level security;
revoke all on public.user_roadmap_enrollments from anon, authenticated;
grant select, insert, update, delete on public.user_roadmap_enrollments to authenticated;
drop policy if exists user_roadmap_enrollments_owner_aal2 on public.user_roadmap_enrollments;
create policy user_roadmap_enrollments_owner_aal2
  on public.user_roadmap_enrollments
  for all
  to authenticated
  using ((select auth.uid()) = user_id and (select private.mfa_assurance_satisfied()))
  with check ((select auth.uid()) = user_id and (select private.mfa_assurance_satisfied()));

alter table public.revision_items enable row level security;
alter table public.revision_items force row level security;
revoke all on public.revision_items from anon, authenticated;
grant select, insert, delete on public.revision_items to authenticated;
drop policy if exists revision_items_owner_aal2 on public.revision_items;
create policy revision_items_owner_aal2
  on public.revision_items
  for all
  to authenticated
  using ((select auth.uid()) = user_id and (select private.mfa_assurance_satisfied()))
  with check ((select auth.uid()) = user_id and (select private.mfa_assurance_satisfied()));

-- Authoritative Private Level & Rank Helpers inside private schema
create or replace function private.progression_xp_required(p_level integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select 100 + 25 * greatest(0, least(p_level - 1, 499)) + 5 * power(greatest(0, least(p_level - 1, 499)), 2)::integer;
$$;

create or replace function private.progression_compute_level(p_total_xp integer)
returns integer
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_xp integer := greatest(0, coalesce(p_total_xp, 0));
  v_lvl integer := 1;
  v_acc integer := 0;
  v_cost integer;
begin
  while v_lvl < 500 loop
    v_cost := private.progression_xp_required(v_lvl);
    if v_acc + v_cost > v_xp then
      exit;
    end if;
    v_acc := v_acc + v_cost;
    v_lvl := v_lvl + 1;
  end loop;
  return v_lvl;
end;
$$;

create or replace function private.progression_rank_for_level(p_level integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_level >= 100 then 'rabit_elite'
    when p_level >= 80 then 'code_virtuoso'
    when p_level >= 65 then 'technical_strategist'
    when p_level >= 50 then 'knowledge_architect'
    when p_level >= 40 then 'systems_engineer'
    when p_level >= 30 then 'problem_solver'
    when p_level >= 20 then 'algorithmist'
    when p_level >= 10 then 'logic_builder'
    when p_level >= 5 then 'code_explorer'
    else 'curious_learner'
  end;
$$;

-- Transactional Service-Role XP Reward Processor (zero browser callability)
create or replace function public.service_record_xp_reward(
  p_user_id uuid,
  p_rule_key text,
  p_source_type text,
  p_source_resource_id text,
  p_amount integer,
  p_idempotency_key text,
  p_reason text,
  p_metadata jsonb default '{}'::jsonb,
  p_notif_kind text default 'xp_gained',
  p_notif_title text default '',
  p_notif_subtitle text default '',
  p_badge_key text default null,
  p_rarity text default null
)
returns table (
  applied boolean,
  transaction_id uuid,
  previous_total_xp integer,
  new_total_xp integer,
  previous_level integer,
  new_level integer,
  previous_rank_key text,
  new_rank_key text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prev_xp integer;
  v_new_xp integer;
  v_prev_lvl integer;
  v_new_lvl integer;
  v_prev_rank text;
  v_new_rank text;
  v_tx_id uuid;
  v_kind text;
begin
  if p_user_id is null or p_amount = 0 or p_amount < -10000 or p_amount > 10000 then
    raise exception 'Invalid progression reward parameters';
  end if;

  insert into public.user_progression (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  select total_xp, current_level, current_rank_key
    into v_prev_xp, v_prev_lvl, v_prev_rank
    from public.user_progression
   where user_id = p_user_id
   for update;

  insert into public.xp_transactions (
    user_id, reward_rule_key, reward_rule_version, source_type,
    source_resource_id, amount, idempotency_key, reason, metadata
  ) values (
    p_user_id, p_rule_key, 1, p_source_type,
    p_source_resource_id, p_amount, p_idempotency_key, coalesce(p_reason, ''), coalesce(p_metadata, '{}'::jsonb)
  )
  on conflict (user_id, idempotency_key) do nothing
  returning id into v_tx_id;

  if v_tx_id is null then
    return query select false, null::uuid, v_prev_xp, v_prev_xp, v_prev_lvl, v_prev_lvl, v_prev_rank, v_prev_rank;
    return;
  end if;

  v_new_xp := greatest(0, v_prev_xp + p_amount);
  v_new_lvl := private.progression_compute_level(v_new_xp);
  v_new_rank := private.progression_rank_for_level(v_new_lvl);

  update public.user_progression
     set total_xp = v_new_xp,
         current_level = v_new_lvl,
         current_rank_key = v_new_rank,
         revision = revision + 1
   where user_id = p_user_id;

  v_kind := p_notif_kind;
  if v_new_rank <> v_prev_rank then
    v_kind := 'rank_up';
  elsif v_new_lvl > v_prev_lvl and p_notif_kind = 'xp_gained' then
    v_kind := 'level_up';
  end if;

  insert into public.reward_notifications (
    user_id, transaction_id, event_type, payload
  ) values (
    p_user_id,
    v_tx_id,
    v_kind,
    jsonb_build_object(
      'transactionId', v_tx_id,
      'kind', v_kind,
      'xpAwarded', p_amount,
      'previousTotalXp', v_prev_xp,
      'newTotalXp', v_new_xp,
      'previousLevel', v_prev_lvl,
      'newLevel', v_new_lvl,
      'previousRankKey', v_prev_rank,
      'newRankKey', v_new_rank,
      'title', coalesce(nullif(btrim(p_notif_title), ''), p_reason),
      'subtitle', coalesce(p_notif_subtitle, ''),
      'badgeKey', p_badge_key,
      'rarity', p_rarity
    )
  );

  return query select true, v_tx_id, v_prev_xp, v_new_xp, v_prev_lvl, v_new_lvl, v_prev_rank, v_new_rank;
end;
$$;

revoke all on function public.service_record_xp_reward(uuid, text, text, text, integer, text, text, jsonb, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.service_record_xp_reward(uuid, text, text, text, integer, text, text, jsonb, text, text, text, text, text) to service_role;

-- Reconciliation helper comparing ledger sum vs user_progression projection
create or replace function public.service_reconcile_user_progression(p_user_id uuid)
returns table (
  repaired boolean,
  ledger_total_xp integer,
  projected_level integer,
  projected_rank_key text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ledger_xp integer;
  v_cur_xp integer;
  v_lvl integer;
  v_rank text;
  v_repaired boolean := false;
begin
  select coalesce(sum(amount), 0)::integer
    into v_ledger_xp
    from public.xp_transactions
   where user_id = p_user_id;

  v_ledger_xp := greatest(0, v_ledger_xp);
  v_lvl := private.progression_compute_level(v_ledger_xp);
  v_rank := private.progression_rank_for_level(v_lvl);

  insert into public.user_progression (user_id, total_xp, current_level, current_rank_key)
  values (p_user_id, v_ledger_xp, v_lvl, v_rank)
  on conflict (user_id) do nothing;

  select total_xp into v_cur_xp
    from public.user_progression
   where user_id = p_user_id
   for update;

  if v_cur_xp <> v_ledger_xp then
    v_repaired := true;
    update public.user_progression
       set total_xp = v_ledger_xp,
           current_level = v_lvl,
           current_rank_key = v_rank,
           revision = revision + 1
     where user_id = p_user_id;
  end if;

  return query select v_repaired, v_ledger_xp, v_lvl, v_rank;
end;
$$;

revoke all on function public.service_reconcile_user_progression(uuid) from public, anon, authenticated;
grant execute on function public.service_reconcile_user_progression(uuid) to service_role;

-- Safe User Preferences & Notification Read Markers (AAL2 authenticated only)
create or replace function public.progression_update_preferences(
  p_motion_preference text default null,
  p_public_profile_enabled boolean default null,
  p_public_show_level boolean default null,
  p_public_show_rank boolean default null,
  p_public_show_streaks boolean default null,
  p_public_show_roadmaps boolean default null
)
returns public.user_progression
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_row public.user_progression%rowtype;
begin
  if v_uid is null or coalesce((select auth.jwt() ->> 'aal'), '') <> 'aal2' then
    raise exception 'MFA verification required';
  end if;

  insert into public.user_progression (user_id) values (v_uid) on conflict (user_id) do nothing;

  update public.user_progression
     set motion_preference = coalesce(p_motion_preference, motion_preference),
         public_profile_enabled = coalesce(p_public_profile_enabled, public_profile_enabled),
         public_show_level = coalesce(p_public_show_level, public_show_level),
         public_show_rank = coalesce(p_public_show_rank, public_show_rank),
         public_show_streaks = coalesce(p_public_show_streaks, public_show_streaks),
         public_show_roadmaps = coalesce(p_public_show_roadmaps, public_show_roadmaps)
   where user_id = v_uid
   returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.progression_update_preferences(text, boolean, boolean, boolean, boolean, boolean) from public, anon;
grant execute on function public.progression_update_preferences(text, boolean, boolean, boolean, boolean, boolean) to authenticated;

create or replace function public.progression_set_achievement_showcase(p_keys text[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_k text;
  v_idx integer := 0;
begin
  if v_uid is null or coalesce((select auth.jwt() ->> 'aal'), '') <> 'aal2' then
    raise exception 'MFA verification required';
  end if;
  if coalesce(array_length(p_keys, 1), 0) > 6 then
    raise exception 'Maximum 6 showcased achievements allowed';
  end if;

  update public.user_achievements
     set is_showcased = false,
         showcase_order = null
   where user_id = v_uid;

  if p_keys is not null then
    foreach v_k in array p_keys loop
      update public.user_achievements
         set is_showcased = true,
             showcase_order = v_idx
       where user_id = v_uid
         and achievement_key = v_k;
      v_idx := v_idx + 1;
    end loop;
  end if;

  return v_idx;
end;
$$;

revoke all on function public.progression_set_achievement_showcase(text[]) from public, anon;
grant execute on function public.progression_set_achievement_showcase(text[]) to authenticated;

create or replace function public.progression_dismiss_objective(p_objective_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_updated uuid;
begin
  if v_uid is null or coalesce((select auth.jwt() ->> 'aal'), '') <> 'aal2' then
    raise exception 'MFA verification required';
  end if;

  update public.user_objectives
     set status = 'dismissed'
   where id = p_objective_id
     and user_id = v_uid
     and status in ('available', 'in_progress')
  returning id into v_updated;

  return v_updated is not null;
end;
$$;

revoke all on function public.progression_dismiss_objective(uuid) from public, anon;
grant execute on function public.progression_dismiss_objective(uuid) to authenticated;

create or replace function public.progression_mark_rewards_seen(p_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_count integer;
begin
  if v_uid is null or coalesce((select auth.jwt() ->> 'aal'), '') <> 'aal2' then
    raise exception 'MFA verification required';
  end if;

  update public.reward_notifications
     set viewed_at = coalesce(viewed_at, now()),
         presented_at = coalesce(presented_at, now())
   where user_id = v_uid
     and id = any(p_ids);
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.progression_mark_rewards_seen(uuid[]) from public, anon;
grant execute on function public.progression_mark_rewards_seen(uuid[]) to authenticated;

-- Extend security_events_type_check with Phase 19 domain events
alter table private.security_events
  drop constraint if exists security_events_type_check;

alter table private.security_events
  add constraint security_events_type_check check (
    event_type in (
      'account.created', 'session.established', 'auth.signin', 'auth.signout',
      'onboarding.completed', 'mfa.enrolled', 'mfa.verified', 'mfa.challenge_failed',
      'mfa.unenrolled', 'verification.completed', 'verification.grant_consumed',
      'verification.expired', 'session.revoked_others', 'session.revoked_all',
      'recovery.initiated', 'recovery.completed', 'account.deletion_requested',
      'account.deleted', 'avatar.initialized', 'avatar.backfilled',
      'mcp.authorization.requested', 'mcp.authorization.approved',
      'mcp.authorization.denied', 'mcp.authorization.revoked',
      'mcp.authorization.revoked_all', 'mcp.preferences.updated',
      'mcp.scope.denied', 'mcp.operation.approved', 'mcp.operation.executed',
      'mcp.rate_limit.exceeded', 'theme.preview.created',
      'theme.proposal.submitted', 'theme.proposal.approved',
      'theme.proposal.rejected', 'theme.proposal.expired', 'theme.applied',
      'theme.revision.created', 'theme.revision.restored', 'theme.deleted',
      'mcp.appearance_policy.updated',
      'note.created', 'note.updated', 'note.deleted',
      'bookmark.added', 'bookmark.removed', 'highlight.created',
      'article.started', 'article.completed',
      'study_session.started', 'study_session.completed', 'study_task.completed',
      'xp.earned', 'level.advanced', 'rank.advanced', 'achievement.unlocked',
      'roadmap.enrolled', 'roadmap.milestone_completed', 'roadmap.completed',
      'objective.completed', 'streak.milestone_reached', 'revision.reviewed'
    )
  );

-- Enable Realtime updates on core progression projection & reward notifications
do $$
declare
  sync_tbl text;
  sync_tbls text[] := array[
    'user_progression',
    'user_achievements',
    'reward_notifications',
    'user_objectives',
    'user_streaks'
  ];
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach sync_tbl in array sync_tbls loop
      if not exists (
        select 1
          from pg_publication_tables
         where pubname = 'supabase_realtime'
           and schemaname = 'public'
           and tablename = sync_tbl
      ) then
        execute format('alter publication supabase_realtime add table public.%I;', sync_tbl);
      end if;
    end loop;
  end if;
end $$;
