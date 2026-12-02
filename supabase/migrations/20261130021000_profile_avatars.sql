-- Phase 11: Deterministic geometric avatar identity metadata and immutability enforcement.

alter table public.profiles
  add column if not exists avatar_seed text null,
  add column if not exists avatar_version smallint null,
  add column if not exists avatar_created_at timestamptz null,
  add column if not exists avatar_public_id uuid not null default gen_random_uuid();

alter table public.profiles
  drop constraint if exists profiles_avatar_seed_format,
  drop constraint if exists profiles_avatar_version_check,
  drop constraint if exists profiles_avatar_triplet_consistency;

alter table public.profiles
  add constraint profiles_avatar_seed_format check (
    avatar_seed is null or avatar_seed ~ '^[0-9a-f]{64}$'
  ),
  add constraint profiles_avatar_version_check check (
    avatar_version is null or avatar_version = 1
  ),
  add constraint profiles_avatar_triplet_consistency check (
    (avatar_seed is null and avatar_version is null and avatar_created_at is null)
    or (
      avatar_seed is not null
      and avatar_version is not null
      and avatar_created_at is not null
    )
  );

create unique index if not exists profiles_avatar_public_id_uidx
  on public.profiles (avatar_public_id);

-- Enforce column-level write separation: authenticated users can edit profile
-- display fields, while avatar identity columns are readable only to owners and
-- strictly controlled server-side.
revoke all on table public.profiles from anon;
revoke insert, update, delete on table public.profiles from authenticated;

grant select (
  id,
  username,
  display_name,
  bio,
  experience,
  avatar_seed,
  avatar_version,
  avatar_created_at,
  avatar_public_id,
  created_at,
  updated_at
) on table public.profiles to authenticated;

grant insert (id, username, display_name, bio, experience) on table public.profiles to authenticated;
grant update (username, display_name, bio, experience) on table public.profiles to authenticated;

create or replace function private.protect_profile_avatar_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user not in ('service_role', 'postgres') then
    if new.avatar_seed is distinct from old.avatar_seed
       or new.avatar_version is distinct from old.avatar_version
       or new.avatar_created_at is distinct from old.avatar_created_at
       or new.avatar_public_id is distinct from old.avatar_public_id then
      raise exception 'Avatar identity metadata is server-controlled'
        using errcode = '42501';
    end if;
  end if;

  if old.avatar_seed is not null then
    if new.avatar_seed is distinct from old.avatar_seed
       or new.avatar_version is distinct from old.avatar_version
       or new.avatar_created_at is distinct from old.avatar_created_at
       or new.avatar_public_id is distinct from old.avatar_public_id then
      raise exception 'Initialized avatar identity metadata is immutable'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function private.protect_profile_avatar_fields() from public, anon, authenticated, service_role;

drop trigger if exists profiles_protect_avatar_fields on public.profiles;
create trigger profiles_protect_avatar_fields
  before update on public.profiles
  for each row
  execute function private.protect_profile_avatar_fields();

alter table private.security_events
  drop constraint if exists security_events_type_check;

alter table private.security_events
  add constraint security_events_type_check check (
    event_type in (
      'account.created',
      'session.established',
      'auth.signin',
      'auth.signout',
      'onboarding.completed',
      'mfa.enrolled',
      'mfa.verified',
      'mfa.challenge_failed',
      'mfa.unenrolled',
      'verification.completed',
      'verification.grant_consumed',
      'verification.expired',
      'session.revoked_others',
      'session.revoked_all',
      'recovery.initiated',
      'recovery.completed',
      'account.deletion_requested',
      'account.deleted',
      'avatar.initialized',
      'avatar.backfilled'
    )
  );
