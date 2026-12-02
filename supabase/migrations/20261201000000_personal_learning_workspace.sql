-- Phase 18: Rabit Personal Learning Workspace
-- Authoritative private knowledge, notes, folders, notebooks, bookmarks, collections,
-- article highlights, reading history, learning progress, study sessions, planner & search.

-- 1. Notebooks
create table if not exists public.notebooks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  icon_key text not null default 'notebook',
  color_key text not null default 'graphite',
  sort_order integer not null default 0,
  is_favorite boolean not null default false,
  archived_at timestamptz null,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notebooks_id_user_key unique (id, user_id),
  constraint notebooks_name_check check (char_length(btrim(name)) between 1 and 100),
  constraint notebooks_desc_check check (char_length(description) <= 400),
  constraint notebooks_icon_check check (
    icon_key in (
      'notebook', 'book', 'code', 'terminal', 'brain', 'collections',
      'folder', 'note', 'graph', 'highlight', 'bookmark', 'task', 'shield', 'clock'
    )
  ),
  constraint notebooks_color_check check (
    color_key in ('graphite', 'slate', 'blue', 'emerald', 'amber', 'rose', 'violet')
  )
);

create index if not exists notebooks_user_active_idx
  on public.notebooks (user_id, sort_order, updated_at desc)
  where deleted_at is null;

create or replace trigger notebooks_set_updated_at
  before update on public.notebooks
  for each row execute function private.set_updated_at();

-- 2. Nested Notebook Folders (depth <= 8, cycle-protected, same-notebook enforced)
create table if not exists public.notebook_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  notebook_id uuid not null,
  parent_folder_id uuid null,
  name text not null,
  sort_order integer not null default 0,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notebook_folders_id_user_key unique (id, user_id),
  constraint notebook_folders_id_nb_user_key unique (id, notebook_id, user_id),
  constraint notebook_folders_nb_fk foreign key (notebook_id, user_id)
    references public.notebooks (id, user_id) on delete cascade,
  constraint notebook_folders_parent_fk foreign key (parent_folder_id, notebook_id, user_id)
    references public.notebook_folders (id, notebook_id, user_id) on delete cascade,
  constraint notebook_folders_no_self_parent check (parent_folder_id is distinct from id),
  constraint notebook_folders_name_check check (char_length(btrim(name)) between 1 and 100)
);

create index if not exists notebook_folders_nb_parent_idx
  on public.notebook_folders (user_id, notebook_id, parent_folder_id, sort_order)
  where deleted_at is null;

create or replace function private.validate_notebook_folder_hierarchy()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_cur uuid := new.parent_folder_id;
  v_depth integer := 1;
begin
  while v_cur is not null loop
    v_depth := v_depth + 1;
    if v_cur = new.id then
      raise exception 'Cyclic folder relationship is not allowed';
    end if;
    if v_depth > 8 then
      raise exception 'Maximum folder depth (8) exceeded';
    end if;
    select parent_folder_id
      into v_cur
      from public.notebook_folders
     where id = v_cur
       and notebook_id = new.notebook_id
       and user_id = new.user_id;
  end loop;
  return new;
end;
$$;

create or replace trigger notebook_folders_validate_hierarchy
  before insert or update of parent_folder_id, notebook_id on public.notebook_folders
  for each row execute function private.validate_notebook_folder_hierarchy();

create or replace trigger notebook_folders_set_updated_at
  before update on public.notebook_folders
  for each row execute function private.set_updated_at();

-- 3. Markdown Notes (private by default, optimistic revision lock, FTS index)
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  notebook_id uuid null,
  folder_id uuid null,
  title text not null,
  body_markdown text not null default '',
  tags text[] not null default '{}',
  revision integer not null default 1,
  is_favorite boolean not null default false,
  archived_at timestamptz null,
  deleted_at timestamptz null,
  search_vector tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(body_markdown, '')), 'B')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notes_id_user_key unique (id, user_id),
  constraint notes_nb_fk foreign key (notebook_id, user_id)
    references public.notebooks (id, user_id) on delete set null (notebook_id),
  constraint notes_folder_fk foreign key (folder_id, notebook_id, user_id)
    references public.notebook_folders (id, notebook_id, user_id) on delete set null (folder_id),
  constraint notes_folder_requires_nb check (folder_id is null or notebook_id is not null),
  constraint notes_title_check check (char_length(btrim(title)) between 1 and 160),
  constraint notes_body_len check (char_length(body_markdown) <= 40000),
  constraint notes_tags_len check (coalesce(array_length(tags, 1), 0) <= 16),
  constraint notes_revision_check check (revision >= 1)
);

