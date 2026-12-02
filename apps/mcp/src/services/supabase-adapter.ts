import type { Database, Json } from "@rabit/database"
import type {
  AccountDataAdapter,
  AccountProfileSummary,
  ActiveThemeSummary,
  LearningMcpAdapter,
  RateLimitStore,
  ThemeStudioDataAdapter,
  UserThemeSummary,
  WorkspaceMcpAdapter,
} from "@rabit/mcp-core"
import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import type { GrantLookupFn } from "../auth/token-verifier"
import { createSupabaseLearningAdapter } from "./progression-adapter"
import { createSupabaseThemeAdapter } from "./theme-adapter"
import { createSupabaseWorkspaceAdapter } from "./workspace-adapter"

export type SupabaseMcpBridge = {
  account: AccountDataAdapter
  themes: ThemeStudioDataAdapter
  workspace: WorkspaceMcpAdapter
  learning: LearningMcpAdapter
  lookupGrant: GrantLookupFn
  rateLimitStore?: RateLimitStore
  recordSecurityEvent: (params: {
    userId?: string | null
    eventType:
      | "mcp.authorization.requested"
      | "mcp.authorization.approved"
      | "mcp.authorization.denied"
      | "mcp.authorization.revoked"
      | "mcp.scope.denied"
      | "mcp.operation.approved"
      | "mcp.operation.executed"
      | "mcp.rate_limit.exceeded"
      | "theme.proposal.created"
      | "theme.proposal.approved"
      | "theme.proposal.rejected"
      | "theme.applied"
      | "theme.revision.restored"
      | "mcp.appearance_policy.updated"
    outcome: "success" | "failure" | "denied"
    requestId?: string
    metadata?: Record<string, Json | undefined>
  }) => Promise<void>
  recordRequestEvent: (params: {
    userId?: string | null
    grantId?: string | null
    clientId?: string | null
    clientName?: string | null
    capabilityName: string
    capabilityType: "tool" | "resource" | "prompt"
    outcome: "success" | "error" | "denied" | "timeout" | "cancelled"
    authOutcome:
      | "allowed"
      | "public"
      | "unauthenticated"
      | "scope_denied"
      | "grant_revoked"
    errorCode?: string | null
    durationMs: number
    requestId: string
    transport: "http" | "stdio" | "console"
  }) => Promise<void>
}

export function createSupabaseMcpBridge(options: {
  supabaseUrl: string | null
  supabaseSecretKey: string | null
}): SupabaseMcpBridge {
  const admin: SupabaseClient<Database> | null =
    options.supabaseUrl && options.supabaseSecretKey
      ? createClient<Database>(options.supabaseUrl, options.supabaseSecretKey, {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
          },
        })
      : null

  const account: AccountDataAdapter = {
    isConfigured: () => Boolean(admin),

    async getProfile(userId: string): Promise<AccountProfileSummary | null> {
      if (!admin) return null
      const { data, error } = await admin
        .from("profiles")
        .select(
          "username, display_name, bio, experience, avatar_public_id, avatar_version",
        )
        .eq("id", userId)
        .maybeSingle()

      if (error || !data) return null
      return {
        username: data.username,
        displayName: data.display_name,
        bio: data.bio,
        experience: data.experience,
        avatarPublicId: data.avatar_public_id,
        avatarVersion: data.avatar_version,
      }
    },

    async listThemes(userId: string): Promise<readonly UserThemeSummary[]> {
      if (!admin) return []
      const { data, error } = await admin
        .from("user_themes")
        .select("id, name, base_theme, revision, updated_at")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false })
        .limit(50)

      if (error || !data) return []
      return data.map((row) => ({
        id: row.id,
        name: row.name,
        baseTheme: row.base_theme,
        revision: row.revision,
        updatedAt: row.updated_at,
      }))
    },

    async getActiveTheme(userId: string): Promise<ActiveThemeSummary | null> {
      if (!admin) return null
      const { data, error } = await admin
        .from("user_appearance_preferences")
        .select(
          "appearance_mode, active_custom_theme_id, builtin_theme_key, system_light_theme_key, system_dark_theme_key, interface_font_key, reading_font_key, code_font_key, density, revision",
        )
        .eq("user_id", userId)
        .maybeSingle()

      if (error || !data) return null
      return {
        appearanceMode: data.appearance_mode,
        activeCustomThemeId: data.active_custom_theme_id,
        builtinThemeKey: data.builtin_theme_key,
        systemLightThemeKey: data.system_light_theme_key,
        systemDarkThemeKey: data.system_dark_theme_key,
        interfaceFontKey: data.interface_font_key,
        readingFontKey: data.reading_font_key,
        codeFontKey: data.code_font_key,
        density: data.density,
        revision: data.revision,
      }
    },
  }

  const lookupGrant: GrantLookupFn = async (userId, clientId) => {
    if (!admin) return null
    const { data, error } = await admin.rpc("service_get_mcp_grant", {
      p_user_id: userId,
      p_client_id: clientId,
    })
    const row = data?.[0]
    if (error || !row) return null
    return {
      grantId: row.grant_id,
      scopes: row.granted_scopes ?? [],
      revokedAt: row.revoked_at,
    }
  }

  const rateLimitStore: RateLimitStore | undefined = admin
    ? async (bucketKey, limit, windowSeconds) => {
        const { data, error } = await admin.rpc("service_check_rate_limit", {
          p_bucket_key: bucketKey,
          p_limit: limit,
          p_window_seconds: windowSeconds,
        })
        const row = data?.[0]
        if (error || !row) {
          return { allowed: true, remaining: limit, retryAfterSeconds: 0 }
        }
        return {
          allowed: row.allowed,
          remaining: row.remaining,
          retryAfterSeconds: row.retry_after_seconds,
        }
      }
    : undefined

  const themes = createSupabaseThemeAdapter(admin)
  const workspace = createSupabaseWorkspaceAdapter(admin)
  const learning = createSupabaseLearningAdapter(admin)

  return {
    account,
    themes,
    workspace,
    learning,
    lookupGrant,
    rateLimitStore,
    async recordSecurityEvent(params) {
      if (!admin || !params.userId) return
      try {
        const safeMetadata = Object.fromEntries(
          Object.entries(params.metadata ?? {}).filter(
            ([, v]) => v !== undefined,
          ),
        ) as Json
        await admin.rpc("service_record_security_event", {
          p_user_id: params.userId,
          p_event_type: params.eventType,
          p_outcome: params.outcome,
          p_request_id: params.requestId,
          p_metadata: safeMetadata,
        })
      } catch {
        // Non-blocking audit event
      }
    },
    async recordRequestEvent(params) {
      if (!admin || !params.userId) return
      try {
        await admin.rpc("service_record_mcp_request_event", {
          p_user_id: params.userId,
          p_grant_id: params.grantId ?? undefined,
          p_client_id: params.clientId ?? "unknown",
          p_client_name: params.clientName ?? "",
          p_capability_name: params.capabilityName,
          p_capability_type: params.capabilityType,
          p_outcome: params.outcome,
          p_auth_outcome: params.authOutcome,
          p_error_code: params.errorCode ?? undefined,
          p_duration_ms: params.durationMs,
          p_request_id: params.requestId,
          p_transport: params.transport,
        })
      } catch {
        // Non-blocking telemetry event
      }
    },
  }
}
