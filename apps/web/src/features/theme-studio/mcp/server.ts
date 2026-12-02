import "server-only"

import type { Json } from "@rabit/database"
import {
  mapPreferenceRow,
  mapProposalRow,
  mapRevisionRow,
  mapThemeRow,
} from "@rabit/mcp-core"
import {
  computeProposalDigest,
  preset,
  validateThemeStrict,
  type CloudAppearanceSnapshot,
  type RabitTheme,
  type RevisionSource,
  type ThemeChangeProposal,
} from "@rabit/theme"
import { recordSecurityEvent } from "@/features/identity/identity.server"
import { listAuthorizedConnections } from "@/features/mcp/mcp.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type {
  ProposalMutationOutcome,
  RevisionRestoreOutcome,
  ThemeMcpConnectionEntry,
  ThemeMcpOverviewPayload,
  UpdateAppearancePolicyInput,
} from "./contracts"

async function getNextRevisionNumber(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
): Promise<number> {
  const { data } = await supabase
    .from("theme_revisions")
    .select("revision")
    .eq("user_id", userId)
    .order("revision", { ascending: false })
    .limit(1)
    .maybeSingle()
  return (data?.revision ?? 0) + 1
}

export async function recordThemeRevisionServer(params: {
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>
  userId: string
  themeId: string | null
  targetKey: string
  parentRevision: number | null
  configuration: RabitTheme
  changeSummary: string
  source: RevisionSource
  connectionId?: string | null
}) {
  const revision = await getNextRevisionNumber(params.supabase, params.userId)
  const { data, error } = await params.supabase
    .from("theme_revisions")
    .insert({
      user_id: params.userId,
      theme_id: params.themeId,
      target_key: params.targetKey,
      revision,
      parent_revision: params.parentRevision,
      configuration: params.configuration as unknown as Json,
      change_summary: params.changeSummary,
      source: params.source,
      connection_id: params.connectionId ?? null,
      actor_user_id: params.userId,
    })
    .select("*")
    .single()

  if (error || !data) {
    return null
  }
  return mapRevisionRow(data)
}