create index if not exists notes_user_updated_idx
  on public.notes (user_id, updated_at desc)
  where deleted_at is null;

create index if not exists notes_nb_folder_idx
  on public.notes (user_id, notebook_id, folder_id)
  where deleted_at is null;

create index if not exists notes_search_vector_gin_idx
  on public.notes using gin (search_vector);

create or replace trigger notes_set_updated_at
  before update on public.notes
  for each row execute function private.set_updated_at();

-- 4. Bounded Note Version History
create table if not exists public.note_revisions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  note_id uuid not null,
  revision integer not null,
  title text not null,
  body_markdown text not null,
  tags text[] not null default '{}',
  source text not null default 'manual_save',
  change_summary text not null default '',
  created_at timestamptz not null default now(),
  constraint note_revisions_note_fk foreign key (note_id, user_id)
    references public.notes (id, user_id) on delete cascade,
  constraint note_revisions_unique_rev unique (note_id, revision),
  constraint note_revisions_source_check check (
    source in ('manual_save', 'autosave', 'restore', 'template', 'mcp_client')
  ),
  constraint note_revisions_summary_len check (char_length(change_summary) <= 240)
);

create index if not exists note_revisions_note_idx
  on public.note_revisions (user_id, note_id, revision desc);

-- 5. Knowledge Links (outgoing links & backlinks maintained transactionally)
create table if not exists public.knowledge_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_type text not null,
  source_id text not null,
  target_type text not null,
  target_id text not null,
  target_label text not null default '',
  created_at timestamptz not null default now(),
  constraint knowledge_links_source_check check (
    source_type in ('note', 'highlight', 'collection')
  ),
  constraint knowledge_links_target_check check (
    target_type in ('note', 'article', 'discussion', 'highlight')
  ),
  constraint knowledge_links_unique unique (
    user_id, source_type, source_id, target_type, target_id
  )
);

create index if not exists knowledge_links_target_idx
  on public.knowledge_links (user_id, target_type, target_id);

-- 6. Bookmarks
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null,
  target_key text not null,
  title text not null,
  subtitle text not null default '',
  subject_key text null,
  href text not null,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  constraint bookmarks_unique_target unique (user_id, target_type, target_key),
  constraint bookmarks_target_type_check check (
    target_type in ('article', 'article_heading', 'note', 'discussion')
  ),
  constraint bookmarks_title_len check (char_length(btrim(title)) between 1 and 180),
  constraint bookmarks_href_len check (char_length(href) between 1 and 512)
);

create index if not exists bookmarks_user_created_idx
  on public.bookmarks (user_id, created_at desc);

-- 7. Collections & Collection Items
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  icon_key text not null default 'collections',
  color_key text not null default 'graphite',
  is_pinned boolean not null default false,
  is_favorite boolean not null default false,
  revision integer not null default 1,
  archived_at timestamptz null,
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint collections_id_user_key unique (id, user_id),
  constraint collections_name_check check (char_length(btrim(name)) between 1 and 100),
  constraint collections_desc_check check (char_length(description) <= 400),
  constraint collections_icon_check check (
    icon_key in (
      'notebook', 'book', 'code', 'terminal', 'brain', 'collections',
      'folder', 'note', 'graph', 'highlight', 'bookmark', 'task', 'shield', 'clock'
    )
  ),
  constraint collections_color_check check (
    color_key in ('graphite', 'slate', 'blue', 'emerald', 'amber', 'rose', 'violet')
  )
);

create index if not exists collections_user_idx
  on public.collections (user_id, is_pinned desc, updated_at desc)
  where deleted_at is null;

create or replace trigger collections_set_updated_at
  before update on public.collections
  for each row execute function private.set_updated_at();

