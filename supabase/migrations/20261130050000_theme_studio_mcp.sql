-- Phase 16: Theme Studio MCP — theme revisions, change proposals, connection appearance policies, audit events & realtime synchronization.

create table if not exists public.theme_revisions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  theme_id uuid null,
  target_key text not null,
  revision bigint not null,
  parent_revision bigint null,
  configuration jsonb not null,
  change_summary text not null default '',
  source text not null,
  connection_id text null,
  actor_user_id uuid null references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint theme_revisions_source_check check (
    source in (
      'manual_editor',
      'mcp_client',
      'theme_import',
      'revision_restore',
      'system_migration'
    )
  ),
  constraint theme_revisions_target_key_check check (
    char_length(target_key) between 1 and 120
  ),
  constraint theme_revisions_summary_len check (
    char_length(change_summary) <= 240
  ),
  constraint theme_revisions_configuration_check check (
    jsonb_typeof(configuration) = 'object'
    and pg_column_size(configuration) <= 65536
  ),
  constraint theme_revisions_revision_check check (revision >= 1),
  constraint theme_revisions_theme_fk
    foreign key (theme_id, user_id)
    references public.user_themes (id, user_id)
    on delete set null (theme_id)
);

create index if not exists theme_revisions_user_created_idx
  on public.theme_revisions (user_id, created_at desc);

create index if not exists theme_revisions_target_rev_idx
  on public.theme_revisions (user_id, target_key, revision desc);

create table if not exists public.theme_change_proposals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  grant_id uuid null,
  client_id text not null,
  client_name text not null default '',
  target_theme_id uuid null,
  operation text not null,
  base_revision bigint not null,
  changes jsonb not null,
  candidate_configuration jsonb not null,
  candidate_preferences jsonb null,
  change_digest text not null,
  validation_result jsonb not null,
  status text not null default 'pending',
  idempotency_key text null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  approved_at timestamptz null,
  applied_at timestamptz null,
  rejected_at timestamptz null,
  constraint theme_proposals_status_check check (
    status in (
      'preview',
      'pending',
      'approved',
      'rejected',
      'expired',
      'conflicted',
      'applied',
      'failed'
    )
  ),
  constraint theme_proposals_digest_len check (char_length(change_digest) = 64),
  constraint theme_proposals_changes_array check (jsonb_typeof(changes) = 'array'),
  constraint theme_proposals_config_check check (
    jsonb_typeof(candidate_configuration) = 'object'
    and pg_column_size(candidate_configuration) <= 65536
  ),
  constraint theme_proposals_expiry_chk check (expires_at > created_at)
);

create index if not exists theme_proposals_user_status_idx
  on public.theme_change_proposals (user_id, status, created_at desc);

create index if not exists theme_proposals_client_pending_idx
  on public.theme_change_proposals (user_id, client_id, status)
  where status = 'pending';

create table if not exists public.mcp_appearance_policies (
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null,
  policy_mode text not null default 'review_required',
  allow_theme_creation boolean not null default true,
  allow_font_changes boolean not null default true,
  allow_workspace_changes boolean not null default true,
  allow_delete boolean not null default false,
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, client_id),
  constraint mcp_appearance_policy_mode_check check (
    policy_mode in ('read_only', 'preview_only', 'review_required', 'auto_low_risk')
  ),
  constraint mcp_appearance_policy_client_len check (
    char_length(client_id) between 1 and 200
  )
);

create or replace trigger mcp_appearance_policies_set_updated_at
  before update on public.mcp_appearance_policies
  for each row
  execute function private.set_updated_at();

-- Enable & force RLS on Phase 16 tables with mandatory browser AAL2 MFA enforcement.
alter table public.theme_revisions enable row level security;
alter table public.theme_revisions force row level security;

alter table public.theme_change_proposals enable row level security;
alter table public.theme_change_proposals force row level security;

alter table public.mcp_appearance_policies enable row level security;
alter table public.mcp_appearance_policies force row level security;

create policy theme_revisions_mfa_aal_restrictive on public.theme_revisions
  as restrictive for all to authenticated
  using ((select private.mfa_assurance_satisfied()))
  with check ((select private.mfa_assurance_satisfied()));

create policy theme_change_proposals_mfa_aal_restrictive on public.theme_change_proposals
  as restrictive for all to authenticated
  using ((select private.mfa_assurance_satisfied()))
  with check ((select private.mfa_assurance_satisfied()));

create policy mcp_appearance_policies_mfa_aal_restrictive on public.mcp_appearance_policies
  as restrictive for all to authenticated
  using ((select private.mfa_assurance_satisfied()))
  with check ((select private.mfa_assurance_satisfied()));

-- Owner policies: users can view their own revisions, proposals, and appearance policies at AAL2.
-- Note: theme_revisions rows are append-only (no client update/delete), and proposal approval commits via server logic.
create policy theme_revisions_owner_select on public.theme_revisions
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy theme_revisions_owner_insert on public.theme_revisions
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy theme_change_proposals_owner_select on public.theme_change_proposals
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy theme_change_proposals_owner_update on public.theme_change_proposals
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy mcp_appearance_policies_owner_select on public.mcp_appearance_policies
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy mcp_appearance_policies_owner_upsert on public.mcp_appearance_policies
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Extend security_events_type_check with Phase 16 Theme Studio MCP events.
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
      'avatar.backfilled',
      'mcp.authorization.requested',
      'mcp.authorization.approved',
      'mcp.authorization.denied',
      'mcp.authorization.revoked',
      'mcp.authorization.revoked_all',
      'mcp.preferences.updated',
      'mcp.scope.denied',
      'mcp.operation.approved',
      'mcp.operation.executed',
      'mcp.rate_limit.exceeded',
      'theme.preview.created',
      'theme.proposal.submitted',
      'theme.proposal.approved',
      'theme.proposal.rejected',
      'theme.proposal.expired',
      'theme.applied',
      'theme.revision.created',
      'theme.revision.restored',
      'theme.deleted',
      'mcp.appearance_policy.updated'
    )
  );

-- Enable authorized realtime broadcast on user_appearance_preferences.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'user_appearance_preferences'
    ) then
      alter publication supabase_realtime add table public.user_appearance_preferences;
    end if;
  end if;
end $$;
