import type { Database, Json } from "@rabit/database"
import {
  mapPreferenceRow,
  mapProposalRow,
  mapRevisionRow,
  mapThemeRow,
  McpPolicyError,
  type ConnectionAppearancePolicy,
  type CreateProposalInput,
  type DirectApplyInput,
  type ThemeStudioDataAdapter,
} from "@rabit/mcp-core"
import type { AppearancePolicyMode, ProposalStatus } from "@rabit/theme"
import type { SupabaseClient } from "@supabase/supabase-js"

const DEFAULT_POLICY: ConnectionAppearancePolicy = {
  policyMode: "review_required",
  allowThemeCreation: true,
  allowFontChanges: true,
  allowWorkspaceChanges: true,
  allowDelete: false,
}

async function nextGlobalRevisionForUser(
  admin: SupabaseClient<Database>,
  userId: string,
): Promise<number> {
  const { data } = await admin
    .from("theme_revisions")
    .select("revision")
    .eq("user_id", userId)
    .order("revision", { ascending: false })
    .limit(1)
    .maybeSingle()
  return (data?.revision ?? 0) + 1
}

export function createSupabaseThemeAdapter(
  admin: SupabaseClient<Database> | null,
): ThemeStudioDataAdapter {
  return {
    isConfigured: () => Boolean(admin),

    async listUserThemes(userId: string) {
      if (!admin) return []
      const { data, error } = await admin
        .from("user_themes")
        .select("*")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false })
        .limit(100)
      if (error || !data) return []
      return data.map(mapThemeRow)
    },

    async getUserTheme(userId: string, themeId: string) {
      if (!admin) return null
      const { data, error } = await admin
        .from("user_themes")
        .select("*")
        .eq("user_id", userId)
        .eq("id", themeId)
        .maybeSingle()
      if (error || !data) return null
      return mapThemeRow(data)
    },

    async listFavoriteThemeKeys(userId: string) {
      if (!admin) return { builtin: [], custom: [] }
      const { data, error } = await admin
        .from("user_theme_favorites")
        .select("theme_kind, builtin_theme_key, custom_theme_id")
        .eq("user_id", userId)
      if (error || !data) return { builtin: [], custom: [] }
      const builtin: string[] = []
      const custom: string[] = []
      for (const row of data) {
        if (row.theme_kind === "builtin" && row.builtin_theme_key) {
          builtin.push(row.builtin_theme_key)
        } else if (row.theme_kind === "custom" && row.custom_theme_id) {
          custom.push(row.custom_theme_id)
        }
      }
      return { builtin, custom }
    },

    async getAppearancePreferences(userId: string) {
      if (!admin) return null
      const { data, error } = await admin
        .from("user_appearance_preferences")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle()
      if (error || !data) return null
      return mapPreferenceRow(data)
    },

    async getConnectionPolicy(userId: string, clientId: string) {
      if (!admin) return DEFAULT_POLICY
      const { data, error } = await admin
        .from("mcp_appearance_policies")
        .select(
          "policy_mode, allow_theme_creation, allow_font_changes, allow_workspace_changes, allow_delete",
        )
        .eq("user_id", userId)
        .eq("client_id", clientId)
        .maybeSingle()
      if (error || !data) return DEFAULT_POLICY
      return {
        policyMode: data.policy_mode as AppearancePolicyMode,
        allowThemeCreation: data.allow_theme_creation,
        allowFontChanges: data.allow_font_changes,
        allowWorkspaceChanges: data.allow_workspace_changes,
        allowDelete: data.allow_delete,
      }
    },

    async countPendingProposals(userId: string, clientId: string) {
      if (!admin) return 0
      const { count } = await admin
        .from("theme_change_proposals")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("client_id", clientId)
        .eq("status", "pending")
        .gt("expires_at", new Date().toISOString())
      return count ?? 0
    },

    async createProposal(input: CreateProposalInput) {
      if (!admin) {
        throw new McpPolicyError(
          "SERVICE_UNAVAILABLE",
          "Theme Studio cloud database is unavailable.",
          503,
        )
      }

      if (input.idempotencyKey) {
        const { data: existing } = await admin
          .from("theme_change_proposals")
          .select("*")
          .eq("user_id", input.userId)
          .eq("client_id", input.clientId)
          .eq("idempotency_key", input.idempotencyKey)
          .maybeSingle()
        if (existing) {
          return mapProposalRow(existing)
        }
      }

      const { data, error } = await admin
        .from("theme_change_proposals")
        .insert({
          user_id: input.userId,
          grant_id: input.grantId,
          client_id: input.clientId,
          client_name: input.clientName,
          target_theme_id: input.targetThemeId,
          operation: input.operation,
          base_revision: input.baseRevision,
          changes: input.changes as unknown as Json,
          candidate_configuration:
            input.candidateConfiguration as unknown as Json,
          candidate_preferences: (input.candidatePreferences ??
            null) as unknown as Json | null,
          change_digest: input.changeDigest,
          validation_result: input.validation as unknown as Json,
          status: input.status,
          idempotency_key: input.idempotencyKey ?? null,
          expires_at: input.expiresAt,
        })
        .select("*")
        .single()

      if (error || !data) {
        throw new McpPolicyError(
          "STORAGE_ERROR",
          `Failed to persist theme proposal: ${error?.message ?? "unknown error"}`,
          500,
        )
      }

      if (input.status === "pending") {
        void admin.rpc("service_record_security_event", {
          p_user_id: input.userId,
          p_event_type: "theme.proposal.created",
          p_outcome: "success",
          p_metadata: {
            proposalId: data.id,
            clientId: input.clientId,
            operation: input.operation,
          },
        })
      }

      return mapProposalRow(data)
    },

    async getProposal(userId: string, proposalId: string) {
      if (!admin) return null
      const { data, error } = await admin
        .from("theme_change_proposals")
        .select("*")
        .eq("user_id", userId)
        .eq("id", proposalId)
        .maybeSingle()
      if (error || !data) return null
      return mapProposalRow(data)
    },

    async listProposals(userId: string, status?: ProposalStatus) {
      if (!admin) return []
      let query = admin
        .from("theme_change_proposals")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50)
      if (status) {
        query = query.eq("status", status)
      }
      const { data, error } = await query
      if (error || !data) return []
      return data.map(mapProposalRow)
    },

    async applyDirectChange(input: DirectApplyInput) {
      if (!admin) {
        throw new McpPolicyError(
          "SERVICE_UNAVAILABLE",
          "Theme Studio cloud database is unavailable.",
          503,
        )
      }
      const now = new Date().toISOString()
      let resolvedThemeId = input.targetThemeId
      let newRevision = input.baseRevision + 1

      if (input.operation === "create_theme") {
        const { data: created, error } = await admin
          .from("user_themes")
          .insert({
            user_id: input.userId,
            name: input.candidateConfiguration.name,
            base_theme: input.candidateConfiguration.baseTheme,
            schema_version: input.candidateConfiguration.version ?? 1,
            configuration: input.candidateConfiguration as unknown as Json,
            revision: 1,
            updated_at: now,
          })
          .select("*")
          .single()
        if (error || !created) {
          throw new McpPolicyError(
            "STORAGE_ERROR",
            `Unable to create custom theme: ${error?.message ?? "unknown"}`,
            500,
          )
        }
        resolvedThemeId = created.id
        newRevision = created.revision
      } else if (
        resolvedThemeId &&
        input.operation !== "apply_theme" &&
        input.operation !== "set_appearance_mode"
      ) {
        const { data: updated, error } = await admin
          .from("user_themes")
          .update({
            name: input.candidateConfiguration.name,
            base_theme: input.candidateConfiguration.baseTheme,
            configuration: input.candidateConfiguration as unknown as Json,
            revision: input.baseRevision + 1,
            updated_at: now,
          })
          .eq("id", resolvedThemeId)
          .eq("user_id", input.userId)
          .eq("revision", input.baseRevision)
          .select("*")
          .maybeSingle()
        if (error || !updated) {
          throw new McpPolicyError(
            "CONFLICT",
            "Theme revision changed concurrently; fetch latest revision and retry.",
            409,
          )
        }
        newRevision = updated.revision
      } else if (
        !resolvedThemeId &&
        !input.candidatePreferences &&
        input.operation !== "apply_theme" &&
        input.operation !== "set_appearance_mode"
      ) {
        // Fork built-in target into a custom theme on low-risk direct edit
        const { data: forked, error } = await admin
          .from("user_themes")
          .insert({
            user_id: input.userId,
            name: input.candidateConfiguration.name,
            base_theme: input.candidateConfiguration.baseTheme,
            schema_version: input.candidateConfiguration.version ?? 1,
            configuration: input.candidateConfiguration as unknown as Json,
            revision: 1,
            updated_at: now,
          })
          .select("*")
          .single()
        if (error || !forked) {
          throw new McpPolicyError(
            "STORAGE_ERROR",
            `Unable to create custom theme variant: ${error?.message ?? "unknown"}`,
            500,
          )
        }
        resolvedThemeId = forked.id
      }

      if (input.candidatePreferences) {
        const { data: currentPref } = await admin
          .from("user_appearance_preferences")
          .select("revision")
          .eq("user_id", input.userId)
          .maybeSingle()

        const nextPrefRevision = (currentPref?.revision ?? 0) + 1
        const prefPayload = {
          user_id: input.userId,
          appearance_mode: input.candidatePreferences.appearanceMode,
          active_custom_theme_id:
            input.candidatePreferences.activeCustomThemeId ??
            (input.operation === "create_theme" ? resolvedThemeId : null),
          builtin_theme_key: input.candidatePreferences.builtinThemeKey,
          system_light_theme_key:
            input.candidatePreferences.systemLightThemeKey,
          system_dark_theme_key: input.candidatePreferences.systemDarkThemeKey,
          interface_font_key: input.candidatePreferences.interfaceFontKey,
          reading_font_key: input.candidatePreferences.readingFontKey,
          code_font_key: input.candidatePreferences.codeFontKey,
          density: input.candidatePreferences.density,
          revision: nextPrefRevision,
          updated_at: now,
        }
        const { error: prefErr } = await admin
          .from("user_appearance_preferences")
          .upsert(prefPayload, { onConflict: "user_id" })
        if (prefErr) {
          throw new McpPolicyError(
            "STORAGE_ERROR",
            `Unable to update workspace preferences: ${prefErr.message}`,
            500,
          )
        }
        newRevision = Math.max(newRevision, nextPrefRevision)
      }

      const revisionNumber = await nextGlobalRevisionForUser(
        admin,
        input.userId,
      )
      const targetKey = resolvedThemeId
        ? `custom:${resolvedThemeId}`
        : `builtin:${input.candidateConfiguration.baseTheme}`

      await admin.from("theme_revisions").insert({
        user_id: input.userId,
        theme_id: resolvedThemeId,
        target_key: targetKey,
        revision: revisionNumber,
        parent_revision: input.baseRevision,
        configuration: input.candidateConfiguration as unknown as Json,
        change_summary: input.summary,
        source: "mcp_client",
        connection_id: input.grantId,
        actor_user_id: input.userId,
      })

      return {
        newRevision,
        themeId: resolvedThemeId,
      }
    },

    async listRevisions(userId: string, options = {}) {
      if (!admin) return { revisions: [], total: 0 }
      const limit = options.limit ?? 20
      const offset = options.offset ?? 0
      let query = admin
        .from("theme_revisions")
        .select("*", { count: "exact" })
        .eq("user_id", userId)
        .order("revision", { ascending: false })
        .range(offset, offset + limit - 1)
      if (options.themeId) {
        query = query.eq("theme_id", options.themeId)
      }
      const { data, count, error } = await query
      if (error || !data) return { revisions: [], total: 0 }
      return {
        revisions: data.map(mapRevisionRow),
        total: count ?? data.length,
      }
    },

    async getRevision(userId: string, revisionIdOrNumber: string | number) {
      if (!admin) return null
      const query = admin
        .from("theme_revisions")
        .select("*")
        .eq("user_id", userId)
      const { data, error } =
        typeof revisionIdOrNumber === "number" ||
        /^\d+$/.test(revisionIdOrNumber)
          ? await query
              .eq("revision", Number(revisionIdOrNumber))
              .limit(1)
              .maybeSingle()
          : await query.eq("id", revisionIdOrNumber).maybeSingle()
      if (error || !data) return null
      return mapRevisionRow(data)
    },
  }
}