create table if not exists public.collection_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  collection_id uuid not null,
  item_type text not null,
  item_key text not null,
  title text not null,
  subtitle text not null default '',
  href text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint collection_items_col_fk foreign key (collection_id, user_id)
    references public.collections (id, user_id) on delete cascade,
  constraint collection_items_unique unique (collection_id, item_type, item_key),
  constraint collection_items_type_check check (
    item_type in ('article', 'note', 'bookmark', 'highlight', 'discussion')
  )
);

create index if not exists collection_items_col_idx
  on public.collection_items (user_id, collection_id, sort_order, created_at);

-- 8. Article Highlights (robust anchor JSON + linked note ownership FK)
create table if not exists public.article_highlights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  article_key text not null,
  heading_key text null,
  selected_text text not null,
  anchor jsonb not null,
  anchor_version integer not null default 1,
  article_revision text null,
  category_key text not null default 'neutral',
  annotation text not null default '',
  linked_note_id uuid null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint highlights_linked_note_fk foreign key (linked_note_id, user_id)
    references public.notes (id, user_id) on delete set null (linked_note_id),
  constraint highlights_category_check check (
    category_key in ('neutral', 'important', 'definition', 'question', 'revision')
  ),
  constraint highlights_selected_len check (char_length(selected_text) between 1 and 2000),
  constraint highlights_annotation_len check (char_length(annotation) <= 2000),
  constraint highlights_anchor_check check (
    jsonb_typeof(anchor) = 'object' and pg_column_size(anchor) <= 8192
  )
);

create index if not exists article_highlights_user_article_idx
  on public.article_highlights (user_id, article_key, created_at desc);

create or replace trigger article_highlights_set_updated_at
  before update on public.article_highlights
  for each row execute function private.set_updated_at();

-- 9. Reading History
create table if not exists public.reading_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  article_key text not null,
  heading_key text null,
  scroll_ratio numeric(4, 3) not null default 0,
  status text not null default 'reading',
  visit_count integer not null default 1,
  first_visited_at timestamptz not null default now(),
  last_visited_at timestamptz not null default now(),
  constraint reading_history_unique unique (user_id, article_key),
  constraint reading_history_status_check check (status in ('reading', 'paused', 'completed')),
  constraint reading_history_ratio_check check (scroll_ratio >= 0 and scroll_ratio <= 1)
);

create index if not exists reading_history_user_recent_idx
  on public.reading_history (user_id, last_visited_at desc);

-- 10. Explicit Learning Progress
create table if not exists public.learning_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  article_key text not null,
  subject_key text null,
  status text not null default 'not_started',
  started_at timestamptz null,
  completed_at timestamptz null,
  last_reviewed_at timestamptz null,
  updated_at timestamptz not null default now(),
  primary key (user_id, article_key),
  constraint learning_progress_status_check check (
    status in ('not_started', 'in_progress', 'completed')
  )
);

create index if not exists learning_progress_user_subject_idx
  on public.learning_progress (user_id, subject_key, status);

create or replace trigger learning_progress_set_updated_at
  before update on public.learning_progress
  for each row execute function private.set_updated_at();

-- 11. Study Sessions & Active Intervals
create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_key text null,
  article_key text null,
  note_id uuid null,
  session_type text not null default 'countdown',
  preset_minutes integer null,
  break_minutes integer null,
  status text not null default 'active',
  started_at timestamptz not null default now(),
  ended_at timestamptz null,
  last_resumed_at timestamptz null default now(),
  active_duration_seconds integer not null default 0,
  is_manual_override boolean not null default false,
  reflection text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint study_sessions_note_fk foreign key (note_id, user_id)
    references public.notes (id, user_id) on delete set null (note_id),
  constraint study_sessions_type_check check (session_type in ('stopwatch', 'countdown', 'pomodoro')),
  constraint study_sessions_status_check check (status in ('active', 'paused', 'completed', 'cancelled')),
  constraint study_sessions_dur_check check (active_duration_seconds >= 0 and active_duration_seconds <= 86400)
);

-- Prevent duplicate active or paused study sessions per user
create unique index if not exists study_sessions_one_open_per_user_idx
  on public.study_sessions (user_id)
  where status in ('active', 'paused');

create index if not exists study_sessions_user_started_idx
  on public.study_sessions (user_id, started_at desc);

