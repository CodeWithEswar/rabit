-- Phase 10: Onboarding workflow, learning preferences, interests, and goals.

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  locale text not null default 'en',
  timezone text null,
  daily_study_minutes smallint null,
  preferences_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_preferences_locale_length check (
    char_length(locale) between 2 and 16
  ),
  constraint user_preferences_timezone_length check (
    timezone is null or char_length(timezone) <= 64
  ),
  constraint user_preferences_study_minutes_check check (
    daily_study_minutes is null or daily_study_minutes in (0, 15, 30, 60)
  ),
  constraint user_preferences_version_check check (preferences_version >= 1)
);

create or replace trigger user_preferences_set_updated_at
  before update on public.user_preferences
  for each row
  execute function private.set_updated_at();

create table if not exists public.user_onboarding (
  user_id uuid primary key references auth.users(id) on delete cascade,
  workflow_version integer not null default 1,
  current_step text not null default 'profile',
  completed_steps text[] not null default '{}',
  skipped_steps text[] not null default '{}',
  completed_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_onboarding_version_check check (workflow_version >= 1),
  constraint user_onboarding_step_check check (
    current_step in ('profile', 'experience', 'interests', 'goals', 'appearance')
  ),
  constraint user_onboarding_completed_steps_check check (
    completed_steps <@ array['profile', 'experience', 'interests', 'goals', 'appearance']::text[]
  ),
  constraint user_onboarding_skipped_steps_check check (
    skipped_steps <@ array['experience', 'interests', 'goals', 'appearance']::text[]
  )
);

create or replace trigger user_onboarding_set_updated_at
  before update on public.user_onboarding
  for each row
  execute function private.set_updated_at();

create table if not exists public.user_interests (
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_key text not null,
  created_at timestamptz not null default now(),
  constraint user_interests_pkey primary key (user_id, subject_key),
  constraint user_interests_subject_check check (
    subject_key in (
      'getting-started',
      'authoring',
      'data-structures',
      'algorithms',
      'programming',
      'databases',
      'operating-systems',
      'computer-networks',
      'system-design',
      'artificial-intelligence',
      'software-engineering',
      'cybersecurity'
    )
  )
);

create table if not exists public.user_learning_goals (
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_key text not null,
  created_at timestamptz not null default now(),
  constraint user_learning_goals_pkey primary key (user_id, goal_key),
  constraint user_learning_goals_goal_check check (
    goal_key in (
      'cs-fundamentals',
      'interview-prep',
      'problem-solving',
      'system-design',
      'practical-projects',
      'exam-prep',
      'exploring-tech'
    )
  )
);

create or replace function public.complete_onboarding(
  p_display_name text,
  p_username text,
  p_bio text default null,
  p_experience text default null,
  p_interests text[] default '{}',
  p_goals text[] default '{}',
  p_daily_study_minutes smallint default null,
  p_completed_steps text[] default array['profile']::text[],
  p_skipped_steps text[] default '{}'::text[]
)
returns timestamptz
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_completed_at timestamptz;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  update public.profiles
  set
    display_name = btrim(p_display_name),
    username = lower(btrim(p_username)),
    bio = nullif(btrim(coalesce(p_bio, '')), ''),
    experience = p_experience
  where id = v_uid;

  if not found then
    insert into public.profiles (id, display_name, username, bio, experience)
    values (
      v_uid,
      btrim(p_display_name),
      lower(btrim(p_username)),
      nullif(btrim(coalesce(p_bio, '')), ''),
      p_experience
    );
  end if;

  insert into public.user_preferences (user_id, daily_study_minutes)
  values (v_uid, p_daily_study_minutes)
  on conflict (user_id) do update
  set daily_study_minutes = excluded.daily_study_minutes;

  if coalesce(array_length(p_interests, 1), 0) > 0 then
    insert into public.user_interests (user_id, subject_key)
    select v_uid, distinct_key
    from unnest(p_interests) as distinct_key
    group by distinct_key
    on conflict (user_id, subject_key) do nothing;
  end if;

  if coalesce(array_length(p_goals, 1), 0) > 0 then
    insert into public.user_learning_goals (user_id, goal_key)
    select v_uid, distinct_key
    from unnest(p_goals) as distinct_key
    group by distinct_key
    on conflict (user_id, goal_key) do nothing;
  end if;

  insert into public.user_onboarding (
    user_id,
    current_step,
    completed_steps,
    skipped_steps,
    completed_at
  )
  values (
    v_uid,
    'appearance',
    array(
      select distinct step_id
      from unnest(coalesce(p_completed_steps, '{}'::text[]) || array['profile']::text[]) as step_id
    ),
    coalesce(p_skipped_steps, '{}'::text[]),
    now()
  )
  on conflict (user_id) do update
  set
    current_step = 'appearance',
    completed_steps = excluded.completed_steps,
    skipped_steps = excluded.skipped_steps,
    completed_at = coalesce(public.user_onboarding.completed_at, now())
  returning completed_at into v_completed_at;

  return v_completed_at;
end;
$$;

revoke all on function public.complete_onboarding(
  text, text, text, text, text[], text[], smallint, text[], text[]
) from public, anon;
grant execute on function public.complete_onboarding(
  text, text, text, text, text[], text[], smallint, text[], text[]
) to authenticated;
