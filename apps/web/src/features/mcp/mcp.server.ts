import "server-only"

import { isMfaGateState } from "@rabit/auth"
import { createDefaultAlgorithmRegistry } from "@rabit/algorithm-engine"
import {
  aptitudeCategories,
  listPublishedAptitudeTopics,
  listPublishedLessonsForTopic,
  tsdFormulas,
} from "@rabit/aptitude-engine"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js"
import {
  McpServer,
  ResourceTemplate,
} from "@modelcontextprotocol/sdk/server/mcp.js"
import type { Json } from "@rabit/database"
import {
  buildDocsManifestFromDirectory,
  CapabilityRegistry,
  createDiscoveryLearningAdapter,
  createDiscoveryThemeAdapter,
  createDiscoveryWorkspaceAdapter,
  createRateLimitEvaluator,
  DocumentationService,
  evaluateCapabilityPolicy,
  getServerInformation,
  isScopeEnabled,
  MCP_SERVER_NAME,
  MCP_SERVER_VERSION,
  McpPolicyError,
  normalizeMcpError,
  registerAccountCapabilities,
  registerAlgorithmCapabilities,
  registerAptitudeCapabilities,
  registerDocumentationCapabilities,
  registerLearningCapabilities,
  registerThemeCapabilities,
  registerWorkspaceCapabilities,
  type DocsManifest,
  type McpPrincipal,
  type RabitScopeId,
} from "@rabit/mcp-core"
import { curatedRoadmaps, skillDefinitions } from "@rabit/progression"
import { builtInThemes, fontCatalog } from "@rabit/theme"
import { existsSync } from "node:fs"
import path from "node:path"
import { publicEnv } from "@/config/env"
import { parseServerEnv } from "@/config/env-schema.server"
import {
  enforceServerRateLimit,
  getServerIdentityContext,
  recordSecurityEvent,
} from "@/features/identity/identity.server"
import { redirect } from "next/navigation"
import type { ServerIdentityContext } from "@/features/identity/types"
import {
  createSupabaseAdminClient,
  hasSupabaseAdminConfig,
} from "@/lib/supabase/admin"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import {
  defaultMcpPreferences,
  detectClientIconKey,
  type McpActivityEvent,
  type McpConnectionDetailResponse,
  type McpConnectionSummary,
  type McpExplorerCatalog,
  type McpExplorerExecuteRequest,
  type McpExplorerExecuteResponse,
  type McpFieldOption,
  type McpHealthStatus,
  type McpPreferences,
  type McpUsageSummary,
} from "./contracts"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

const MAX_TOOL_EXECUTION_MS = 12_000

export async function requireMcpConsoleIdentity(nextPath: string) {
  const identity = await getServerIdentityContext()
  if (identity.state === "anonymous" || identity.state === "session_expired") {
    redirect(`/auth?next=${encodeURIComponent(nextPath)}`)
  }
  if (isMfaGateState(identity.state)) {
    redirect(`/auth/verify?next=${encodeURIComponent(nextPath)}`)
  }
  if (identity.state === "onboarding_required") {
    redirect(`/onboarding?next=${encodeURIComponent(nextPath)}`)
  }
  return identity
}

const rateLimiter = createRateLimitEvaluator(
  async (bucketKey, limit, windowSeconds) => {
    const res = await enforceServerRateLimit(bucketKey, limit, windowSeconds)
    return {
      allowed: res.allowed,
      remaining: res.remaining,
      retryAfterSeconds: res.retryAfterSeconds,
    }
  },
)

function resolveDocsDirectory(): string {
  const candidates = [
    path.resolve(process.cwd(), "content/docs"),
    path.resolve(process.cwd(), "apps/web/content/docs"),
  ]
  return candidates.find((candidate) => existsSync(candidate)) ?? candidates[0]!
}

function isLoopbackHost(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]"
  )
}

export const DEFAULT_PUBLIC_MCP_URL = "https://rabit-mcp.vercel.app/mcp"

export function resolveConfiguredMcpEndpoint() {
  const serverEnv = parseServerEnv(process.env)
  const configuredPublic = publicEnv.NEXT_PUBLIC_MCP_URL ?? null
  const endpoint = configuredPublic ?? DEFAULT_PUBLIC_MCP_URL

  let isLocalDevelopment = false
  let probeOrigin: string | null = null

  if (serverEnv.MCP_INTERNAL_URL) {
    probeOrigin = new URL(serverEnv.MCP_INTERNAL_URL).origin
  }

  if (endpoint) {
    try {
      const parsed = new URL(endpoint)
      isLocalDevelopment = isLoopbackHost(parsed.hostname)
      if (!probeOrigin) {
        probeOrigin = parsed.origin
      }
    } catch {
      probeOrigin = null
    }
  }

  return {
    endpoint,
    probeOrigin,
    isConfigured: Boolean(endpoint),
    isLocalDevelopment,
  }
}

export async function probeMcpServerHealth(): Promise<McpHealthStatus> {
  const { endpoint, probeOrigin, isLocalDevelopment } =
    resolveConfiguredMcpEndpoint()
  const checkedAt = new Date().toISOString()

  if (!probeOrigin) {
    return {
      status: "unconfigured",
      checkedAt,
      endpoint,
      isLocalDevelopment,
      docsReady: null,
      oauthConfigured: null,
      statusCode: null,
      message:
        "No remote MCP endpoint URL is configured in environment settings.",
    }
  }

  try {
    const response = await fetch(`${probeOrigin}/health/ready`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    })

    const body = (await response.json().catch(() => null)) as {
      ok?: boolean
      checks?: { documentation?: string; oauth?: string }
    } | null

    const docsReady = body?.checks?.documentation === "ready"
    const oauthConfigured = body?.checks?.oauth === "configured"

    if (response.ok && body?.ok) {
      return {
        status: "operational",
        checkedAt,
        endpoint,
        isLocalDevelopment,
        docsReady,
        oauthConfigured,
        statusCode: response.status,
        message: "Live health check succeeded.",
      }
    }

    return {
      status: "degraded",
      checkedAt,
      endpoint,
      isLocalDevelopment,
      docsReady,
      oauthConfigured,
      statusCode: response.status,
      message: `MCP readiness endpoint returned HTTP ${response.status}.`,
    }
  } catch {
    return {
      status: "unavailable",
      checkedAt,
      endpoint,
      isLocalDevelopment,
      docsReady: null,
      oauthConfigured: null,
      statusCode: null,
      message:
        "MCP server did not respond to health probe. Verify apps/mcp is running.",
    }
  }
}