create or replace trigger study_sessions_set_updated_at
  before update on public.study_sessions
  for each row execute function private.set_updated_at();

create table if not exists public.study_session_intervals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null references public.study_sessions(id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz null,
  duration_seconds integer not null default 0,
  constraint study_intervals_dur_check check (duration_seconds >= 0 and duration_seconds <= 86400)
);

create index if not exists study_intervals_session_idx
  on public.study_session_intervals (user_id, session_id, started_at);

-- 12. Personal Study Planner Tasks
create table if not exists public.study_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  subject_key text null,
  article_key text null,
  note_id uuid null,
  planned_date date not null,
  scheduled_at timestamptz null,
  estimated_minutes integer null,
  priority text not null default 'medium',
  status text not null default 'pending',
  completed_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint study_tasks_note_fk foreign key (note_id, user_id)
    references public.notes (id, user_id) on delete set null (note_id),
  constraint study_tasks_title_check check (char_length(btrim(title)) between 1 and 180),
  constraint study_tasks_priority_check check (priority in ('low', 'medium', 'high')),
  constraint study_tasks_status_check check (status in ('pending', 'completed', 'cancelled'))
);

create index if not exists study_tasks_user_date_idx
  on public.study_tasks (user_id, status, planned_date);

create or replace trigger study_tasks_set_updated_at
  before update on public.study_tasks
  for each row execute function private.set_updated_at();

-- 13. Workspace Preferences (privacy + editor settings)
create table if not exists public.workspace_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pause_reading_history boolean not null default false,
  editor_mode text not null default 'split',
  local_drafts_enabled boolean not null default true,
  weekly_study_target_minutes integer null,
  updated_at timestamptz not null default now(),
  constraint workspace_prefs_editor_mode_check check (editor_mode in ('write', 'preview', 'split', 'focus'))
);

create or replace trigger workspace_preferences_set_updated_at
  before update on public.workspace_preferences
  for each row execute function private.set_updated_at();

-- 14. MCP Workspace Mutation Proposals (approval workflow for sensitive AI edits)
create table if not exists public.workspace_mutation_proposals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  grant_id uuid null,
  client_id text not null,
  client_name text not null default '',
  operation text not null,
  resource_type text not null,
  resource_id text not null,
  expected_revision integer null,
  summary text not null default '',
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  resolved_at timestamptz null,
  constraint workspace_proposals_status_check check (
    status in ('pending', 'approved', 'rejected', 'expired', 'applied')
  ),
  constraint workspace_proposals_resource_check check (
    resource_type in ('note', 'notebook', 'folder', 'collection', 'bookmark')
  )
);

create index if not exists workspace_proposals_user_status_idx
  on public.workspace_mutation_proposals (user_id, status, created_at desc);

-- ============================================================================
-- Mandatory MFA + Owner-Only RLS on ALL Phase 18 Workspace Tables
-- ============================================================================
do $$
declare
  tbl text;
  tbls text[] := array[
    'notebooks', 'notebook_folders', 'notes', 'note_revisions',
    'knowledge_links', 'bookmarks', 'collections', 'collection_items',
    'article_highlights', 'reading_history', 'learning_progress',
    'study_sessions', 'study_session_intervals', 'study_tasks',
    'workspace_preferences', 'workspace_mutation_proposals'
  ];
begin
  foreach tbl in array tbls loop
    execute format('alter table public.%I enable row level security;', tbl);
    execute format('alter table public.%I force row level security;', tbl);

    execute format('drop policy if exists %I on public.%I;', tbl || '_mfa_aal_restrictive', tbl);
    execute format(
      'create policy %I on public.%I as restrictive for all to authenticated using ((select private.mfa_assurance_satisfied())) with check ((select private.mfa_assurance_satisfied()));',
      tbl || '_mfa_aal_restrictive', tbl
    );

    execute format('drop policy if exists %I on public.%I;', tbl || '_owner_select', tbl);
    execute format(
      'create policy %I on public.%I for select to authenticated using ((select auth.uid()) = user_id);',
      tbl || '_owner_select', tbl
    );

    execute format('drop policy if exists %I on public.%I;', tbl || '_owner_insert', tbl);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = user_id);',
      tbl || '_owner_insert', tbl
    );

    execute format('drop policy if exists %I on public.%I;', tbl || '_owner_update', tbl);
    execute format(
      'create policy %I on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);',
      tbl || '_owner_update', tbl
    );

    execute format('drop policy if exists %I on public.%I;', tbl || '_owner_delete', tbl);
    execute format(
      'create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = user_id);',
      tbl || '_owner_delete', tbl
    );
  end loop;