export async function getThemeMcpOverview(
  userId: string,
): Promise<ThemeMcpOverviewPayload> {
  const supabase = await createSupabaseServerClient()

  const [
    prefRes,
    themesRes,
    proposalsRes,
    revisionsRes,
    policiesRes,
    authorizedConnections,
  ] = await Promise.all([
    supabase
      .from("user_appearance_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("user_themes")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(100),
    supabase
      .from("theme_change_proposals")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(60),
    supabase
      .from("theme_revisions")
      .select("*", { count: "exact" })
      .eq("user_id", userId)
      .order("revision", { ascending: false })
      .limit(40),
    supabase.from("mcp_appearance_policies").select("*").eq("user_id", userId),
    listAuthorizedConnections(userId),
  ])

  const proposals = (proposalsRes.data ?? []).map(mapProposalRow)
  const policyByClient = new Map(
    (policiesRes.data ?? []).map((row) => [row.client_id, row]),
  )

  const pendingByClient = new Map<string, number>()
  for (const p of proposals) {
    if (p.status === "pending") {
      pendingByClient.set(
        p.clientId,
        (pendingByClient.get(p.clientId) ?? 0) + 1,
      )
    }
  }

  const seenClients = new Set<string>()
  const connections: ThemeMcpConnectionEntry[] = []

  for (const conn of authorizedConnections) {
    if (conn.status === "revoked") continue
    const policy = policyByClient.get(conn.clientId)
    seenClients.add(conn.clientId)
    connections.push({
      grantId: conn.id,
      clientId: conn.clientId,
      clientName: conn.clientName,
      grantedScopes: conn.grantedScopes,
      lastUsedAt: conn.lastActivityAt,
      policyMode: (policy?.policy_mode ??
        "review_required") as ThemeMcpConnectionEntry["policyMode"],
      allowThemeCreation: policy?.allow_theme_creation ?? true,
      allowFontChanges: policy?.allow_font_changes ?? true,
      allowWorkspaceChanges: policy?.allow_workspace_changes ?? true,
      allowDelete: policy?.allow_delete ?? false,
      pendingCount: pendingByClient.get(conn.clientId) ?? 0,
    })
  }

  // Include configured policies whose client may exist via historical grants
  for (const [clientId, policy] of policyByClient) {
    if (seenClients.has(clientId)) continue
    connections.push({
      grantId: null,
      clientId,
      clientName: clientId,
      grantedScopes: [],
      lastUsedAt: null,
      policyMode: policy.policy_mode as ThemeMcpConnectionEntry["policyMode"],
      allowThemeCreation: policy.allow_theme_creation,
      allowFontChanges: policy.allow_font_changes,
      allowWorkspaceChanges: policy.allow_workspace_changes,
      allowDelete: policy.allow_delete,
      pendingCount: pendingByClient.get(clientId) ?? 0,
    })
  }

  return {
    activePreferences: mapPreferenceRow(prefRes.data ?? null),
    customThemes: (themesRes.data ?? []).map((row) => {
      const mapped = mapThemeRow(row)
      return {
        id: mapped.id,
        name: mapped.name,
        baseTheme: mapped.baseTheme,
        revision: mapped.revision,
        updatedAt: mapped.updatedAt,
      }
    }),
    connections,
    proposals,
    revisions: (revisionsRes.data ?? []).map(mapRevisionRow),
    totalRevisions: revisionsRes.count ?? revisionsRes.data?.length ?? 0,
    pendingCount: proposals.filter((p) => p.status === "pending").length,
  }
}

export async function updateAppearancePolicyServer(
  userId: string,
  input: UpdateAppearancePolicyInput,
) {
  const supabase = await createSupabaseServerClient()
  const now = new Date().toISOString()

  const { data: existing } = await supabase
    .from("mcp_appearance_policies")
    .select("revision")
    .eq("user_id", userId)
    .eq("client_id", input.clientId)
    .maybeSingle()

  const nextRevision = (existing?.revision ?? 0) + 1
  const { data, error } = await supabase
    .from("mcp_appearance_policies")
    .upsert(
      {
        user_id: userId,
        client_id: input.clientId,
        policy_mode: input.policyMode,
        allow_theme_creation: input.allowThemeCreation,
        allow_font_changes: input.allowFontChanges,
        allow_workspace_changes: input.allowWorkspaceChanges,
        allow_delete: input.allowDelete,
        revision: nextRevision,
        updated_at: now,
      },
      { onConflict: "user_id,client_id" },
    )
    .select("*")
    .single()

  if (error || !data) {
    return null
  }

  await recordSecurityEvent({
    userId,
    eventType: "mcp.appearance_policy.updated",
    outcome: "success",
    metadata: {
      clientId: input.clientId,
      policyMode: input.policyMode,
      allowDelete: input.allowDelete,
    },
  })

  return {
    clientId: data.client_id,
    policyMode: data.policy_mode as ThemeMcpConnectionEntry["policyMode"],
    allowThemeCreation: data.allow_theme_creation,
    allowFontChanges: data.allow_font_changes,
    allowWorkspaceChanges: data.allow_workspace_changes,
    allowDelete: data.allow_delete,
    revision: data.revision,
    updatedAt: data.updated_at,
  }
}

async function applyCandidatePreferences(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  userId: string,
  candidatePreferences: CloudAppearanceSnapshot,
  now: string,
): Promise<CloudAppearanceSnapshot | null> {
  const { data: current } = await supabase
    .from("user_appearance_preferences")
    .select("revision")
    .eq("user_id", userId)
    .maybeSingle()

  const nextRevision = (current?.revision ?? 0) + 1
  const { data, error } = await supabase
    .from("user_appearance_preferences")
    .upsert(
      {
        user_id: userId,
        appearance_mode: candidatePreferences.appearanceMode,
        active_custom_theme_id: candidatePreferences.activeCustomThemeId,
        builtin_theme_key: candidatePreferences.builtinThemeKey,
        system_light_theme_key: candidatePreferences.systemLightThemeKey,
        system_dark_theme_key: candidatePreferences.systemDarkThemeKey,
        interface_font_key: candidatePreferences.interfaceFontKey,
        reading_font_key: candidatePreferences.readingFontKey,
        code_font_key: candidatePreferences.codeFontKey,
        density: candidatePreferences.density,
        revision: nextRevision,
        updated_at: now,
      },
      { onConflict: "user_id" },
    )
    .select("*")
    .single()

  if (error || !data) return null
  return mapPreferenceRow(data)
}

export async function approveAndCommitProposal(
  userId: string,
  proposalId: string,
): Promise<ProposalMutationOutcome> {
  const supabase = await createSupabaseServerClient()
  const { data: row, error } = await supabase
    .from("theme_change_proposals")
    .select("*")
    .eq("id", proposalId)
    .eq("user_id", userId)
    .maybeSingle()

  if (error || !row) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Proposal was not found.",
    }
  }

  const proposal = mapProposalRow(row)
  if (proposal.status === "expired") {
    await supabase
      .from("theme_change_proposals")
      .update({ status: "expired" })
      .eq("id", proposalId)
      .eq("user_id", userId)
      .eq("status", "pending")
    return {
      ok: false,
      status: 409,
      code: "EXPIRED",
      message:
        "Proposal expired before approval. Ask your AI client to regenerate it.",
    }
  }

  if (proposal.status !== "pending") {
    return {
      ok: false,
      status: 409,
      code: "INVALID_STATE",
      message: `Proposal is already ${proposal.status}.`,
    }
  }

  // Verify integrity digest & schema before committing anything
  const expectedDigest = await computeProposalDigest({
    targetThemeId: proposal.targetThemeId,
    operation: proposal.operation,
    baseRevision: proposal.baseRevision,
    changes: proposal.changes,
    candidateConfiguration: proposal.candidateConfiguration,
  })
  if (expectedDigest !== proposal.changeDigest) {
    await supabase
      .from("theme_change_proposals")
      .update({ status: "failed" })
      .eq("id", proposalId)
      .eq("user_id", userId)
      .eq("status", "pending")
    return {
      ok: false,
      status: 422,
      code: "VALIDATION_ERROR",
      message: "Proposal integrity digest check failed.",
    }
  }

  try {
    validateThemeStrict(proposal.candidateConfiguration)
  } catch (err) {
    return {
      ok: false,
      status: 422,
      code: "VALIDATION_ERROR",
      message:
        err instanceof Error ? err.message : "Invalid candidate theme payload.",
    }
  }

  const now = new Date().toISOString()
  let appliedThemeId = proposal.targetThemeId
  let resultingPrefs: CloudAppearanceSnapshot | null = null

  if (
    proposal.operation === "create_theme" ||
    proposal.operation === "duplicate_theme"
  ) {
    const { data: created, error: createErr } = await supabase
      .from("user_themes")
      .insert({
        user_id: userId,
        name: proposal.candidateConfiguration.name,
        base_theme: proposal.candidateConfiguration.baseTheme,
        schema_version: proposal.candidateConfiguration.version ?? 1,
        configuration: proposal.candidateConfiguration as unknown as Json,
        revision: 1,
        updated_at: now,
      })
      .select("*")
      .single()

    if (createErr || !created) {
      return {
        ok: false,
        status: 500,
        code: "STORAGE_ERROR",
        message: "Failed to save proposed custom theme.",
      }
    }
    appliedThemeId = created.id
    if (proposal.candidatePreferences) {
      resultingPrefs = await applyCandidatePreferences(
        supabase,
        userId,
        {
          ...proposal.candidatePreferences,
          activeCustomThemeId: created.id,
        },
        now,
      )
    }
  } else if (proposal.operation === "delete_theme" && proposal.targetThemeId) {
    const { data: currentTheme } = await supabase
      .from("user_themes")
      .select("revision")
      .eq("id", proposal.targetThemeId)
      .eq("user_id", userId)
      .maybeSingle()

    if (!currentTheme || currentTheme.revision !== proposal.baseRevision) {
      await supabase
        .from("theme_change_proposals")
        .update({ status: "conflicted" })
        .eq("id", proposalId)
        .eq("user_id", userId)
        .eq("status", "pending")
      return {
        ok: false,
        status: 409,
        code: "CONFLICT",
        message: "Target theme changed after proposal was created.",
      }
    }

    if (proposal.candidatePreferences) {
      resultingPrefs = await applyCandidatePreferences(
        supabase,
        userId,
        proposal.candidatePreferences,
        now,
      )
    }

    const { error: deleteErr } = await supabase
      .from("user_themes")
      .delete()
      .eq("id", proposal.targetThemeId)
      .eq("user_id", userId)
      .eq("revision", proposal.baseRevision)

    if (deleteErr) {
      return {
        ok: false,
        status: 409,
        code: "CONFLICT",
        message:
          "Unable to delete theme; make sure another theme is active first.",
      }
    }
    appliedThemeId = null
  } else if (
    proposal.targetThemeId &&
    proposal.operation !== "apply_theme" &&
    proposal.operation !== "set_appearance_mode"
  ) {
    const { data: updated, error: updateErr } = await supabase
      .from("user_themes")
      .update({
        name: proposal.candidateConfiguration.name,
        base_theme: proposal.candidateConfiguration.baseTheme,
        configuration: proposal.candidateConfiguration as unknown as Json,
        revision: proposal.baseRevision + 1,
        updated_at: now,
      })
      .eq("id", proposal.targetThemeId)
      .eq("user_id", userId)
      .eq("revision", proposal.baseRevision)
      .select("*")
      .maybeSingle()

    if (updateErr || !updated) {
      await supabase
        .from("theme_change_proposals")
        .update({ status: "conflicted" })
        .eq("id", proposalId)
        .eq("user_id", userId)
        .eq("status", "pending")
      return {
        ok: false,
        status: 409,
        code: "CONFLICT",
        message:
          "Theme changed in another session since this proposal was generated.",
      }
    }
    if (proposal.candidatePreferences) {
      resultingPrefs = await applyCandidatePreferences(
        supabase,
        userId,
        proposal.candidatePreferences,
        now,
      )
    }
  } else if (
    !proposal.targetThemeId &&
    !proposal.candidatePreferences &&
    proposal.operation !== "apply_theme" &&
    proposal.operation !== "set_appearance_mode"
  ) {
    // Built-in theme edited via MCP -> save as custom theme and activate it
    const { data: forked, error: forkErr } = await supabase
      .from("user_themes")
      .insert({
        user_id: userId,
        name: proposal.candidateConfiguration.name,
        base_theme: proposal.candidateConfiguration.baseTheme,
        schema_version: proposal.candidateConfiguration.version ?? 1,
        configuration: proposal.candidateConfiguration as unknown as Json,
        revision: 1,
        updated_at: now,
      })
      .select("*")
      .single()

    if (forkErr || !forked) {
      return {
        ok: false,
        status: 500,
        code: "STORAGE_ERROR",
        message: "Failed to materialize customized theme preset.",
      }
    }
    appliedThemeId = forked.id
    const { data: currentPrefRow } = await supabase
      .from("user_appearance_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle()
    const basePrefs = mapPreferenceRow(currentPrefRow ?? null)
    resultingPrefs = await applyCandidatePreferences(
      supabase,
      userId,
      {
        appearanceMode:
          proposal.candidateConfiguration.appearance === "light"
            ? "light"
            : "dark",
        activeCustomThemeId: forked.id,
        builtinThemeKey: null,
        systemLightThemeKey: basePrefs?.systemLightThemeKey ?? "rabit-white",
        systemDarkThemeKey: basePrefs?.systemDarkThemeKey ?? "rabit-black",
        interfaceFontKey: basePrefs?.interfaceFontKey ?? null,
        readingFontKey: basePrefs?.readingFontKey ?? null,
        codeFontKey: basePrefs?.codeFontKey ?? null,
        density: basePrefs?.density ?? "comfortable",
        revision: basePrefs?.revision ?? 1,
      },
      now,
    )
  } else if (proposal.candidatePreferences) {
    const { data: currentPrefRow } = await supabase
      .from("user_appearance_preferences")
      .select("revision")
      .eq("user_id", userId)
      .maybeSingle()
    if (
      currentPrefRow &&
      currentPrefRow.revision !== proposal.baseRevision &&
      !proposal.targetThemeId
    ) {
      await supabase
        .from("theme_change_proposals")
        .update({ status: "conflicted" })
        .eq("id", proposalId)
        .eq("user_id", userId)
        .eq("status", "pending")
      return {
        ok: false,
        status: 409,
        code: "CONFLICT",
        message:
          "Workspace appearance preferences changed after proposal creation.",
      }
    }
    resultingPrefs = await applyCandidatePreferences(
      supabase,
      userId,
      proposal.candidatePreferences,
      now,
    )
  }

  // Mark proposal atomically as applied (single-use guard)
  const { data: finalizedRow, error: finalizeErr } = await supabase
    .from("theme_change_proposals")
    .update({
      status: "applied",
      approved_at: now,
      applied_at: now,
    })
    .eq("id", proposalId)
    .eq("user_id", userId)
    .eq("status", "pending")
    .select("*")
    .maybeSingle()

  if (finalizeErr || !finalizedRow) {
    return {
      ok: false,
      status: 409,
      code: "INVALID_STATE",
      message: "Proposal was already finalized.",
    }
  }

  const targetKey = appliedThemeId
    ? `custom:${appliedThemeId}`
    : proposal.operation === "delete_theme"
      ? `deleted:${proposal.targetThemeId ?? "unknown"}`
      : `builtin:${proposal.candidateConfiguration.baseTheme}`

  const revisionRecord = await recordThemeRevisionServer({
    supabase,
    userId,
    themeId: appliedThemeId,
    targetKey,
    parentRevision: proposal.baseRevision,
    configuration: proposal.candidateConfiguration,
    changeSummary: `${proposal.operation} (${proposal.changes.length} change${proposal.changes.length === 1 ? "" : "s"}) via ${proposal.clientName || proposal.clientId}`,
    source: "mcp_client",
    connectionId: proposal.grantId,
  })

  await recordSecurityEvent({
    userId,
    eventType: "theme.proposal.approved",
    outcome: "success",
    metadata: {
      proposalId,
      clientId: proposal.clientId,
      operation: proposal.operation,
      revision: revisionRecord?.revision ?? proposal.baseRevision + 1,
    },
  })
  await recordSecurityEvent({
    userId,
    eventType: "theme.applied",
    outcome: "success",
    metadata: {
      proposalId,
      themeId: appliedThemeId,
      source: "mcp_client",
    },
  })

  const latestPrefsRes =
    resultingPrefs ??
    mapPreferenceRow(
      (
        await supabase
          .from("user_appearance_preferences")
          .select("*")
          .eq("user_id", userId)
          .maybeSingle()
      ).data ?? null,
    )

  return {
    ok: true,
    proposal: mapProposalRow(finalizedRow),
    appliedThemeId,
    newRevision:
      revisionRecord?.revision ??
      latestPrefsRes?.revision ??
      proposal.baseRevision + 1,
    preferences: latestPrefsRes,
  }
}

