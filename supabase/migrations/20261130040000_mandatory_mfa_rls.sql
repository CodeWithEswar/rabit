-- Phase 15.3: Enforce mandatory TOTP MFA and AAL2 assurance across protected tables.

create or replace function private.mfa_assurance_satisfied()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select auth.jwt() ->> 'aal') = 'aal2'
    and exists (
      select 1
      from auth.mfa_factors
      where user_id = (select auth.uid())
        and factor_type = 'totp'
        and status = 'verified'
    );
$$;

revoke all on function private.mfa_assurance_satisfied() from public, anon;
grant execute on function private.mfa_assurance_satisfied() to authenticated;

drop policy if exists user_mcp_preferences_mfa_aal_restrictive on public.user_mcp_preferences;
create policy user_mcp_preferences_mfa_aal_restrictive on public.user_mcp_preferences
  as restrictive for all to authenticated
  using ((select private.mfa_assurance_satisfied()))
  with check ((select private.mfa_assurance_satisfied()));
