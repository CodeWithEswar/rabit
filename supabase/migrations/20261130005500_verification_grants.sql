-- Phase 10 Universal Verification: session-bound verification grants & session metadata helpers.

create table if not exists private.identity_verification_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null,
  purpose text not null,
  operation_digest text null,
  assurance_level text not null,
  verified_at timestamptz not null default now(),
  expires_at timestamptz not null,
  consumed_at timestamptz null,
  revoked_at timestamptz null,
  constraint identity_verification_grants_purpose_chk check (
    purpose in (
      'new_session',
      'security_update',
      'disable_mfa',
      'remove_factor',
      'regenerate_recovery_codes',
      'revoke_sessions',
      'export_account_data',
      'delete_account',
      'authorize_mcp',
      'grant_permissions'
    )
  ),
  constraint identity_verification_grants_digest_chk check (
    operation_digest is null or char_length(operation_digest) between 1 and 128
  ),
  constraint identity_verification_grants_aal_chk check (
    assurance_level in ('aal1', 'aal2')
  ),
  constraint identity_verification_grants_expiry_chk check (
    expires_at > verified_at
  )
);

create index if not exists identity_verification_grants_lookup_idx
  on private.identity_verification_grants (user_id, session_id, purpose, expires_at desc)
  where consumed_at is null and revoked_at is null;

create index if not exists identity_verification_grants_expires_idx
  on private.identity_verification_grants (expires_at);

alter table private.identity_verification_grants enable row level security;
alter table private.identity_verification_grants force row level security;

revoke all on table private.identity_verification_grants from public, anon, authenticated;

create or replace function public.service_issue_verification_grant(
  p_user_id uuid,
  p_session_id uuid,
  p_purpose text,
  p_operation_digest text default null,
  p_assurance_level text default 'aal2',
  p_ttl_seconds integer default 900
)
returns table (
  grant_id uuid,
  verified_at timestamptz,
  expires_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_ttl integer := greatest(30, least(3600, coalesce(p_ttl_seconds, 900)));
begin
  delete from private.identity_verification_grants
  where user_id = p_user_id
    and expires_at < v_now - interval '1 day';

  return query
  insert into private.identity_verification_grants (
    user_id,
    session_id,
    purpose,
    operation_digest,
    assurance_level,
    verified_at,
    expires_at
  )
  values (
    p_user_id,
    p_session_id,
    p_purpose,
    nullif(p_operation_digest, ''),
    p_assurance_level,
    v_now,
    v_now + make_interval(secs => v_ttl)
  )
  returning
    private.identity_verification_grants.id,
    private.identity_verification_grants.verified_at,
    private.identity_verification_grants.expires_at;
end;
$$;

create or replace function public.service_check_or_consume_verification_grant(
  p_user_id uuid,
  p_session_id uuid,
  p_purpose text,
  p_operation_digest text default null,
  p_require_aal2 boolean default true,
  p_single_use boolean default true
)
returns table (
  grant_id uuid,
  verified_at timestamptz,
  expires_at timestamptz,
  consumed_at timestamptz,
  assurance_level text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := now();
begin
  if p_single_use then
    return query
    update private.identity_verification_grants g
    set consumed_at = v_now
    where g.id = (
      select candidate.id
      from private.identity_verification_grants candidate
      where candidate.user_id = p_user_id
        and candidate.session_id = p_session_id
        and candidate.purpose = p_purpose
        and (
          nullif(p_operation_digest, '') is null
          or candidate.operation_digest = nullif(p_operation_digest, '')
        )
        and (not p_require_aal2 or candidate.assurance_level = 'aal2')
        and candidate.consumed_at is null
        and candidate.revoked_at is null
        and candidate.expires_at > v_now
      order by candidate.verified_at desc
      limit 1
      for update skip locked
    )
    returning
      g.id,
      g.verified_at,
      g.expires_at,
      g.consumed_at,
      g.assurance_level;
    return;
  end if;

  return query
  select
    g.id,
    g.verified_at,
    g.expires_at,
    g.consumed_at,
    g.assurance_level
  from private.identity_verification_grants g
  where g.user_id = p_user_id
    and g.session_id = p_session_id
    and g.purpose in (
      p_purpose,
      'new_session',
      'security_update',
      'revoke_sessions',
      'export_account_data',
      'grant_permissions'
    )
    and (not p_require_aal2 or g.assurance_level = 'aal2')
    and g.consumed_at is null
    and g.revoked_at is null
    and g.expires_at > v_now
  order by g.verified_at desc
  limit 1;
end;
$$;

create or replace function public.service_revoke_session_grants(
  p_user_id uuid,
  p_session_id uuid,
  p_scope text default 'local'
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  update private.identity_verification_grants
  set revoked_at = now()
  where user_id = p_user_id
    and revoked_at is null
    and (
      p_scope = 'global'
      or (p_scope = 'local' and session_id = p_session_id)
      or (p_scope = 'others' and session_id <> p_session_id)
    );
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

create or replace function public.service_get_session_metadata(
  p_user_id uuid,
  p_session_id uuid
)
returns table (
  session_id uuid,
  created_at timestamptz,
  updated_at timestamptz,
  refreshed_at timestamp,
  not_after timestamptz,
  user_agent text,
  aal text
)
language sql
security definer
set search_path = ''
as $$
  select
    s.id,
    s.created_at,
    s.updated_at,
    s.refreshed_at,
    s.not_after,
    s.user_agent,
    s.aal::text
  from auth.sessions s
  where s.id = p_session_id
    and s.user_id = p_user_id
  limit 1;
$$;

create or replace function public.service_get_last_verification(
  p_user_id uuid,
  p_session_id uuid
)
returns table (
  verified_at timestamptz,
  expires_at timestamptz,
  purpose text
)
language sql
security definer
set search_path = ''
as $$
  select
    g.verified_at,
    g.expires_at,
    g.purpose
  from private.identity_verification_grants g
  where g.user_id = p_user_id
    and g.session_id = p_session_id
    and g.revoked_at is null
  order by g.verified_at desc
  limit 1;
$$;

revoke all on function public.service_issue_verification_grant(uuid, uuid, text, text, text, integer) from public, anon, authenticated;
grant execute on function public.service_issue_verification_grant(uuid, uuid, text, text, text, integer) to service_role;

revoke all on function public.service_check_or_consume_verification_grant(uuid, uuid, text, text, boolean, boolean) from public, anon, authenticated;
grant execute on function public.service_check_or_consume_verification_grant(uuid, uuid, text, text, boolean, boolean) to service_role;

revoke all on function public.service_revoke_session_grants(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.service_revoke_session_grants(uuid, uuid, text) to service_role;

revoke all on function public.service_get_session_metadata(uuid, uuid) from public, anon, authenticated;
grant execute on function public.service_get_session_metadata(uuid, uuid) to service_role;

revoke all on function public.service_get_last_verification(uuid, uuid) from public, anon, authenticated;
grant execute on function public.service_get_last_verification(uuid, uuid) to service_role;
