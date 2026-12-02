-- Phase 10: Cloud appearance preferences, custom themes, favorites, and full signup initialization.

create table if not exists public.user_themes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  base_theme text not null,
  schema_version integer not null default 1,
  configuration jsonb not null,
  revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_themes_id_user_id_key unique (id, user_id),
  constraint user_themes_name_length check (
    char_length(btrim(name)) between 1 and 64
  ),
  constraint user_themes_base_theme_length check (
    char_length(base_theme) between 1 and 64
  ),
  constraint user_themes_schema_version_check check (schema_version = 1),
  constraint user_themes_configuration_check check (
    jsonb_typeof(configuration) = 'object'
    and pg_column_size(configuration) <= 65536
  ),
  constraint user_themes_revision_check check (revision >= 1)
);

create index if not exists user_themes_user_updated_idx
  on public.user_themes (user_id, updated_at desc);

create or replace trigger user_themes_set_updated_at
  before update on public.user_themes
  for each row
  execute function private.set_updated_at();

create table if not exists public.user_appearance_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  appearance_mode text not null default 'dark',
  active_custom_theme_id uuid null,
  builtin_theme_key text null,
  system_light_theme_key text not null default 'rabit-white',
  system_dark_theme_key text not null default 'rabit-black',
  interface_font_key text null,
  reading_font_key text null,
  code_font_key text null,
  density text not null default 'comfortable',
  revision bigint not null default 1,
  updated_at timestamptz not null default now(),
  constraint user_appearance_mode_check check (
    appearance_mode in ('dark', 'light', 'system')
  ),
  constraint user_appearance_builtin_key_check check (
    builtin_theme_key is null or char_length(builtin_theme_key) <= 64
  ),
  constraint user_appearance_system_light_check check (
    char_length(system_light_theme_key) between 1 and 64
  ),
  constraint user_appearance_system_dark_check check (
    char_length(system_dark_theme_key) between 1 and 64
  ),
  constraint user_appearance_font_keys_check check (
    (interface_font_key is null or char_length(interface_font_key) <= 64)
    and (reading_font_key is null or char_length(reading_font_key) <= 64)
    and (code_font_key is null or char_length(code_font_key) <= 64)
  ),
  constraint user_appearance_density_check check (
    density in ('compact', 'comfortable', 'spacious')
  ),
  constraint user_appearance_revision_check check (revision >= 1),
  constraint user_appearance_custom_theme_fk
    foreign key (active_custom_theme_id, user_id)
    references public.user_themes (id, user_id)
    on delete set null (active_custom_theme_id)
);

create index if not exists user_appearance_custom_theme_idx
  on public.user_appearance_preferences (active_custom_theme_id, user_id)
  where active_custom_theme_id is not null;

create or replace trigger user_appearance_preferences_set_updated_at
  before update on public.user_appearance_preferences
  for each row
  execute function private.set_updated_at();

create table if not exists public.user_theme_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  theme_kind text not null,
  builtin_theme_key text null,
  custom_theme_id uuid null,
  created_at timestamptz not null default now(),
  constraint user_theme_favorites_kind_check check (
    (
      theme_kind = 'builtin'
      and builtin_theme_key is not null
      and char_length(builtin_theme_key) between 1 and 64
      and custom_theme_id is null
    )
    or (
      theme_kind = 'custom'
      and custom_theme_id is not null
      and builtin_theme_key is null
    )
  ),
  constraint user_theme_favorites_custom_theme_fk
    foreign key (custom_theme_id, user_id)
    references public.user_themes (id, user_id)
    on delete cascade
);

create unique index if not exists user_theme_favorites_builtin_uidx
  on public.user_theme_favorites (user_id, builtin_theme_key)
  where builtin_theme_key is not null;

create unique index if not exists user_theme_favorites_custom_uidx
  on public.user_theme_favorites (user_id, custom_theme_id)
  where custom_theme_id is not null;

create index if not exists user_theme_favorites_custom_fk_idx
  on public.user_theme_favorites (custom_theme_id, user_id)
  where custom_theme_id is not null;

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

  insert into public.user_onboarding (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.user_appearance_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;
