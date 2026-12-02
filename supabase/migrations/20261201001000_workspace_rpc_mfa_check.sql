-- Replace direct schema-qualified call to private.mfa_assurance_satisfied() inside SECURITY INVOKER
-- RPCs with JWT AAL2 assertion (all underlying tables also enforce restrictive private.mfa_assurance_satisfied() RLS).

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
  if v_uid is null or coalesce((select auth.jwt() ->> 'aal'), '') <> 'aal2' then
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
  if v_uid is null or coalesce((select auth.jwt() ->> 'aal'), '') <> 'aal2' then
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
  if v_uid is null or coalesce((select auth.jwt() ->> 'aal'), '') <> 'aal2' then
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
  if v_uid is null or coalesce((select auth.jwt() ->> 'aal'), '') <> 'aal2' then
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
