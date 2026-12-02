-- Phase 10: Row-level security and MFA-aware (AAL2) enforcement.

create or replace function private.mfa_assurance_satisfied()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select auth.jwt() ->> 'aal') = 'aal2'
    or not exists (
      select 1
      from auth.mfa_factors
      where user_id = (select auth.uid())
        and status = 'verified'
    );
$$;

revoke all on function private.mfa_assurance_satisfied() from public, anon;
grant execute on function private.mfa_assurance_satisfied() to authenticated;

-- Enable & force RLS on all identity tables.
alter table public.profiles enable row level security;
alter table public.profiles force row level security;

alter table public.user_preferences enable row level security;
alter table public.user_preferences force row level security;

alter table public.user_onboarding enable row level security;
alter table public.user_onboarding force row level security;

alter table public.user_interests enable row level security;
alter table public.user_interests force row level security;

alter table public.user_learning_goals enable row level security;
alter table public.user_learning_goals force row level security;

alter table public.user_themes enable row level security;
alter table public.user_themes force row level security;

alter table public.user_appearance_preferences enable row level security;
alter table public.user_appearance_preferences force row level security;

alter table public.user_theme_favorites enable row level security;
alter table public.user_theme_favorites force row level security;

alter table private.security_events enable row level security;
alter table private.security_events force row level security;

alter table private.rate_limits enable row level security;
alter table private.rate_limits force row level security;

-- Restrictive MFA assurance policy on every user-owned table.
create policy profiles_mfa_aal_restrictive on public.profiles
  as restrictive for all to authenticated
  using ((select private.mfa_assurance_satisfied()))
  with check ((select private.mfa_assurance_satisfied()));

create policy user_preferences_mfa_aal_restrictive on public.user_preferences
  as restrictive for all to authenticated
  using ((select private.mfa_assurance_satisfied()))
  with check ((select private.mfa_assurance_satisfied()));

create policy user_onboarding_mfa_aal_restrictive on public.user_onboarding
  as restrictive for all to authenticated
  using ((select private.mfa_assurance_satisfied()))
  with check ((select private.mfa_assurance_satisfied()));

create policy user_interests_mfa_aal_restrictive on public.user_interests
  as restrictive for all to authenticated
  using ((select private.mfa_assurance_satisfied()))
  with check ((select private.mfa_assurance_satisfied()));

create policy user_learning_goals_mfa_aal_restrictive on public.user_learning_goals
  as restrictive for all to authenticated
  using ((select private.mfa_assurance_satisfied()))
  with check ((select private.mfa_assurance_satisfied()));

create policy user_themes_mfa_aal_restrictive on public.user_themes
  as restrictive for all to authenticated
  using ((select private.mfa_assurance_satisfied()))
  with check ((select private.mfa_assurance_satisfied()));

create policy user_appearance_mfa_aal_restrictive on public.user_appearance_preferences
  as restrictive for all to authenticated
  using ((select private.mfa_assurance_satisfied()))
  with check ((select private.mfa_assurance_satisfied()));

create policy user_theme_favorites_mfa_aal_restrictive on public.user_theme_favorites
  as restrictive for all to authenticated
  using ((select private.mfa_assurance_satisfied()))
  with check ((select private.mfa_assurance_satisfied()));

-- Owner policies.
create policy profiles_owner_select on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy profiles_owner_insert on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

create policy profiles_owner_update on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy user_preferences_owner_all on public.user_preferences
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy user_onboarding_owner_select on public.user_onboarding
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy user_onboarding_owner_insert on public.user_onboarding
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy user_onboarding_owner_update on public.user_onboarding
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (
      completed_at is null
      or exists (
        select 1
        from public.profiles p
        where p.id = (select auth.uid())
          and p.username is not null
          and char_length(btrim(p.display_name)) > 0
      )
    )
  );

create policy user_interests_owner_all on public.user_interests
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy user_learning_goals_owner_all on public.user_learning_goals
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy user_themes_owner_all on public.user_themes
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy user_appearance_owner_all on public.user_appearance_preferences
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy user_theme_favorites_owner_all on public.user_theme_favorites
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
