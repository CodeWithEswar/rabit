-- Phase 10: Identity profiles, private schema, and idempotent user initialization.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text null,
  display_name text not null default '',
  bio text null,
  experience text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (
    username is null
    or (
      username = lower(username)
      and username ~ '^[a-z][a-z0-9_]{2,29}$'
    )
  ),
  constraint profiles_username_not_reserved check (
    username is null
    or lower(username) <> all (
      array[
        'admin',
        'administrator',
        'api',
        'appearance',
        'account',
        'auth',
        'callback',
        'docs',
        'help',
        'login',
        'logout',
        'me',
        'moderator',
        'null',
        'onboarding',
        'profile',
        'rabit',
        'register',
        'root',
        'security',
        'settings',
        'signin',
        'signup',
        'staff',
        'support',
        'system',
        'undefined',
        'verify'
      ]::text[]
    )
  ),
  constraint profiles_display_name_length check (
    char_length(display_name) <= 80
  ),
  constraint profiles_bio_length check (
    bio is null or char_length(bio) <= 280
  ),
  constraint profiles_experience_check check (
    experience is null
    or experience in ('beginner', 'intermediate', 'advanced')
  )
);

create unique index if not exists profiles_username_lower_uidx
  on public.profiles (lower(username))
  where username is not null;

create or replace trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function private.set_updated_at();

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  initial_name text;
begin
  initial_name := left(
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
      'Rabit Learner'
    ),
    80
  );

  insert into public.profiles (id, display_name)
  values (new.id, initial_name)
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated, service_role;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function private.handle_new_user();
