alter table public.user_progression
  add column leaderboard_joined_at timestamptz;

create table private.leaderboard_memberships (
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null,
  left_at timestamptz,
  primary key (user_id, joined_at),
  check (left_at is null or left_at >= joined_at)
);

alter table private.leaderboard_memberships enable row level security;
revoke all on private.leaderboard_memberships from public, anon, authenticated;

create function private.track_leaderboard_membership()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if old.leaderboard_joined_at is not distinct from new.leaderboard_joined_at then
      return new;
    end if;
    if old.leaderboard_joined_at is not null then
      update private.leaderboard_memberships
        set left_at = statement_timestamp()
        where user_id = old.user_id and joined_at = old.leaderboard_joined_at;
    end if;
  end if;
  if new.leaderboard_joined_at is not null then
    insert into private.leaderboard_memberships(user_id, joined_at)
      values (new.user_id, new.leaderboard_joined_at);
  end if;
  return new;
end;
$$;

revoke all on function private.track_leaderboard_membership() from public, anon, authenticated;

create trigger track_leaderboard_membership
after insert or update of leaderboard_joined_at on public.user_progression
for each row execute function private.track_leaderboard_membership();

create table private.leaderboard_periods (
  period text not null check (period in ('weekly', 'monthly')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  category text not null,
  captured_at timestamptz not null default statement_timestamp(),
  rule_version integer not null default 1,
  primary key (period, starts_at, category)
);

create table private.leaderboard_entries (
  period text not null,
  starts_at timestamptz not null,
  category text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  score bigint not null check (score > 0),
  rank bigint not null check (rank > 0),
  primary key (period, starts_at, category, user_id),
  foreign key (period, starts_at, category)
    references private.leaderboard_periods (period, starts_at, category) on delete cascade
);

create index leaderboard_entries_user_idx on private.leaderboard_entries (user_id);
create index xp_transactions_period_idx on public.xp_transactions (created_at, user_id);
alter table private.leaderboard_periods enable row level security;
alter table private.leaderboard_entries enable row level security;
revoke all on private.leaderboard_periods, private.leaderboard_entries from public, anon, authenticated;

create function private.leaderboard_scores(
  p_start timestamptz, p_end timestamptz, p_category text
) returns table (user_id uuid, score bigint)
language sql stable set search_path = '' as $$
  -- Corrections are signed deltas in the period where the ledger records them.
  -- Category attribution uses the verified event kind and canonical resource key.
  select x.user_id, sum(x.amount) from public.xp_transactions x
  where x.created_at >= p_start and x.created_at < p_end
    and not (
      x.source_type = 'study_session.completed'
      and coalesce(x.source_resource_id, '') like 'apt-practice:%'
    )
    and (
      p_category = 'overall'
      or p_category = case
        when x.source_type = 'article.completed'
          and x.reward_rule_key = 'topic.first_completion' then
          case
            when x.source_resource_id like 'cs.algorithms.%' then 'algorithms'
            when x.source_resource_id like 'aptitude.%' then 'aptitude'
            when x.source_resource_id is not null then 'documentation'
          end
        when x.reward_rule_key in ('roadmap.completed', 'roadmap.milestone_completed')
          then 'roadmaps'
      end
    )
  group by x.user_id
  having sum(x.amount) > 0;
$$;

create function private.leaderboard_capture(
  p_period text, p_start timestamptz, p_end timestamptz, p_category text
) returns void
language plpgsql set search_path = '' as $$
begin
  insert into private.leaderboard_periods(period, starts_at, ends_at, category)
  values (p_period, p_start, p_end, p_category)
  on conflict do nothing;
  if not found then return; end if;

  insert into private.leaderboard_entries(period, starts_at, category, user_id, score, rank)
  select p_period, p_start, p_category, s.user_id, s.score,
    rank() over (order by s.score desc)
  from private.leaderboard_scores(p_start, p_end, p_category) s
  join public.profiles p on p.id = s.user_id
  where exists (
    select 1 from private.leaderboard_memberships m
    where m.user_id = s.user_id and m.joined_at < p_end and (m.left_at is null or m.left_at >= p_end)
  );
end;
$$;

create function public.service_leaderboard_read(
  p_period text, p_category text, p_query text, p_page integer,
  p_viewer uuid default null, p_archive date default null, p_version text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_now timestamptz := statement_timestamp();
  v_start timestamptz := '-infinity';
  v_end timestamptz := v_now;
  v_previous timestamptz;
  v_cadence text;
  v_step interval;
  v_captured timestamptz;
begin
  if p_period is null or p_period not in ('weekly', 'monthly', 'all-time')
    or p_category is null or p_category not in ('overall', 'documentation', 'algorithms', 'aptitude', 'roadmaps')
    or p_page is null or p_page not between 1 and 5000
    or p_query is null or char_length(p_query) > 80
    or (p_archive is not null and p_period = 'all-time')
    then raise exception using errcode = '22023', message = 'Invalid leaderboard filters';
  end if;

  if p_period <> 'all-time' then
    v_cadence := case when p_period = 'weekly' then 'week' else 'month' end;
    v_step := case when p_period = 'weekly' then interval '7 days' else interval '1 month' end;
    v_start := date_trunc(v_cadence, v_now at time zone 'UTC') at time zone 'UTC';
    if p_archive is not null then
      if p_archive < (v_start at time zone 'UTC')::date - 366
        or p_archive >= (v_start at time zone 'UTC')::date
        or date_trunc(v_cadence, p_archive::timestamp)::date <> p_archive
        then raise exception using errcode = '22023', message = 'Invalid archive period';
      end if;
      v_start := p_archive::timestamp at time zone 'UTC';
    end if;
    v_end := ((v_start at time zone 'UTC') + v_step) at time zone 'UTC';
    v_previous := ((v_start at time zone 'UTC') - v_step) at time zone 'UTC';
    if p_archive is not null then
      perform private.leaderboard_capture(p_period, v_start, v_end, p_category);
      select captured_at into v_captured from private.leaderboard_periods
      where period = p_period and starts_at = v_start and category = p_category;
    end if;
    if v_previous >= (date_trunc(v_cadence, v_now at time zone 'UTC') at time zone 'UTC') - interval '366 days' then
      perform private.leaderboard_capture(p_period, v_previous, v_start, p_category);
    end if;
  end if;

  return (
    with scores as (
      select s.user_id, s.score, null::bigint as fixed_rank
      from private.leaderboard_scores(v_start, least(v_end, v_now), p_category) s
      where p_archive is null
      union all
      select s.user_id, s.score, s.rank
      from private.leaderboard_entries s
      where p_archive is not null and s.period = p_period and s.starts_at = v_start and s.category = p_category
    ), ranked as (
      select p.avatar_public_id as public_id, s.user_id, s.score,
        p.display_name,
        case when u.public_profile_enabled then p.username end as username,
        case when u.public_show_level then u.current_level end as level,
        case when u.public_show_rank then u.current_rank_key end as rank_key,
        prior.rank as prior_rank,
        coalesce(s.fixed_rank, rank() over (order by s.score desc)) as rank,
        row_number() over (order by s.score desc, p.avatar_public_id) as position
      from scores s join public.profiles p on p.id = s.user_id
      join public.user_progression u on u.user_id = s.user_id
      left join private.leaderboard_entries prior
        on prior.period = p_period and prior.starts_at = v_previous
        and prior.category = p_category and prior.user_id = s.user_id
        and u.leaderboard_joined_at < v_start
      where u.leaderboard_joined_at is not null
        and (p_archive is null or u.leaderboard_joined_at < v_end)
    ), presented as (
      select r.*, jsonb_build_object(
        'id', public_id, 'name', display_name, 'username', username,
        'level', level, 'rankKey', rank_key,
        'rank', rank, 'xp', score::text, 'change', prior_rank - rank,
        'isViewer', coalesce(user_id = p_viewer, false)
      ) as entry from ranked r
    ), matches as (
      select * from presented
      where p_query = '' or strpos(lower(display_name), lower(p_query)) > 0
        or strpos(lower(username), nullif(lower(ltrim(p_query, '@')), '')) > 0
    ), counts as (
      select (select count(*) from matches) as matched,
        count(*) as total, md5(coalesce(string_agg(
          public_id::text || ':' || score::text || ':' || rank::text,
          ',' order by position
        ), '')) as version
      from ranked
    ), paging as (
      select *, case when p_version is not null and p_version <> version then 1
        else greatest(1, least(p_page, ceil(matched / 20.0)::integer)) end as page
      from counts
    ), me as (
      select * from presented where user_id = p_viewer
    )
    select jsonb_build_object(
      'start', case when p_period <> 'all-time' then v_start end,
      'end', case when p_period <> 'all-time' then v_end end,
      'asOf', coalesce(v_captured, v_now), 'version', paging.version,
      'page', paging.page, 'matched', paging.matched, 'total', paging.total,
      'joined', exists(select 1 from public.user_progression where user_id = p_viewer and leaderboard_joined_at is not null),
      'rows', coalesce((select jsonb_agg(entry order by position) from
        (select entry, position from matches order by position limit 20 offset ((paging.page - 1) * 20)) slice), '[]'::jsonb),
      'podium', coalesce((select jsonb_agg(entry order by position) from presented where position <= 3), '[]'::jsonb),
      'me', (select entry from me),
      'myPage', (select ((position - 1) / 20) + 1 from me),
      'nearby', coalesce((select jsonb_agg(p.entry order by p.position)
        from presented p, me where p.position between me.position - 2 and me.position + 2), '[]'::jsonb),
      'nextXp', (select (min(p.score) - me.score + 1)::text from me join presented p on p.score > me.score group by me.score),
      'previousRank', (select prior_rank from me)
    ) from paging
  );
end;
$$;

create function public.service_leaderboard_history(p_viewer uuid, p_period text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_start timestamptz;
  v_end timestamptz;
  v_step interval;
begin
  if p_viewer is null or p_period is null or p_period not in ('weekly', 'monthly') then
    raise exception using errcode = '22023', message = 'Invalid ranking history request';
  end if;
  v_step := case when p_period = 'weekly' then interval '7 days' else interval '1 month' end;
  v_end := date_trunc(case when p_period = 'weekly' then 'week' else 'month' end,
    statement_timestamp() at time zone 'UTC') at time zone 'UTC';
  for i in 1..6 loop
    v_start := ((v_end at time zone 'UTC') - v_step) at time zone 'UTC';
    if exists (
      select 1 from private.leaderboard_memberships m
      where m.user_id = p_viewer and m.joined_at < v_end and (m.left_at is null or m.left_at >= v_end)
    ) then
      perform private.leaderboard_capture(p_period, v_start, v_end, 'overall');
    end if;
    v_end := v_start;
  end loop;
  return coalesce((
    select jsonb_agg(jsonb_build_object('start', starts_at, 'rank', rank, 'xp', score::text) order by starts_at desc)
    from (select starts_at, rank, score from private.leaderboard_entries
      where user_id = p_viewer and period = p_period and category = 'overall'
      order by starts_at desc limit 6) recent
  ), '[]'::jsonb);
end;
$$;

create function public.leaderboard_set_participation(p_joined boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null or coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then
    raise exception using errcode = '42501', message = 'Verified session required';
  end if;
  if p_joined is null then raise exception using errcode = '22023', message = 'Missing participation preference'; end if;
  insert into public.user_progression(user_id, leaderboard_joined_at)
    values (v_user, case when p_joined then statement_timestamp() end)
    on conflict (user_id) do update set leaderboard_joined_at =
      case when p_joined then coalesce(public.user_progression.leaderboard_joined_at, statement_timestamp()) end;
  return p_joined;
end;
$$;

revoke all on function private.leaderboard_scores(timestamptz, timestamptz, text) from public, anon, authenticated;
revoke all on function private.leaderboard_capture(text, timestamptz, timestamptz, text) from public, anon, authenticated;
revoke all on function public.service_leaderboard_read(text, text, text, integer, uuid, date, text) from public, anon, authenticated;
revoke all on function public.service_leaderboard_history(uuid, text) from public, anon, authenticated;
revoke all on function public.leaderboard_set_participation(boolean) from public, anon;
grant execute on function public.service_leaderboard_read(text, text, text, integer, uuid, date, text) to service_role;
grant execute on function public.service_leaderboard_history(uuid, text) to service_role;
grant execute on function public.leaderboard_set_participation(boolean) to authenticated;