export async function rejectProposalServer(
  userId: string,
  proposalId: string,
): Promise<ThemeChangeProposal | null> {
  const supabase = await createSupabaseServerClient()
  const now = new Date().toISOString()

  const { data, error } = await supabase
    .from("theme_change_proposals")
    .update({
      status: "rejected",
      rejected_at: now,
    })
    .eq("id", proposalId)
    .eq("user_id", userId)
    .eq("status", "pending")
    .select("*")
    .maybeSingle()

  if (error || !data) {
    return null
  }

  await recordSecurityEvent({
    userId,
    eventType: "theme.proposal.rejected",
    outcome: "success",
    metadata: {
      proposalId,
      clientId: data.client_id,
      operation: data.operation,
    },
  })

  return mapProposalRow(data)
}

export async function restoreRevisionServer(
  userId: string,
  revisionId: string,
): Promise<RevisionRestoreOutcome> {
  const supabase = await createSupabaseServerClient()
  const { data: revRow, error } = await supabase
    .from("theme_revisions")
    .select("*")
    .eq("id", revisionId)
    .eq("user_id", userId)
    .maybeSingle()

  if (error || !revRow) {
    return {
      ok: false,
      status: 404,
      code: "NOT_FOUND",
      message: "Theme revision was not found.",
    }
  }

  const revision = mapRevisionRow(revRow)
  try {
    validateThemeStrict(revision.configuration)
  } catch (err) {
    return {
      ok: false,
      status: 422,
      code: "VALIDATION_ERROR",
      message:
        err instanceof Error
          ? err.message
          : "Stored revision failed validation.",
    }
  }

  const now = new Date().toISOString()
  let restoredThemeId = revision.themeId

  const { data: prefRow } = await supabase
    .from("user_appearance_preferences")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle()
  const currentPrefs = mapPreferenceRow(prefRow ?? null)

  let nextPrefsPayload: CloudAppearanceSnapshot

  if (restoredThemeId) {
    const { data: existingTheme } = await supabase
      .from("user_themes")
      .select("id, revision")
      .eq("id", restoredThemeId)
      .eq("user_id", userId)
      .maybeSingle()

    if (existingTheme) {
      await supabase
        .from("user_themes")
        .update({
          name: revision.configuration.name,
          base_theme: revision.configuration.baseTheme,
          configuration: revision.configuration as unknown as Json,
          revision: existingTheme.revision + 1,
          updated_at: now,
        })
        .eq("id", existingTheme.id)
        .eq("user_id", userId)
    } else {
      const { data: recreated, error: createErr } = await supabase
        .from("user_themes")
        .insert({
          user_id: userId,
          name: revision.configuration.name,
          base_theme: revision.configuration.baseTheme,
          schema_version: revision.configuration.version ?? 1,
          configuration: revision.configuration as unknown as Json,
          revision: 1,
          updated_at: now,
        })
        .select("*")
        .single()
      if (createErr || !recreated) {
        return {
          ok: false,
          status: 500,
          code: "STORAGE_ERROR",
          message: "Unable to restore custom theme from revision snapshot.",
        }
      }
      restoredThemeId = recreated.id
    }

    nextPrefsPayload = {
      appearanceMode:
        revision.configuration.appearance === "light" ? "light" : "dark",
      activeCustomThemeId: restoredThemeId,
      builtinThemeKey: null,
      systemLightThemeKey: currentPrefs?.systemLightThemeKey ?? "rabit-white",
      systemDarkThemeKey: currentPrefs?.systemDarkThemeKey ?? "rabit-black",
      interfaceFontKey:
        revision.configuration.fonts?.interface?.family ??
        currentPrefs?.interfaceFontKey ??
        null,
      readingFontKey:
        revision.configuration.fonts?.reading?.family ??
        currentPrefs?.readingFontKey ??
        null,
      codeFontKey:
        revision.configuration.fonts?.code?.family ??
        currentPrefs?.codeFontKey ??
        null,
      density:
        revision.configuration.layout?.density ??
        currentPrefs?.density ??
        "comfortable",
      revision: (currentPrefs?.revision ?? 0) + 1,
    }
  } else {
    const builtinKey = revision.targetKey.startsWith("builtin:")
      ? revision.targetKey.replace("builtin:", "")
      : revision.configuration.baseTheme
    const validPreset = preset(builtinKey)

    if (validPreset) {
      nextPrefsPayload = {
        appearanceMode: validPreset.appearance,
        activeCustomThemeId: null,
        builtinThemeKey: validPreset.id,
        systemLightThemeKey: currentPrefs?.systemLightThemeKey ?? "rabit-white",
        systemDarkThemeKey: currentPrefs?.systemDarkThemeKey ?? "rabit-black",
        interfaceFontKey: currentPrefs?.interfaceFontKey ?? null,
        readingFontKey: currentPrefs?.readingFontKey ?? null,
        codeFontKey: currentPrefs?.codeFontKey ?? null,
        density: currentPrefs?.density ?? "comfortable",
        revision: (currentPrefs?.revision ?? 0) + 1,
      }
    } else {
      const { data: restoredCustom, error: customErr } = await supabase
        .from("user_themes")
        .insert({
          user_id: userId,
          name: revision.configuration.name,
          base_theme: revision.configuration.baseTheme,
          schema_version: revision.configuration.version ?? 1,
          configuration: revision.configuration as unknown as Json,
          revision: 1,
          updated_at: now,
        })
        .select("*")
        .single()
      if (customErr || !restoredCustom) {
        return {
          ok: false,
          status: 500,
          code: "STORAGE_ERROR",
          message: "Failed to recreate theme from revision.",
        }
      }
      restoredThemeId = restoredCustom.id
      nextPrefsPayload = {
        appearanceMode:
          revision.configuration.appearance === "light" ? "light" : "dark",
        activeCustomThemeId: restoredCustom.id,
        builtinThemeKey: null,
        systemLightThemeKey: currentPrefs?.systemLightThemeKey ?? "rabit-white",
        systemDarkThemeKey: currentPrefs?.systemDarkThemeKey ?? "rabit-black",
        interfaceFontKey: currentPrefs?.interfaceFontKey ?? null,
        readingFontKey: currentPrefs?.readingFontKey ?? null,
        codeFontKey: currentPrefs?.codeFontKey ?? null,
        density: currentPrefs?.density ?? "comfortable",
        revision: (currentPrefs?.revision ?? 0) + 1,
      }
    }
  }

  const appliedPrefs = await applyCandidatePreferences(
    supabase,
    userId,
    nextPrefsPayload,
    now,
  )

  const newRevisionRecord = await recordThemeRevisionServer({
    supabase,
    userId,
    themeId: restoredThemeId,
    targetKey: restoredThemeId
      ? `custom:${restoredThemeId}`
      : `builtin:${revision.configuration.baseTheme}`,
    parentRevision: revision.revision,
    configuration: revision.configuration,
    changeSummary: `Restored revision #${revision.revision} (${revision.configuration.name})`,
    source: "revision_restore",
  })

  await recordSecurityEvent({
    userId,
    eventType: "theme.revision.restored",
    outcome: "success",
    metadata: {
      restoredFromRevision: revision.revision,
      restoredRevisionId: revision.id,
      newRevision: newRevisionRecord?.revision ?? null,
      themeId: restoredThemeId,
    },
  })

  return {
    ok: true,
    revision: newRevisionRecord ?? revision,
    restoredThemeId,
    newRevision: newRevisionRecord?.revision ?? appliedPrefs?.revision ?? 1,
    preferences: appliedPrefs,
  }
}
