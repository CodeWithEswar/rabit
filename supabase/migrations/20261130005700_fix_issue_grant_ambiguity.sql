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
  delete from private.identity_verification_grants ivg
  where ivg.user_id = p_user_id
    and ivg.expires_at < v_now - interval '1 day';

  return query
  insert into private.identity_verification_grants as ivg (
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
    ivg.id,
    ivg.verified_at,
    ivg.expires_at;
end;
$$;