end $$;

-- ============================================================================
-- Protected Transactional RPCs (SECURITY INVOKER, AAL2-enforced)
-- ============================================================================

create or replace function public.workspace_save_note(
  p_note_id uuid,
  p_expected_revision integer,
  p_title text,
  p_body_markdown text,
  p_tags text[] default null,
  p_source text default 'manual_save',
  p_change_summary text default '',
  p_links jsonb default '[]'::jsonb
)
returns table (
  id uuid,
  revision integer,
  updated_at timestamptz
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_current_rev integer;
  v_next_rev integer;
  v_updated_at timestamptz;
  v_tags text[];
  v_link jsonb;
begin
  if v_uid is null or not (select private.mfa_assurance_satisfied()) then
    raise exception 'MFA verification required';
  end if;

  select n.revision, coalesce(p_tags, n.tags)
    into v_current_rev, v_tags
    from public.notes n
   where n.id = p_note_id
     and n.user_id = v_uid
     and n.deleted_at is null
   for update;

  if v_current_rev is null then
    raise exception 'NOT_FOUND: Note not found';
  end if;

  if v_current_rev <> p_expected_revision then
    raise exception 'CONFLICT: Expected revision %, current revision is %', p_expected_revision, v_current_rev;
  end if;

  v_next_rev := v_current_rev + 1;

  update public.notes n
     set title = btrim(p_title),
         body_markdown = p_body_markdown,
         tags = v_tags,
         revision = v_next_rev
   where n.id = p_note_id
     and n.user_id = v_uid
  returning n.updated_at into v_updated_at;

  insert into public.note_revisions (
    user_id, note_id, revision, title, body_markdown, tags, source, change_summary
  ) values (
    v_uid, p_note_id, v_next_rev, btrim(p_title), p_body_markdown, v_tags, p_source, coalesce(p_change_summary, '')
  );

  -- Bound retained revisions per note to the most recent 100 entries.
  delete from public.note_revisions r
   where r.user_id = v_uid
     and r.note_id = p_note_id
     and r.revision not in (
       select r2.revision
         from public.note_revisions r2
        where r2.user_id = v_uid and r2.note_id = p_note_id
        order by r2.revision desc
        limit 100
     );

  delete from public.knowledge_links l
   where l.user_id = v_uid
     and l.source_type = 'note'
     and l.source_id = p_note_id::text;

  if jsonb_typeof(p_links) = 'array' then
    for v_link in select value from jsonb_array_elements(p_links) limit 100 loop
      if coalesce(v_link->>'targetType', '') in ('note', 'article', 'discussion', 'highlight')
         and nullif(btrim(coalesce(v_link->>'targetId', '')), '') is not null then
        insert into public.knowledge_links (
          user_id, source_type, source_id, target_type, target_id, target_label
        ) values (
          v_uid,
          'note',
          p_note_id::text,
          v_link->>'targetType',
          btrim(v_link->>'targetId'),
          coalesce(nullif(btrim(coalesce(v_link->>'targetLabel', '')), ''), btrim(v_link->>'targetId'))
        )
        on conflict (user_id, source_type, source_id, target_type, target_id) do update
          set target_label = excluded.target_label;
      end if;
    end loop;
  end if;

  return query select p_note_id, v_next_rev, v_updated_at;
end;
$$;

revoke all on function public.workspace_save_note(uuid, integer, text, text, text[], text, text, jsonb) from public, anon;
grant execute on function public.workspace_save_note(uuid, integer, text, text, text[], text, text, jsonb) to authenticated;

create or replace function public.workspace_restore_note_revision(
  p_note_id uuid,
  p_revision_id uuid
)
returns table (
  id uuid,
  revision integer,
  updated_at timestamptz
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_target public.note_revisions%rowtype;
  v_cur_rev integer;
begin
  if v_uid is null or not (select private.mfa_assurance_satisfied()) then
    raise exception 'MFA verification required';
  end if;

  select * into v_target
    from public.note_revisions r
   where r.id = p_revision_id
     and r.note_id = p_note_id
     and r.user_id = v_uid;

  if v_target.id is null then
    raise exception 'NOT_FOUND: Revision not found';
  end if;

  select n.revision into v_cur_rev
    from public.notes n
   where n.id = p_note_id and n.user_id = v_uid and n.deleted_at is null;

  if v_cur_rev is null then
    raise exception 'NOT_FOUND: Note not found';
  end if;

  return query
  select s.id, s.revision, s.updated_at
    from public.workspace_save_note(
      p_note_id,
      v_cur_rev,
      v_target.title,
      v_target.body_markdown,
      v_target.tags,
      'restore',
      format('Restored revision #%s', v_target.revision),
      '[]'::jsonb
    ) s;
end;
$$;

revoke all on function public.workspace_restore_note_revision(uuid, uuid) from public, anon;
grant execute on function public.workspace_restore_note_revision(uuid, uuid) to authenticated;

create or replace function public.workspace_transition_study_session(
  p_session_id uuid,
  p_action text,
  p_reflection text default null,
  p_override_duration_seconds integer default null
)
returns public.study_sessions
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_session public.study_sessions%rowtype;
  v_now timestamptz := now();
  v_delta integer := 0;
  v_total integer;
begin
  if v_uid is null or not (select private.mfa_assurance_satisfied()) then
    raise exception 'MFA verification required';
  end if;

  select * into v_session
    from public.study_sessions s
   where s.id = p_session_id
     and s.user_id = v_uid
   for update;

  if v_session.id is null then
    raise exception 'NOT_FOUND: Study session not found';
  end if;

  if p_action = 'pause' then
    if v_session.status <> 'active' then
      raise exception 'INVALID_TRANSITION: Cannot pause session in % state', v_session.status;
    end if;
    v_delta := greatest(0, floor(extract(epoch from (v_now - coalesce(v_session.last_resumed_at, v_session.started_at))))::integer);
    update public.study_session_intervals
       set ended_at = v_now,
           duration_seconds = v_delta
     where session_id = p_session_id and user_id = v_uid and ended_at is null;

    update public.study_sessions
       set status = 'paused',
           active_duration_seconds = least(86400, active_duration_seconds + v_delta),
           last_resumed_at = null
     where id = p_session_id and user_id = v_uid
     returning * into v_session;

  elsif p_action = 'resume' then
    if v_session.status <> 'paused' then
      raise exception 'INVALID_TRANSITION: Cannot resume session in % state', v_session.status;
    end if;
    insert into public.study_session_intervals (user_id, session_id, started_at)
    values (v_uid, p_session_id, v_now);

    update public.study_sessions
       set status = 'active',
           last_resumed_at = v_now
     where id = p_session_id and user_id = v_uid
     returning * into v_session;

  elsif p_action in ('complete', 'cancel') then
    if v_session.status not in ('active', 'paused') then
      raise exception 'INVALID_TRANSITION: Session already finalized';
    end if;
    if v_session.status = 'active' then
      v_delta := greatest(0, floor(extract(epoch from (v_now - coalesce(v_session.last_resumed_at, v_session.started_at))))::integer);
      update public.study_session_intervals
         set ended_at = v_now,
             duration_seconds = v_delta
       where session_id = p_session_id and user_id = v_uid and ended_at is null;
    end if;

    v_total := least(86400, v_session.active_duration_seconds + v_delta);
    if p_override_duration_seconds is not null then
      v_total := greatest(0, least(86400, p_override_duration_seconds));
    end if;

    update public.study_sessions
       set status = case when p_action = 'complete' then 'completed' else 'cancelled' end,
           ended_at = v_now,
           last_resumed_at = null,
           active_duration_seconds = v_total,
           is_manual_override = (p_override_duration_seconds is not null),
           reflection = coalesce(p_reflection, reflection)
     where id = p_session_id and user_id = v_uid
     returning * into v_session;
  else
    raise exception 'INVALID_ACTION: Unsupported action %', p_action;
  end if;

  return v_session;
end;
$$;

revoke all on function public.workspace_transition_study_session(uuid, text, text, integer) from public, anon;
grant execute on function public.workspace_transition_study_session(uuid, text, text, integer) to authenticated;

create or replace function public.workspace_search_private(
  p_query text,
  p_limit integer default 24
)
returns table (
  resource_type text,
  resource_id text,
  title text,
  subtitle text,
  excerpt text,
  href text,
  rank real
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_clean text := btrim(coalesce(p_query, ''));
  v_ts tsquery;
  v_lim integer := greatest(1, least(coalesce(p_limit, 24), 60));
begin
  if v_uid is null or not (select private.mfa_assurance_satisfied()) then
    return;
  end if;

  if char_length(v_clean) < 1 then
    return;
  end if;

  v_ts := websearch_to_tsquery('english', v_clean);

  return query
  select * from (
    select
      'note'::text as resource_type,
      n.id::text as resource_id,
      n.title,
      coalesce((select nb.name from public.notebooks nb where nb.id = n.notebook_id), 'Personal Note') as subtitle,
      left(regexp_replace(n.body_markdown, '\s+', ' ', 'g'), 160) as excerpt,
      '/workspace/notes/' || n.id::text as href,
      (ts_rank(n.search_vector, v_ts) + case when n.title ilike '%' || v_clean || '%' then 1.0 else 0.0 end)::real as rank
    from public.notes n
    where n.user_id = v_uid
      and n.deleted_at is null
      and (n.search_vector @@ v_ts or n.title ilike '%' || v_clean || '%' or n.body_markdown ilike '%' || v_clean || '%')

    union all

    select
      'notebook'::text,
      nb.id::text,
      nb.name,
      'Notebook'::text,
      left(nb.description, 160),
      '/workspace/notebooks/' || nb.id::text,
      0.85::real
    from public.notebooks nb
    where nb.user_id = v_uid
      and nb.deleted_at is null
      and (nb.name ilike '%' || v_clean || '%' or nb.description ilike '%' || v_clean || '%')

    union all

    select
      'bookmark'::text,
      b.id::text,
      b.title,
      'Bookmark · ' || b.target_type,
      left(b.subtitle, 160),
      b.href,
      0.75::real
    from public.bookmarks b
    where b.user_id = v_uid
      and (b.title ilike '%' || v_clean || '%' or b.subtitle ilike '%' || v_clean || '%')

    union all

    select
      'collection'::text,
      c.id::text,
      c.name,
      'Collection'::text,
      left(c.description, 160),
      '/workspace/collections/' || c.id::text,
      0.75::real
    from public.collections c
    where c.user_id = v_uid
      and c.deleted_at is null
      and (c.name ilike '%' || v_clean || '%' or c.description ilike '%' || v_clean || '%')

    union all

    select
      'highlight'::text,
      h.id::text,
      left(h.selected_text, 90),
      'Highlight · ' || h.category_key,
      left(coalesce(nullif(h.annotation, ''), h.selected_text), 160),
      '/workspace/highlights?focus=' || h.id::text,
      0.7::real
    from public.article_highlights h
    where h.user_id = v_uid
      and (h.selected_text ilike '%' || v_clean || '%' or h.annotation ilike '%' || v_clean || '%')

    union all

    select
      'task'::text,
      t.id::text,
      t.title,
      'Study task · ' || t.planned_date::text,
      left(t.description, 160),
      '/workspace/planner',
      0.65::real
    from public.study_tasks t
    where t.user_id = v_uid
      and t.status <> 'cancelled'
      and (t.title ilike '%' || v_clean || '%' or t.description ilike '%' || v_clean || '%')
  ) hits
  order by hits.rank desc, hits.title asc
  limit v_lim;
end;
$$;

revoke all on function public.workspace_search_private(text, integer) from public, anon;
grant execute on function public.workspace_search_private(text, integer) to authenticated;

-- Extend security_events_type_check with Phase 18 domain events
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
      'study_session.started', 'study_session.completed', 'study_task.completed'
    )
  );

-- Enable lightweight Realtime invalidation signals for authorized user tabs
do $$
declare
  sync_tbl text;
  sync_tbls text[] := array[
    'notebooks', 'notes', 'bookmarks', 'collections',
    'learning_progress', 'study_sessions', 'study_tasks'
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