async function createRlsAccountAdapter(userId: string) {
  const supabase = await createSupabaseServerClient()
  return {
    isConfigured: () => true,
    async getProfile(requestedUserId: string) {
      if (requestedUserId !== userId) return null
      const { data, error } = await supabase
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
    async listThemes(requestedUserId: string) {
      if (requestedUserId !== userId) return []
      const { data, error } = await supabase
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
    async getActiveTheme(requestedUserId: string) {
      if (requestedUserId !== userId) return null
      const { data, error } = await supabase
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
}

function dedupeOptions(options: readonly McpFieldOption[]): McpFieldOption[] {
  const seen = new Set<string>()
  const result: McpFieldOption[] = []
  for (const option of options) {
    if (!option.value || seen.has(option.value)) continue
    seen.add(option.value)
    result.push(option)
  }
  return result
}

function buildMcpExplorerCatalog(manifest: DocsManifest): McpExplorerCatalog {
  const algorithmRegistry = createDefaultAlgorithmRegistry({
    includeDevFixtures: false,
  })
  const productionAlgorithms = algorithmRegistry.listProduction()
  const publishedAptitudeTopics = listPublishedAptitudeTopics()
  const publishedAptitudeLessons = publishedAptitudeTopics.flatMap((t) =>
    listPublishedLessonsForTopic(t.id),
  )

  const articleOptions: McpFieldOption[] = manifest.articles.map((a) => ({
    value: a.articleId,
    label: a.title,
    description: `${a.subject} · ${a.articleId}`,
  }))

  const subjectOptions: McpFieldOption[] = manifest.subjects.map((s) => ({
    value: s.id,
    label: s.title,
    description: `${s.id} · ${s.articleCount} articles`,
  }))

  const algorithmIdOptions: McpFieldOption[] = productionAlgorithms.map((a) => ({
    value: a.id,
    label: a.name,
    description: `${a.category} · ${a.difficulty}`,
  }))

  const algorithmCategoryOptions: McpFieldOption[] = Array.from(
    new Set(productionAlgorithms.map((a) => a.category)),
  )
    .sort()
    .map((category) => ({
      value: category,
      label: category,
      description: "Algorithm category",
    }))

  const aptitudeCategoryOptions: McpFieldOption[] = aptitudeCategories.map(
    (c) => ({
      value: c.id,
      label: c.title,
      description: c.description,
    }),
  )

  const aptitudeTopicOptions: McpFieldOption[] = publishedAptitudeTopics.map(
    (t) => ({
      value: t.id,
      label: t.title,
      description: `${t.category} topic`,
    }),
  )

  const aptitudeLessonOptions: McpFieldOption[] = publishedAptitudeLessons.map(
    (l) => ({
      value: l.id,
      label: l.title,
      description: `${l.topicId} · ${l.difficulty}`,
    }),
  )

  const aptitudeFormulaOptions: McpFieldOption[] = tsdFormulas.map((f) => ({
    value: f.id,
    label: f.title,
    description: `${f.topicId} · ${f.difficulty}`,
  }))

  const roadmapOptions: McpFieldOption[] = curatedRoadmaps.map((rm) => ({
    value: rm.id,
    label: rm.title,
    description: `${rm.subject} · ${rm.difficulty}`,
  }))

  const roadmapNodeOptions: McpFieldOption[] = curatedRoadmaps.flatMap((rm) =>
    rm.nodes.map((node) => ({
      value: node.id,
      label: node.title,
      description: `${rm.id} · ${node.difficulty}`,
    })),
  )

  const skillOptions: McpFieldOption[] = skillDefinitions.map((s) => ({
    value: s.key,
    label: s.name,
    description: s.category,
  }))

  const themeOptions: McpFieldOption[] = builtInThemes.map((t) => ({
    value: t.id,
    label: t.name,
    description: t.collection,
  }))

  const algorithmPromptOptions: McpFieldOption[] = dedupeOptions([
    ...productionAlgorithms.map((a) => ({
      value: a.name,
      label: a.name,
      description: `${a.category} · ${a.difficulty}`,
    })),
    { value: "Binary search", label: "Binary search", description: "Searching · O(log n)" },
    { value: "Merge sort", label: "Merge sort", description: "Sorting · O(n log n)" },
    { value: "Quicksort", label: "Quicksort", description: "Sorting · Divide & conquer" },
    { value: "Breadth-first search", label: "Breadth-first search", description: "Graph traversal" },
    { value: "Depth-first search", label: "Depth-first search", description: "Graph traversal" },
    { value: "Dijkstra's algorithm", label: "Dijkstra's algorithm", description: "Shortest path" },
    { value: "Dynamic programming", label: "Dynamic programming", description: "Optimization" },
    { value: "Two pointers", label: "Two pointers", description: "Array technique" },
    { value: "Sliding window", label: "Sliding window", description: "Subarray pattern" },
    ...manifest.articles
      .filter((a) => a.subject === "algorithms")
      .map((a) => ({
        value: a.title,
        label: a.title,
        description: a.articleId,
      })),
  ])

  const systemDesignOptions: McpFieldOption[] = [
    { value: "OAuth 2.1 Token Exchange", label: "OAuth 2.1 Token Exchange", description: "Identity & security" },
    { value: "URL Shortener", label: "URL Shortener", description: "Hashing & read-heavy scale" },
    { value: "Distributed Cache", label: "Distributed Cache", description: "Consistent hashing & eviction" },
    { value: "API Rate Limiter", label: "API Rate Limiter", description: "Token bucket & sliding window" },
    { value: "Notification Pipeline", label: "Notification Pipeline", description: "Queues & fan-out" },
    { value: "Real-Time Chat", label: "Real-Time Messaging", description: "WebSockets & presence" },
    { value: "Search Autocomplete", label: "Search Autocomplete", description: "Trie & ranking" },
  ]

  const queryOptions: McpFieldOption[] = dedupeOptions([
    { value: "mermaid", label: "mermaid", description: "Docs diagrams search" },
    { value: "binary search", label: "binary search", description: "Algorithm search" },
    { value: "sorting", label: "sorting", description: "Sorting algorithms" },
    { value: "two pointers", label: "two pointers", description: "Array pattern" },
    ...manifest.articles.slice(0, 40).map((a) => ({
      value: a.title,
      label: a.title,
      description: `${a.subjectTitle} article`,
    })),
  ])

  const topicPromptOptions: McpFieldOption[] = dedupeOptions([
    ...manifest.articles.map((a) => ({
      value: a.title,
      label: a.title,
      description: `${a.subjectTitle} · ${a.articleId}`,
    })),
    ...subjectOptions,
    ...algorithmPromptOptions,
  ])

  const languageOptions: McpFieldOption[] = [
    { value: "typescript", label: "TypeScript" },
    { value: "python", label: "Python" },
    { value: "javascript", label: "JavaScript" },
    { value: "cpp", label: "C++" },
    { value: "java", label: "Java" },
    { value: "go", label: "Go" },
    { value: "rust", label: "Rust" },
    { value: "sql", label: "SQL" },
  ]

  const studyWindowOptions: McpFieldOption[] = [
    { value: "12w", label: "Last 12 weeks (12w)", description: "Quarterly study window" },
    { value: "4w", label: "Last 4 weeks (4w)", description: "Monthly study window" },
    { value: "1w", label: "Last 7 days (1w)", description: "Weekly study window" },
  ]

  const levelOptions: McpFieldOption[] = [
    { value: "beginner", label: "Beginner" },
    { value: "intermediate", label: "Intermediate" },
    { value: "advanced", label: "Advanced" },
  ]

  const fontOptions: McpFieldOption[] = fontCatalog.map((f) => ({
    value: f.id,
    label: f.name,
    description: `${f.category} · ${f.roles.join(", ")}`,
  }))

  const firstArticle = articleOptions[0]?.value ?? "getting-started/reading"
  const firstSubject = subjectOptions[0]?.value ?? "authoring"
  const firstAlgorithmId = algorithmIdOptions[0]?.value
  const secondAlgorithmId = algorithmIdOptions[1]?.value ?? firstAlgorithmId
  const firstAptitudeTopicId = aptitudeTopicOptions[0]?.value
  const firstAptitudeLessonId = aptitudeLessonOptions[0]?.value
  const firstFormulaId = aptitudeFormulaOptions[0]?.value
  const firstRoadmap = curatedRoadmaps[0]
  const firstNodeId = firstRoadmap?.nodes[0]?.id
  const firstThemeId = themeOptions[0]?.value

  const defaultToolPayloads: Record<string, Record<string, unknown>> = {
    search_docs: { query: "mermaid", limit: 5 },
    get_article: { articleId: firstArticle },
    list_subjects: {},
    list_chapters: { subject: firstSubject },
    get_subject_outline: { subject: firstSubject },
    get_code_examples: { articleId: firstArticle },
    get_related_topics: { articleId: firstArticle },
    get_diagram: { articleId: firstArticle },
    get_article_metadata: { articleId: firstArticle },
    get_prerequisites: { articleId: firstArticle },
    get_complexity: { articleId: firstArticle },
    ...(firstAlgorithmId
      ? {
          get_algorithm: { algorithmId: firstAlgorithmId },
          get_algorithm_complexity: { algorithmId: firstAlgorithmId },
          get_algorithm_source: { algorithmId: firstAlgorithmId },
          trace_algorithm: { algorithmId: firstAlgorithmId },
          ...(secondAlgorithmId
            ? {
                compare_algorithms: {
                  leftAlgorithmId: firstAlgorithmId,
                  rightAlgorithmId: secondAlgorithmId,
                },
              }
            : {}),
        }
      : {}),
    ...(firstAptitudeTopicId
      ? { get_aptitude_topic: { topicId: firstAptitudeTopicId } }
      : {}),
    ...(firstAptitudeLessonId
      ? { get_aptitude_lesson: { lessonId: firstAptitudeLessonId } }
      : {}),
    ...(firstFormulaId
      ? { get_aptitude_formula: { formulaId: firstFormulaId } }
      : {}),
    ...(firstRoadmap
      ? {
          get_roadmap: { roadmapId: firstRoadmap.id },
          get_roadmap_progress: { roadmapId: firstRoadmap.id },
          get_roadmap_milestones: { roadmapId: firstRoadmap.id },
          ...(firstNodeId
            ? {
                get_roadmap_node: {
                  roadmapId: firstRoadmap.id,
                  nodeId: firstNodeId,
                },
                get_roadmap_prerequisites: {
                  roadmapId: firstRoadmap.id,
                  nodeId: firstNodeId,
                },
              }
            : {}),
        }
      : {}),
    ...(firstThemeId
      ? {
          get_theme: { themeId: firstThemeId },
          export_theme: { themeId: firstThemeId, format: "json" },
          check_theme_contrast: { themeId: firstThemeId },
        }
      : {}),
  }

  return {
    byField: {
      articleId: articleOptions,
      articleKey: articleOptions,
      article: articleOptions,
      targetKey: articleOptions,
      itemKey: articleOptions,
      subject: subjectOptions,
      subjectKey: subjectOptions,
      conceptId: articleOptions,
      algorithmId: algorithmIdOptions,
      leftAlgorithmId: algorithmIdOptions,
      rightAlgorithmId: algorithmIdOptions,
      topicId: aptitudeTopicOptions,
      lessonId: aptitudeLessonOptions,
      formulaId: aptitudeFormulaOptions,
      roadmapId: roadmapOptions,
      nodeId: roadmapNodeOptions,
      skillKey: skillOptions,
      skillId: skillOptions,
      themeId: themeOptions,
      sourceThemeId: themeOptions,
      replacementThemeId: themeOptions,
      presetId: themeOptions,
      preset: themeOptions,
      baseTheme: themeOptions,
      systemLightThemeKey: themeOptions,
      systemDarkThemeKey: themeOptions,
      interfaceFontKey: fontOptions,
      readingFontKey: fontOptions,
      headingFontKey: fontOptions,
      codeFontKey: fontOptions,
      inlineFontKey: fontOptions,
      terminalFontKey: fontOptions,
      language: languageOptions,
      query: queryOptions,
      topic: topicPromptOptions,
      algorithm: algorithmPromptOptions,
      first: algorithmPromptOptions,
      second: algorithmPromptOptions,
      system: systemDesignOptions,
      level: levelOptions,
    },
    byToolField: {
      list_algorithms: {
        category: algorithmCategoryOptions,
      },
      list_aptitude_topics: {
        category: aptitudeCategoryOptions,
      },
      list_aptitude_formulas: {
        topicId: aptitudeTopicOptions,
        query: aptitudeFormulaOptions.map((f) => ({
          value: f.label,
          label: f.label,
          description: f.description,
        })),
      },
    },
    byPromptField: {
      create_study_notes_from_article: { topic: articleOptions },
      review_recent_highlights: { topic: articleOptions },
      plan_weekly_study_schedule: { topic: subjectOptions },
      explain_learning_gaps: { topic: subjectOptions },
      reflect_on_study_sessions: {
        topic: [...studyWindowOptions, ...subjectOptions],
      },
    },
    defaultToolPayloads,
    defaultPromptArgs: {
      explain_concept: {
        topic: manifest.articles[0]?.title ?? "Mermaid diagrams",
        level: "intermediate",
      },
      teach_algorithm: {
        algorithm: algorithmPromptOptions[0]?.value ?? "Binary search",
      },
      compare_algorithms: {
        first: "Merge sort",
        second: "Quicksort",
      },
      prepare_interview: {
        subject: firstSubject,
      },
      teach_system_design: {
        system: "OAuth 2.1 Token Exchange",
      },
      explain_roadmap_prerequisites: {
        ...(firstRoadmap ? { roadmapId: firstRoadmap.id } : {}),
        ...(firstNodeId ? { nodeId: firstNodeId } : {}),
      },
      create_study_notes_from_article: { topic: firstArticle },
      plan_weekly_study_schedule: { topic: firstSubject },
      review_recent_highlights: { topic: firstArticle },
      explain_learning_gaps: { topic: firstSubject },
      reflect_on_study_sessions: { topic: "12w" },
    },
  }
}

export async function getConsoleCapabilitiesSummary(userId?: string | null) {
  const { endpoint } = resolveConfiguredMcpEndpoint()
  const manifest = buildDocsManifestFromDirectory(
    resolveDocsDirectory(),
    publicEnv.NEXT_PUBLIC_APP_URL,
  )
  const docs = new DocumentationService(manifest)
  const registry = new CapabilityRegistry()
  registerDocumentationCapabilities(registry, docs)

  const accountAdapter = userId
    ? await createRlsAccountAdapter(userId)
    : {
        isConfigured: () => true,
        getProfile: async () => null,
      }
  registerAccountCapabilities(registry, accountAdapter)
  registerThemeCapabilities(registry, createDiscoveryThemeAdapter())
  registerWorkspaceCapabilities(registry, createDiscoveryWorkspaceAdapter(), docs)
  registerLearningCapabilities(registry, createDiscoveryLearningAdapter())
  registerAlgorithmCapabilities(registry)
  registerAptitudeCapabilities(registry, createDiscoveryLearningAdapter())

  return {
    registry,
    info: getServerInformation(registry, endpoint ?? "unconfigured"),
    catalog: buildMcpExplorerCatalog(manifest),
  }
}

export async function listAuthorizedConnections(
  userId: string,
): Promise<McpConnectionSummary[]> {
  const results = new Map<string, McpConnectionSummary>()

  if (hasSupabaseAdminConfig()) {
    const admin = createSupabaseAdminClient()
    const { data } = await admin.rpc("service_list_mcp_grants", {
      p_user_id: userId,
    })

    for (const row of data ?? []) {
      const name = row.client_name || "Authorized MCP Client"
      results.set(row.client_id, {
        id: row.id,
        clientId: row.client_id,
        clientName: name,
        iconKey: detectClientIconKey(name),
        authorizationId: row.authorization_id ?? null,
        grantedScopes: row.granted_scopes ?? [],
        authorizedAt: row.authorized_at,
        revokedAt: row.revoked_at ?? null,
        lastActivityAt: row.last_activity_at ?? null,
        requestCount: Number(row.request_count ?? 0),
        status: row.revoked_at ? "revoked" : "active",
        source: "rabit_grant",
      })
    }
  }

  try {
    const supabase = await createSupabaseServerClient()
    const { data: oauthData } = await supabase.auth.oauth.listGrants()
    const grants =
      oauthData && "grants" in oauthData && Array.isArray(oauthData.grants)
        ? oauthData.grants
        : Array.isArray(oauthData)
          ? oauthData
          : []

    for (const entry of grants as {
      client?: { id?: string; name?: string }
      scopes?: string[]
      granted_at?: string
    }[]) {
      const cid = entry.client?.id
      if (!cid || results.has(cid)) continue
      const cname = entry.client?.name || "Authorized OAuth Client"
      results.set(cid, {
        id: cid,
        clientId: cid,
        clientName: cname,
        iconKey: detectClientIconKey(cname),
        authorizationId: null,
        grantedScopes: Array.isArray(entry.scopes) ? entry.scopes : [],
        authorizedAt: entry.granted_at ?? new Date().toISOString(),
        revokedAt: null,
        lastActivityAt: null,
        requestCount: 0,
        status: "active",
        source: "oauth_provider",
      })
    }
  } catch {
    // OAuth provider grant enumeration may be unavailable in local mock/test envs
  }

  return [...results.values()].sort(
    (a, b) =>
      (a.status === "active" ? 0 : 1) - (b.status === "active" ? 0 : 1) ||
      Date.parse(b.authorizedAt) - Date.parse(a.authorizedAt),
  )
}

export async function getAuthorizedConnectionDetail(
  userId: string,
  grantOrClientId: string,
): Promise<McpConnectionDetailResponse | null> {
  if (!hasSupabaseAdminConfig()) return null
  const admin = createSupabaseAdminClient()

  let detailRow: {
    id: string
    client_id: string
    client_name: string
    authorization_id: string | null
    granted_scopes: string[]
    authorized_at: string
    revoked_at: string | null
    last_activity_at: string | null
    request_count: number
    error_count: number
  } | null = null

  if (UUID_PATTERN.test(grantOrClientId)) {
    const { data } = await admin.rpc("service_get_mcp_grant_detail", {
      p_user_id: userId,
      p_grant_id: grantOrClientId,
    })
    detailRow = data?.[0] ?? null
  }

  if (!detailRow) {
    const all = await listAuthorizedConnections(userId)
    const found = all.find(
      (item) =>
        item.id === grantOrClientId || item.clientId === grantOrClientId,
    )
    if (!found) return null
    const { events } = await queryMcpActivity(userId, {
      clientId: found.clientId,
      days: 90,
      limit: 15,
      offset: 0,
    })
    return {
      connection: {
        ...found,
        errorCount: events.filter((e) => e.outcome !== "success").length,
      },
      recentActivity: events,
      relatedSecurityEvents: [],
      revocationSemantics:
        "Revoking immediately blocks protected tool calls checked against your Rabit grant registry and invalidates Supabase OAuth refresh tokens. Short-lived already-minted bearer JWTs without grant re-check expire at their token TTL.",
    }
  }

  const [{ events }, secResult] = await Promise.all([
    queryMcpActivity(userId, {
      clientId: detailRow.client_id,
      days: 90,
      limit: 15,
      offset: 0,
    }),
    admin.rpc("service_list_security_events", {
      p_user_id: userId,
      p_limit: 50,
    }),
  ])

  const relatedSecurityEvents = (secResult.data ?? [])
    .filter((evt) => {
      if (!evt.event_type.startsWith("mcp.")) return false
      const meta =
        evt.metadata && typeof evt.metadata === "object"
          ? (evt.metadata as Record<string, Json | undefined>)
          : {}
      return (
        meta.clientId === detailRow!.client_id || meta.grantId === detailRow!.id
      )
    })
    .slice(0, 12)
    .map((evt) => ({
      id: evt.id,
      eventType: evt.event_type,
      outcome: evt.outcome,
      requestId: evt.request_id,
      occurredAt: evt.occurred_at,
    }))

  const cname = detailRow.client_name || "Authorized MCP Client"
  return {
    connection: {
      id: detailRow.id,
      clientId: detailRow.client_id,
      clientName: cname,
      iconKey: detectClientIconKey(cname),
      authorizationId: detailRow.authorization_id ?? null,
      grantedScopes: detailRow.granted_scopes ?? [],
      authorizedAt: detailRow.authorized_at,
      revokedAt: detailRow.revoked_at ?? null,
      lastActivityAt: detailRow.last_activity_at ?? null,
      requestCount: Number(detailRow.request_count ?? 0),
      errorCount: Number(detailRow.error_count ?? 0),
      status: detailRow.revoked_at ? "revoked" : "active",
      source: "rabit_grant",
    },
    recentActivity: events,
    relatedSecurityEvents,
    revocationSemantics:
      "Revoking removes this application's active Rabit authorization grant immediately for protected capabilities and invalidates its OAuth refresh tokens.",
  }
}

export async function revokeConnectionGrant(params: {
  userId: string
  grantIdOrClientId: string
  requestId?: string
}) {
  const existing = await listAuthorizedConnections(params.userId)
  const target = existing.find(
    (entry) =>
      entry.id === params.grantIdOrClientId ||
      entry.clientId === params.grantIdOrClientId,
  )
  if (!target) {
    return {
      found: false as const,
      revoked: false as const,
      providerRevoked: false,
    }
  }

  let rabitRevoked = false
  if (hasSupabaseAdminConfig() && UUID_PATTERN.test(target.id)) {
    const admin = createSupabaseAdminClient()
    const { data } = await admin.rpc("service_revoke_mcp_grant", {
      p_user_id: params.userId,
      p_grant_id: target.id,
    })
    rabitRevoked = Boolean(data)
  }

  let providerRevoked = false
  if (UUID_PATTERN.test(target.clientId)) {
    try {
      const supabase = await createSupabaseServerClient()
      const { error } = await supabase.auth.oauth.revokeGrant({
        clientId: target.clientId,
      })
      providerRevoked = !error
    } catch {
      providerRevoked = false
    }
  }

  await recordSecurityEvent({
    userId: params.userId,
    eventType: "mcp.authorization.revoked",
    outcome: rabitRevoked || providerRevoked ? "success" : "failure",
    requestId: params.requestId,
    metadata: {
      grantId: target.id,
      clientId: target.clientId,
      clientName: target.clientName,
      providerRevoked,
    },
  })

  return {
    found: true as const,
    revoked: rabitRevoked || providerRevoked,
    providerRevoked,
    clientName: target.clientName,
  }
}

export async function revokeAllConnectionGrants(params: {
  userId: string
  requestId?: string
}) {
  const active = (await listAuthorizedConnections(params.userId)).filter(
    (c) => c.status === "active",
  )

  const providerFailures: { clientId: string; clientName: string }[] = []
  let providerRevokedCount = 0

  const supabase = await createSupabaseServerClient()
  for (const grant of active) {
    if (!UUID_PATTERN.test(grant.clientId)) continue
    try {
      const { error } = await supabase.auth.oauth.revokeGrant({
        clientId: grant.clientId,
      })
      if (error) {
        providerFailures.push({
          clientId: grant.clientId,
          clientName: grant.clientName,
        })
      } else {
        providerRevokedCount += 1
      }
    } catch {
      providerFailures.push({
        clientId: grant.clientId,
        clientName: grant.clientName,
      })
    }
  }

  let dbRevokedCount = 0
  if (hasSupabaseAdminConfig()) {
    const admin = createSupabaseAdminClient()
    const { data } = await admin.rpc("service_revoke_all_mcp_grants", {
      p_user_id: params.userId,
    })
    dbRevokedCount = typeof data === "number" ? data : 0
  }

  await recordSecurityEvent({
    userId: params.userId,
    eventType: "mcp.authorization.revoked_all",
    outcome: providerFailures.length === 0 ? "success" : "failure",
    requestId: params.requestId,
    metadata: {
      revokedCount: dbRevokedCount,
      providerRevokedCount,
      providerFailures: providerFailures.length,
    },
  })

  return {
    revokedCount: Math.max(dbRevokedCount, providerRevokedCount),
    providerRevokedCount,
    providerFailures,
  }
}

export async function queryMcpActivity(
  userId: string,
  params: {
    search?: string
    clientId?: string
    capability?: string
    outcome?: string
    days?: number
    limit?: number
    offset?: number
  },
): Promise<{ events: McpActivityEvent[]; totalCount: number }> {
  if (!hasSupabaseAdminConfig()) {
    return { events: [], totalCount: 0 }
  }

  const admin = createSupabaseAdminClient()
  const { data, error } = await admin.rpc("service_query_mcp_activity", {
    p_user_id: userId,
    p_search: params.search || undefined,
    p_client_id: params.clientId || undefined,
    p_capability: params.capability || undefined,
    p_outcome: params.outcome || undefined,
    p_days: params.days ?? 7,
    p_limit: params.limit ?? 25,
    p_offset: params.offset ?? 0,
  })

  if (error || !data || data.length === 0) {
    return { events: [], totalCount: 0 }
  }

  const totalCount = Number(data[0]?.total_count ?? data.length)
  return {
    totalCount,
    events: data.map((row) => ({
      id: row.id,
      grantId: row.grant_id ?? null,
      clientId: row.client_id,
      clientName: row.client_name,
      capabilityName: row.capability_name,
      capabilityType: row.capability_type as McpActivityEvent["capabilityType"],
      outcome: row.outcome as McpActivityEvent["outcome"],
      authOutcome: row.auth_outcome as McpActivityEvent["authOutcome"],
      errorCode: row.error_code ?? null,
      durationMs: row.duration_ms,
      requestId: row.request_id,
      transport: row.transport as McpActivityEvent["transport"],
      occurredAt: row.occurred_at,
    })),
  }
}

export async function getMcpUsageSummary(
  userId: string,
  days = 7,
): Promise<McpUsageSummary> {
  if (!hasSupabaseAdminConfig()) {
    return {
      days,
      totalRequests: 0,
      successCount: 0,
      errorCount: 0,
      deniedCount: 0,
      medianLatencyMs: 0,
      p95LatencyMs: 0,
      topCapabilities: [],
      byClient: [],
      dailySeries: [],
    }
  }

  const admin = createSupabaseAdminClient()
  const { data, error } = await admin.rpc("service_get_mcp_usage_summary", {
    p_user_id: userId,
    p_days: days,
  })

  if (error || !data || typeof data !== "object") {
    return {
      days,
      totalRequests: 0,
      successCount: 0,
      errorCount: 0,
      deniedCount: 0,
      medianLatencyMs: 0,
      p95LatencyMs: 0,
      topCapabilities: [],
      byClient: [],
      dailySeries: [],
    }
  }

  const raw = data as Record<string, unknown>
  return {
    days: Number(raw.days ?? days),
    totalRequests: Number(raw.totalRequests ?? 0),
    successCount: Number(raw.successCount ?? 0),
    errorCount: Number(raw.errorCount ?? 0),
    deniedCount: Number(raw.deniedCount ?? 0),
    medianLatencyMs: Number(raw.medianLatencyMs ?? 0),
    p95LatencyMs: Number(raw.p95LatencyMs ?? 0),
    topCapabilities: Array.isArray(raw.topCapabilities)
      ? (raw.topCapabilities as McpUsageSummary["topCapabilities"])
      : [],
    byClient: Array.isArray(raw.byClient)
      ? (raw.byClient as McpUsageSummary["byClient"])
      : [],
    dailySeries: Array.isArray(raw.dailySeries)
      ? (raw.dailySeries as McpUsageSummary["dailySeries"])
      : [],
  }
}

export async function getMcpPreferences(
  userId: string,
): Promise<McpPreferences> {
  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("user_mcp_preferences")
    .select(
      "response_presentation, json_indent, json_expanded_depth, default_activity_days, store_local_history, revision",
    )
    .eq("user_id", userId)
    .maybeSingle()

  if (error || !data) {
    return defaultMcpPreferences
  }

  return {
    responsePresentation:
      data.response_presentation as McpPreferences["responsePresentation"],
    jsonIndent: data.json_indent === 4 ? 4 : 2,
    jsonExpandedDepth: Math.max(1, Math.min(4, data.json_expanded_depth)),
    defaultActivityDays: ([1, 7, 30, 90].includes(data.default_activity_days)
      ? data.default_activity_days
      : 7) as McpPreferences["defaultActivityDays"],
    storeLocalHistory: Boolean(data.store_local_history),
    revision: data.revision,
  }
}

export async function updateMcpPreferences(
  userId: string,
  next: McpPreferences,
  requestId?: string,
): Promise<McpPreferences> {
  const supabase = await createSupabaseServerClient()
  const current = await getMcpPreferences(userId)
  const nextRevision = (current.revision ?? 1) + 1

  const { data, error } = await supabase
    .from("user_mcp_preferences")
    .upsert(
      {
        user_id: userId,
        response_presentation: next.responsePresentation,
        json_indent: next.jsonIndent,
        json_expanded_depth: next.jsonExpandedDepth,
        default_activity_days: next.defaultActivityDays,
        store_local_history: next.storeLocalHistory,
        revision: nextRevision,
      },
      { onConflict: "user_id" },
    )
    .select(
      "response_presentation, json_indent, json_expanded_depth, default_activity_days, store_local_history, revision",
    )
    .single()

  if (error || !data) {
    throw new Error("Unable to persist MCP preferences.")
  }

  await recordSecurityEvent({
    userId,
    eventType: "mcp.preferences.updated",
    outcome: "success",
    requestId,
    metadata: { revision: nextRevision },
  })

  return {
    responsePresentation:
      data.response_presentation as McpPreferences["responsePresentation"],
    jsonIndent: data.json_indent === 4 ? 4 : 2,
    jsonExpandedDepth: data.json_expanded_depth,
    defaultActivityDays: ([1, 7, 30, 90].includes(data.default_activity_days)
      ? data.default_activity_days
      : 7) as McpPreferences["defaultActivityDays"],
    storeLocalHistory: Boolean(data.store_local_history),
    revision: data.revision,
  }
}

async function recordExplorerTelemetry(params: {
  userId: string
  capabilityName: string
  capabilityType: "tool" | "resource" | "prompt"
  outcome: "success" | "error" | "denied" | "timeout" | "cancelled"
  authOutcome: "allowed" | "public" | "scope_denied"
  errorCode?: string | null
  durationMs: number
  requestId: string
}) {
  if (!hasSupabaseAdminConfig()) return
  try {
    const admin = createSupabaseAdminClient()
    await admin.rpc("service_record_mcp_request_event", {
      p_user_id: params.userId,
      p_grant_id: undefined,
      p_client_id: "rabit-console-explorer",
      p_client_name: "Rabit MCP Console",
      p_capability_name: params.capabilityName,
      p_capability_type: params.capabilityType,
      p_outcome: params.outcome,
      p_auth_outcome: params.authOutcome,
      p_error_code: params.errorCode ?? undefined,
      p_duration_ms: params.durationMs,
      p_request_id: params.requestId,
      p_transport: "console",
    })
  } catch {
    // Telemetry is best-effort
  }
}

/**
 * Mediated first-party MCP execution engine.
 * Preserves protocol initialization, Zod schema checks, explicit session scope policy,
 * rate limits, RLS user-scoped data access, and real request telemetry.
 */
export async function executeConsoleProtocolRequest(params: {
  identity: ServerIdentityContext
  payload: McpExplorerExecuteRequest
  requestId: string
  signal?: AbortSignal
}): Promise<McpExplorerExecuteResponse> {
  const userId = params.identity.user?.id
  if (!userId) {
    throw new McpPolicyError("UNAUTHENTICATED", "Sign in required.", 401)
  }

  const startedAt = Date.now()
  const { registry } = await getConsoleCapabilitiesSummary(userId)

  const approvedScopes = params.payload.grantedScopes.filter(
    (s): s is RabitScopeId => isScopeEnabled(s),
  )

  const principal: McpPrincipal = {
    authenticated: true,
    userId,
    clientId: "rabit-console-explorer",
    scopes: approvedScopes,
  }

  const server = new McpServer(
    { name: MCP_SERVER_NAME, version: MCP_SERVER_VERSION },
    { capabilities: { tools: {}, resources: {}, prompts: {} } },
  )

  for (const tool of registry.getTools(true)) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.inputSchema,
        outputSchema: tool.outputSchema,
        annotations: tool.annotations,
      },
      async (rawArgs, extra) => {
        try {
          evaluateCapabilityPolicy(principal, tool.policy)
          const parsed = tool.inputSchema.safeParse(rawArgs ?? {})
          if (!parsed.success) {
            throw new McpPolicyError(
              "VALIDATION_ERROR",
              `Invalid arguments for ${tool.name}.`,
              422,
            )
          }
          const rate = await rateLimiter({
            authenticated: true,
            operation: tool.policy.operation,
            capabilityName: tool.name,
            subjectKey: `${userId}:console-explorer`,
          })
          if (!rate.allowed) {
            throw new McpPolicyError(
              "RATE_LIMITED",
              `Rate limit exceeded. Retry in ${rate.retryAfterSeconds}s.`,
              429,
            )
          }
          const out = await tool.handler(parsed.data, {
            request: {
              requestId: params.requestId,
              transport: "http",
              principal,
              signal: extra.signal,
              startedAt,
            },
          })
          const validatedOut = tool.outputSchema.parse(out)
          return {
            structuredContent: validatedOut as Record<string, unknown>,
            content: [{ type: "text", text: JSON.stringify(validatedOut) }],
          }
        } catch (err) {
          const normalized = normalizeMcpError(err, params.requestId)
          return {
            isError: true,
            content: [{ type: "text", text: normalized.message }],
          }
        }
      },
    )
  }

  for (const resource of registry.getResources(true)) {
    server.registerResource(
      resource.name,
      resource.uri,
      {
        title: resource.title,
        description: resource.description,
        mimeType: resource.mimeType,
      },
      async (_uri, extra) => {
        evaluateCapabilityPolicy(principal, resource.policy)
        const data = await resource.read({
          request: {
            requestId: params.requestId,
            transport: "http",
            principal,
            signal: extra.signal,
            startedAt,
          },
        })
        return {
          contents: [
            {
              uri: resource.uri,
              mimeType: data.mimeType ?? resource.mimeType,
              text: data.text,
            },
          ],
        }
      },
    )
  }

  for (const template of registry.getResourceTemplates(true)) {
    server.registerResource(
      template.name,
      new ResourceTemplate(template.uriTemplate, { list: undefined }),
      {
        title: template.title,
        description: template.description,
        mimeType: template.mimeType,
      },
      async (uri, variables, extra) => {
        evaluateCapabilityPolicy(principal, template.policy)
        const data = await template.read(uri, variables, {
          request: {
            requestId: params.requestId,
            transport: "http",
            principal,
            signal: extra.signal,
            startedAt,
          },
        })
        return {
          contents: [
            {
              uri: uri.toString(),
              mimeType: data.mimeType ?? template.mimeType,
              text: data.text,
            },
          ],
        }
      },
    )
  }

  type RegisterPromptFn = (
    name: string,
    config: {
      title?: string
      description?: string
      argsSchema?: Record<string, unknown>
    },
    cb: (
      args: Record<string, unknown>,
      extra: { signal: AbortSignal },
    ) => Promise<{
      description?: string
      messages: {
        role: "user" | "assistant"
        content: { type: "text"; text: string }
      }[]
    }>,
  ) => unknown

  const registerPrompt = server.registerPrompt.bind(
    server,
  ) as unknown as RegisterPromptFn

  for (const prompt of registry.getPrompts(true)) {
    const shape =
      "shape" in prompt.argsSchema
        ? (prompt.argsSchema as { shape: Record<string, unknown> }).shape
        : undefined
    registerPrompt(
      prompt.name,
      {
        title: prompt.title,
        description: prompt.description,
        argsSchema: shape,
      },
      async (args, extra) => {
        evaluateCapabilityPolicy(principal, prompt.policy)
        const parsedArgs = prompt.argsSchema.parse(args ?? {})
        return prompt.build(parsedArgs, {
          request: {
            requestId: params.requestId,
            transport: "http",
            principal,
            signal: extra.signal,
            startedAt,
          },
        })
      },
    )
  }

  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair()
  const client = new Client({
    name: "rabit-console-explorer",
    version: "1.0.0",
  })

  await server.connect(serverTransport)
  await client.connect(clientTransport)

  const timeoutSignal = AbortSignal.timeout(MAX_TOOL_EXECUTION_MS)
  const combinedSignal = params.signal
    ? AbortSignal.any([timeoutSignal, params.signal])
    : timeoutSignal

  let outcome: "success" | "error" | "denied" | "timeout" | "cancelled" =
    "success"
  let errorCode: string | null = null

  try {
    if (params.payload.kind === "tool") {
      const targetTool = registry.findTool(params.payload.name)
      const res = await client.callTool(
        {
          name: params.payload.name,
          arguments: params.payload.arguments,
        },
        undefined,
        { signal: combinedSignal },
      )
      const durationMs = Date.now() - startedAt
      const isError = Boolean(res.isError)
      const textItems = Array.isArray(res.content)
        ? (res.content as McpExplorerExecuteResponse["content"])
        : []
      const serialized = JSON.stringify(
        res.structuredContent ?? textItems ?? "",
      )

      if (isError) {
        const msg = textItems?.[0]?.text ?? ""
        outcome =
          msg.includes("scope") ||
          msg.includes("Permission") ||
          msg.includes("required")
            ? "denied"
            : "error"
        errorCode = outcome === "denied" ? "FORBIDDEN" : "TOOL_ERROR"
      }

      await recordExplorerTelemetry({
        userId,
        capabilityName: params.payload.name,
        capabilityType: "tool",
        outcome,
        authOutcome:
          outcome === "denied"
            ? "scope_denied"
            : targetTool?.policy.visibility === "public"
              ? "public"
              : "allowed",
        errorCode,
        durationMs,
        requestId: params.requestId,
      })

      return {
        requestId: params.requestId,
        durationMs,
        isError,
        kind: "tool",
        target: params.payload.name,
        structuredContent:
          (res.structuredContent as Record<string, unknown> | undefined) ??
          null,
        content: textItems,
        byteLength: Buffer.byteLength(serialized, "utf8"),
      }
    }

    if (params.payload.kind === "resource") {
      const res = await client.readResource(
        { uri: params.payload.uri },
        { signal: combinedSignal },
      )
      const durationMs = Date.now() - startedAt
      const contents = res.contents.map((item) => ({
        type: "resource",
        uri: item.uri,
        mimeType: item.mimeType,
        text: "text" in item ? item.text : undefined,
      }))
      const byteLength = Buffer.byteLength(JSON.stringify(contents), "utf8")

      await recordExplorerTelemetry({
        userId,
        capabilityName: params.payload.uri,
        capabilityType: "resource",
        outcome: "success",
        authOutcome: params.payload.uri.startsWith("rabit://account/")
          ? "allowed"
          : "public",
        durationMs,
        requestId: params.requestId,
      })

      return {
        requestId: params.requestId,
        durationMs,
        isError: false,
        kind: "resource",
        target: params.payload.uri,
        content: contents,
        byteLength,
      }
    }

    const res = await client.getPrompt(
      {
        name: params.payload.name,
        arguments: params.payload.arguments,
      },
      { signal: combinedSignal },
    )
    const durationMs = Date.now() - startedAt
    const messages = res.messages.map((m) => ({
      role: m.role,
      text:
        m.content.type === "text" ? m.content.text : JSON.stringify(m.content),
    }))
    const byteLength = Buffer.byteLength(JSON.stringify(messages), "utf8")

    await recordExplorerTelemetry({
      userId,
      capabilityName: params.payload.name,
      capabilityType: "prompt",
      outcome: "success",
      authOutcome: "public",
      durationMs,
      requestId: params.requestId,
    })

    return {
      requestId: params.requestId,
      durationMs,
      isError: false,
      kind: "prompt",
      target: params.payload.name,
      messages,
      byteLength,
    }
  } catch (err) {
    const durationMs = Date.now() - startedAt
    const normalized = normalizeMcpError(err, params.requestId)
    outcome =
      normalized.code === "REQUEST_TIMEOUT"
        ? "timeout"
        : normalized.code === "CANCELLED"
          ? "cancelled"
          : normalized.code === "FORBIDDEN"
            ? "denied"
            : "error"

    await recordExplorerTelemetry({
      userId,
      capabilityName:
        params.payload.kind === "resource"
          ? params.payload.uri
          : params.payload.name,
      capabilityType: params.payload.kind,
      outcome,
      authOutcome: outcome === "denied" ? "scope_denied" : "allowed",
      errorCode: normalized.code,
      durationMs,
      requestId: params.requestId,
    })

    throw err
  } finally {
    await client.close().catch(() => {})
    await server.close().catch(() => {})
  }
}
