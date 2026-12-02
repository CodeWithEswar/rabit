-- Phase 10: Private security audit events and Postgres-backed rate limits.

create table if not exists private.security_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid null references auth.users(id) on delete set null,
  event_type text not null,
  outcome text not null,
  request_id text null,
  metadata jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  constraint security_events_type_check check (
    event_type in (
      'account.created',
      'auth.signin',
      'auth.signout',
      'onboarding.completed',
      'mfa.enrolled',
      'mfa.verified',
      'mfa.unenrolled',
      'session.revoked_others',
      'session.revoked_all',
      'account.deletion_requested',
      'account.deleted'
    )
  ),
  constraint security_events_outcome_check check (
    outcome in ('success', 'failure', 'denied')
  ),
  constraint security_events_request_id_check check (
    request_id is null or char_length(request_id) <= 100
  ),
  constraint security_events_metadata_check check (
    jsonb_typeof(metadata) = 'object'
    and pg_column_size(metadata) <= 4096
  )
);

create index if not exists security_events_user_occurred_idx
  on private.security_events (user_id, occurred_at desc)
  where user_id is not null;

create table if not exists private.rate_limits (
  bucket_key text primary key,
  window_start timestamptz not null default now(),
  hit_count integer not null default 1,
  constraint rate_limits_key_length check (char_length(bucket_key) between 1 and 200),
  constraint rate_limits_count_check check (hit_count >= 1)
);

create or replace function private.check_rate_limit(
  p_bucket_key text,
  p_limit integer,
  p_window_seconds integer
)
returns table (
  allowed boolean,
  remaining integer,
  retry_after_seconds integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_window interval := make_interval(secs => greatest(1, p_window_seconds));
  v_count integer;
  v_start timestamptz;
begin
  insert into private.rate_limits (bucket_key, window_start, hit_count)
  values (p_bucket_key, v_now, 1)
  on conflict (bucket_key) do update
  set
    window_start = case
      when private.rate_limits.window_start + v_window <= v_now then v_now
      else private.rate_limits.window_start
    end,
    hit_count = case
      when private.rate_limits.window_start + v_window <= v_now then 1
      else private.rate_limits.hit_count + 1
    end
  returning private.rate_limits.hit_count, private.rate_limits.window_start
  into v_count, v_start;

  allowed := v_count <= p_limit;
  remaining := greatest(0, p_limit - v_count);
  retry_after_seconds := case
    when allowed then 0
    else greatest(1, ceil(extract(epoch from ((v_start + v_window) - v_now)))::integer)
  end;
  return next;
end;
$$;

create or replace function private.is_username_available(
  p_candidate text,
  p_exclude_user_id uuid default null
)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select not exists (
    select 1
    from public.profiles
    where lower(username) = lower(btrim(p_candidate))
      and (p_exclude_user_id is null or id <> p_exclude_user_id)
  );
$$;

revoke all on table private.security_events from public, anon, authenticated;
revoke all on table private.rate_limits from public, anon, authenticated;
revoke all on function private.check_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke all on function private.is_username_available(text, uuid) from public, anon, authenticated;

grant select, insert on table private.security_events to service_role;
grant select, insert, update on table private.rate_limits to service_role;
grant execute on function private.check_rate_limit(text, integer, integer) to service_role;
grant execute on function private.is_username_available(text, uuid) to service_role;

create or replace function public.service_record_security_event(
  p_user_id uuid,
  p_event_type text,
  p_outcome text,
  p_request_id text default null,
  p_metadata jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into private.security_events (
    user_id,
    event_type,
    outcome,
    request_id,
    metadata
  )
  values (
    p_user_id,
    p_event_type,
    p_outcome,
    p_request_id,
    coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.service_list_security_events(
  p_user_id uuid,
  p_limit integer default 25
)
returns table (
  id uuid,
  event_type text,
  outcome text,
  request_id text,
  metadata jsonb,
  occurred_at timestamptz
)
language sql
security definer
set search_path = ''
as $$
  select
    se.id,
    se.event_type,
    se.outcome,
    se.request_id,
    se.metadata,
    se.occurred_at
  from private.security_events se
  where se.user_id = p_user_id
  order by se.occurred_at desc
  limit greatest(1, least(coalesce(p_limit, 25), 50));
$$;

create or replace function public.service_check_rate_limit(
  p_bucket_key text,
  p_limit integer,
  p_window_seconds integer
)
returns table (
  allowed boolean,
  remaining integer,
  retry_after_seconds integer
)
language sql
security definer
set search_path = ''
as $$
  select *
  from private.check_rate_limit(p_bucket_key, p_limit, p_window_seconds);
$$;

create or replace function public.service_check_username_available(
  p_candidate text,
  p_exclude_user_id uuid default null
)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select private.is_username_available(p_candidate, p_exclude_user_id);
$$;

revoke all on function public.service_record_security_event(uuid, text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.service_list_security_events(uuid, integer) from public, anon, authenticated;
revoke all on function public.service_check_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.service_check_username_available(text, uuid) from public, anon, authenticated;

grant execute on function public.service_record_security_event(uuid, text, text, text, jsonb) to service_role;
grant execute on function public.service_list_security_events(uuid, integer) to service_role;
grant execute on function public.service_check_rate_limit(text, integer, integer) to service_role;
grant execute on function public.service_check_username_available(text, uuid) to service_role;
