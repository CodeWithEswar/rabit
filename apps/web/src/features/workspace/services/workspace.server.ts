import "server-only"

import { isMfaGateState, type SecurityEventType } from "@rabit/auth"
import type { Database, Json } from "@rabit/database"
import { appError } from "@rabit/foundation/contracts"
import {
  buildContinueLearningQueue,
  buildLearningHeatmap,
  buildPersonalKnowledgeGraph,
  computeSubjectProgressSummaries,
  extractKnowledgeReferences,
  extractMarkdownExcerpt,
  type ArticleHighlightRecord,
  type BookmarkRecord,
  type CollectionItemRecord,
  type CollectionRecord,
  type EligibleArticleSummary,
  type HeatmapRange,
  type KnowledgeLinkRecord,
  type LearningProgressRecord,
  type NotebookFolderRecord,
  type NotebookRecord,
  type NoteRecord,
  type NoteRevisionRecord,
  type NoteSummaryRecord,
  type ReadingHistoryRecord,
  type StudySessionRecord,
  type StudyTaskRecord,
  type WorkspaceColorKey,
  type WorkspaceIconKey,
  type WorkspaceMutationProposalRecord,
  type WorkspacePreferencesRecord,
} from "@rabit/workspace"
import { NextResponse } from "next/server"
import {
  enforceServerRateLimit,
  getServerIdentityContext,
  recordSecurityEvent,
} from "@/features/identity/identity.server"
import { csSubjectTaxonomy } from "@rabit/content/knowledge"
import {
  publishedAptitudePages,
  resolveAptitudePageId,
} from "@/lib/aptitude/source"
import { publishedDocsPages, resolvePageId } from "@/lib/docs/source"
import { createSupabaseServerClient } from "@/lib/supabase/server"

type Tables = Database["public"]["Tables"]

const subjectTitleBySlug = new Map(
  csSubjectTaxonomy.map((s) => [s.slug, s.title]),
)

export function getEligibleArticlesCatalog(): EligibleArticleSummary[] {
  const docsItems = publishedDocsPages
    .filter((p) => p.slugs.length > 1 && p.data.status !== "draft")
    .map((p) => {
      const subjectKey = p.data.subject ?? p.slugs[0] ?? "general"
      return {
        articleKey: resolvePageId(p),
        subjectKey,
        subjectTitle: subjectTitleBySlug.get(subjectKey) ?? subjectKey,
        title: p.data.title,
        href: p.url,
        order: p.data.order ?? 999,
      }
    })
  const aptitudeItems = publishedAptitudePages.map((p) => ({
    articleKey: resolveAptitudePageId(p),
    subjectKey: "aptitude",
    subjectTitle: subjectTitleBySlug.get("aptitude") ?? "Aptitude",
    title: p.data.title,
    href: p.url,
    order: p.data.order ?? 999,
  }))
  return [...docsItems, ...aptitudeItems].sort(
    (a, b) => a.subjectKey.localeCompare(b.subjectKey) || a.order - b.order,
  )
}

export function resolveArticleMetaMap(): Record<
  string,
  { title: string; href: string; subjectKey: string }
> {
  const out: Record<string, { title: string; href: string; subjectKey: string }> =
    {}
  for (const page of publishedDocsPages) {
    const id = resolvePageId(page)
    const subjectKey = page.data.subject ?? page.slugs[0] ?? "general"
    const entry = { title: page.data.title, href: page.url, subjectKey }
    out[id] = entry
    out[page.url] = entry
  }
  for (const page of publishedAptitudePages) {
    const id = resolveAptitudePageId(page)
    const entry = { title: page.data.title, href: page.url, subjectKey: "aptitude" }
    out[id] = entry
    out[page.url] = entry
  }
  return out
}

export async function requireWorkspaceApiAuth(rateKey?: string, maxReq = 90) {
  const identity = await getServerIdentityContext()
  if (!identity.user) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: appError("UNAUTHENTICATED") },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      ),
    }
  }
  if (isMfaGateState(identity.state) || identity.currentAssurance !== "aal2") {
    return {
      ok: false as const,
      response: NextResponse.json(
        {
          error: {
            ...appError("FORBIDDEN"),
            message: "Mandatory two-factor verification (AAL2) is required.",
          },
        },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      ),
    }
  }
  if (identity.state === "onboarding_required") {
    return {
      ok: false as const,
      response: NextResponse.json(
        {
          error: {
            ...appError("FORBIDDEN"),
            message: "Complete onboarding before using the workspace.",
          },
        },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      ),
    }
  }

  if (rateKey) {
    const rate = await enforceServerRateLimit(
      `workspace:${rateKey}:${identity.user.id}`,
      maxReq,
      60,
    )
    if (!rate.allowed) {
      return {
        ok: false as const,
        response: NextResponse.json(
          { error: appError("RATE_LIMITED", { retryAfter: rate.retryAfterSeconds }) },
          { status: 429, headers: { "Cache-Control": "no-store" } },
        ),
      }
    }
  }

  return {
    ok: true as const,
    userId: identity.user.id,
    identity,
  }
}

export function noStoreJson(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  })
}

export async function emitWorkspaceDomainEvent(
  userId: string,
  eventType: SecurityEventType,
  metadata?: Record<string, Json | undefined>,
) {
  await recordSecurityEvent({
    userId,
    eventType,
    outcome: "success",
    metadata,
  })
}

export function mapNotebookRow(row: Tables["notebooks"]["Row"]): NotebookRecord {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    description: row.description,
    iconKey: row.icon_key as WorkspaceIconKey,
    colorKey: row.color_key as WorkspaceColorKey,
    sortOrder: row.sort_order,
    isFavorite: row.is_favorite,
    archivedAt: row.archived_at,
    deletedAt: row.deleted_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapFolderRow(
  row: Tables["notebook_folders"]["Row"],
): NotebookFolderRecord {
  return {
    id: row.id,
    userId: row.user_id,
    notebookId: row.notebook_id,
    parentFolderId: row.parent_folder_id,
    name: row.name,
    sortOrder: row.sort_order,
    deletedAt: row.deleted_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapNoteRow(row: Tables["notes"]["Row"]): NoteRecord {
  return {
    id: row.id,
    userId: row.user_id,
    notebookId: row.notebook_id,
    folderId: row.folder_id,
    title: row.title,
    bodyMarkdown: row.body_markdown,
    tags: row.tags ?? [],
    revision: row.revision,
    isFavorite: row.is_favorite,
    archivedAt: row.archived_at,
    deletedAt: row.deleted_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapNoteSummaryRow(
  row: Pick<
    Tables["notes"]["Row"],
    | "id"
    | "user_id"
    | "notebook_id"
    | "folder_id"
    | "title"
    | "body_markdown"
    | "tags"
    | "revision"
    | "is_favorite"
    | "archived_at"
    | "deleted_at"
    | "created_at"
    | "updated_at"
  >,
): NoteSummaryRecord {
  return {
    id: row.id,
    userId: row.user_id,
    notebookId: row.notebook_id,
    folderId: row.folder_id,
    title: row.title,
    excerpt: extractMarkdownExcerpt(row.body_markdown),
    tags: row.tags ?? [],
    revision: row.revision,
    isFavorite: row.is_favorite,
    archivedAt: row.archived_at,
    deletedAt: row.deleted_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapRevisionRow(
  row: Tables["note_revisions"]["Row"],
): NoteRevisionRecord {
  return {
    id: row.id,
    userId: row.user_id,
    noteId: row.note_id,
    revision: row.revision,
    title: row.title,
    bodyMarkdown: row.body_markdown,
    tags: row.tags ?? [],
    source: row.source as NoteRevisionRecord["source"],
    changeSummary: row.change_summary,
    createdAt: row.created_at,
  }
}

export function mapBookmarkRow(row: Tables["bookmarks"]["Row"]): BookmarkRecord {
  return {
    id: row.id,
    userId: row.user_id,
    targetType: row.target_type as BookmarkRecord["targetType"],
    targetKey: row.target_key,
    title: row.title,
    subtitle: row.subtitle,
    subjectKey: row.subject_key,
    href: row.href,
    tags: row.tags ?? [],
    createdAt: row.created_at,
  }
}

export function mapCollectionRow(
  row: Tables["collections"]["Row"],
  itemCount?: number,
): CollectionRecord {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    description: row.description,
    iconKey: row.icon_key as WorkspaceIconKey,
    colorKey: row.color_key as WorkspaceColorKey,
    isPinned: row.is_pinned,
    isFavorite: row.is_favorite,
    revision: row.revision,
    itemCount,
    archivedAt: row.archived_at,
    deletedAt: row.deleted_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapCollectionItemRow(
  row: Tables["collection_items"]["Row"],
): CollectionItemRecord {
  return {
    id: row.id,
    userId: row.user_id,
    collectionId: row.collection_id,
    itemType: row.item_type as CollectionItemRecord["itemType"],
    itemKey: row.item_key,
    title: row.title,
    subtitle: row.subtitle,
    href: row.href,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
  }
}

export function mapHighlightRow(
  row: Tables["article_highlights"]["Row"],
): ArticleHighlightRecord {
  const anchor = (row.anchor ?? {}) as Record<string, unknown>
  return {
    id: row.id,
    userId: row.user_id,
    articleKey: row.article_key,
    headingKey: row.heading_key,
    selectedText: row.selected_text,
    anchor: {
      version: 1,
      articleKey:
        typeof anchor.articleKey === "string"
          ? anchor.articleKey
          : row.article_key,
      headingKey:
        typeof anchor.headingKey === "string" ? anchor.headingKey : row.heading_key,
      exact:
        typeof anchor.exact === "string" ? anchor.exact : row.selected_text,
      prefix: typeof anchor.prefix === "string" ? anchor.prefix : "",
      suffix: typeof anchor.suffix === "string" ? anchor.suffix : "",
      startOffset:
        typeof anchor.startOffset === "number" ? anchor.startOffset : 0,
      endOffset:
        typeof anchor.endOffset === "number"
          ? anchor.endOffset
          : row.selected_text.length,
    },
    anchorVersion: row.anchor_version,
    articleRevision: row.article_revision,
    categoryKey: row.category_key as ArticleHighlightRecord["categoryKey"],
    annotation: row.annotation,
    linkedNoteId: row.linked_note_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapHistoryRow(
  row: Tables["reading_history"]["Row"],
): ReadingHistoryRecord {
  return {
    id: row.id,
    userId: row.user_id,
    articleKey: row.article_key,
    headingKey: row.heading_key,
    scrollRatio: Number(row.scroll_ratio ?? 0),
    status: row.status as ReadingHistoryRecord["status"],
    visitCount: row.visit_count,
    firstVisitedAt: row.first_visited_at,
    lastVisitedAt: row.last_visited_at,
  }
}

export function mapProgressRow(
  row: Tables["learning_progress"]["Row"],
): LearningProgressRecord {
  return {
    userId: row.user_id,
    articleKey: row.article_key,
    subjectKey: row.subject_key,
    status: row.status as LearningProgressRecord["status"],
    startedAt: row.started_at,
    completedAt: row.completed_at,
    lastReviewedAt: row.last_reviewed_at,
    updatedAt: row.updated_at,
  }
}

export function mapStudySessionRow(
  row: Tables["study_sessions"]["Row"],
): StudySessionRecord {
  return {
    id: row.id,
    userId: row.user_id,
    subjectKey: row.subject_key,
    articleKey: row.article_key,
    noteId: row.note_id,
    sessionType: row.session_type as StudySessionRecord["sessionType"],
    presetMinutes: row.preset_minutes,
    breakMinutes: row.break_minutes,
    status: row.status as StudySessionRecord["status"],
    startedAt: row.started_at,
    endedAt: row.ended_at,
    lastResumedAt: row.last_resumed_at,
    activeDurationSeconds: row.active_duration_seconds,
    isManualOverride: row.is_manual_override,
    reflection: row.reflection,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapStudyTaskRow(
  row: Tables["study_tasks"]["Row"],
): StudyTaskRecord {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description,
    subjectKey: row.subject_key,
    articleKey: row.article_key,
    noteId: row.note_id,
    plannedDate: row.planned_date,
    scheduledAt: row.scheduled_at,
    estimatedMinutes: row.estimated_minutes,
    priority: row.priority as StudyTaskRecord["priority"],
    status: row.status as StudyTaskRecord["status"],
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function mapKnowledgeLinkRow(
  row: Tables["knowledge_links"]["Row"],
): KnowledgeLinkRecord {
  return {
    id: row.id,
    userId: row.user_id,
    sourceType: row.source_type as KnowledgeLinkRecord["sourceType"],
    sourceId: row.source_id,
    targetType: row.target_type as KnowledgeLinkRecord["targetType"],
    targetId: row.target_id,
    targetLabel: row.target_label,
    createdAt: row.created_at,
  }
}

export function mapWorkspacePreferencesRow(
  userId: string,
  row: Tables["workspace_preferences"]["Row"] | null,
): WorkspacePreferencesRecord {
  return {
    userId,
    pauseReadingHistory: row?.pause_reading_history ?? false,
    editorMode: (row?.editor_mode ??
      "split") as WorkspacePreferencesRecord["editorMode"],
    localDraftsEnabled: row?.local_drafts_enabled ?? true,
    weeklyStudyTargetMinutes: row?.weekly_study_target_minutes ?? null,
    updatedAt: row?.updated_at ?? new Date().toISOString(),
  }
}

export function mapProposalRow(
  row: Tables["workspace_mutation_proposals"]["Row"],
): WorkspaceMutationProposalRecord {
  return {
    id: row.id,
    userId: row.user_id,
    grantId: row.grant_id,
    clientId: row.client_id,
    clientName: row.client_name,
    operation: row.operation,
    resourceType: row.resource_type as WorkspaceMutationProposalRecord["resourceType"],
    resourceId: row.resource_id,
    expectedRevision: row.expected_revision,
    summary: row.summary,
    payload: (row.payload ?? {}) as Record<string, unknown>,
    status: row.status as WorkspaceMutationProposalRecord["status"],
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    resolvedAt: row.resolved_at,
  }
}

/** Resolve markdown references into validated knowledge link payloads (resolving note titles to owner note IDs). */
export async function resolveNoteLinksPayload(
  userId: string,
  markdown: string,
): Promise<Array<{ targetType: string; targetId: string; targetLabel: string }>> {
  const refs = extractKnowledgeReferences(markdown)
  if (refs.length === 0) return []

  const supabase = await createSupabaseServerClient()
  const { data: userNotes } = await supabase
    .from("notes")
    .select("id, title")
    .eq("user_id", userId)
    .is("deleted_at", null)
    .limit(500)

  const byId = new Map((userNotes ?? []).map((n) => [n.id.toLowerCase(), n]))
  const byTitle = new Map(
    (userNotes ?? []).map((n) => [n.title.trim().toLowerCase(), n]),
  )

  const resolved: Array<{
    targetType: string
    targetId: string
    targetLabel: string
  }> = []
  for (const ref of refs) {
    if (ref.targetType === "article") {
      resolved.push({
        targetType: "article",
        targetId: ref.targetKey,
        targetLabel: ref.displayLabel,
      })
    } else if (ref.targetType === "note") {
      const match =
        byId.get(ref.targetKey.toLowerCase()) ??
        byTitle.get(ref.targetKey.toLowerCase())
      if (match) {
        resolved.push({
          targetType: "note",
          targetId: match.id,
          targetLabel: ref.displayLabel === ref.targetKey ? match.title : ref.displayLabel,
        })
      }
    }
  }
  return resolved
}

export async function getWorkspaceSidebarDataServer(userId: string) {
  const supabase = await createSupabaseServerClient()
  const [nbRes, colRes, notesRes] = await Promise.all([
    supabase
      .from("notebooks")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true })
      .order("updated_at", { ascending: false })
      .limit(40),
    supabase
      .from("collections")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("is_pinned", { ascending: false })
      .order("updated_at", { ascending: false })
      .limit(30),
    supabase
      .from("notes")
      .select(
        "id, user_id, notebook_id, folder_id, title, body_markdown, tags, revision, is_favorite, archived_at, deleted_at, created_at, updated_at",
      )
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false })
      .limit(20),
  ])

  const notebooks = (nbRes.data ?? []).map(mapNotebookRow)
  const collections = (colRes.data ?? []).map((row) => mapCollectionRow(row))
  const recentNotes = (notesRes.data ?? []).map((row) => ({
    ...mapNoteSummaryRow(row),
    excerpt: "",
  }))

  return { notebooks, collections, recentNotes }
}

export async function getWorkspaceSummaryServer(
  userId: string,
  heatmapRange: HeatmapRange = "12w",
) {
  const supabase = await createSupabaseServerClient()
  const [
    nbRes,
    notesRes,
    bmRes,
    colRes,
    colItemsRes,
    hlCountRes,
    histRes,
    progRes,
    sessionsRes,
    tasksRes,
    prefsRes,
    interestsRes,
    wsPrefsRes,
    proposalsRes,
  ] = await Promise.all([
    supabase
      .from("notebooks")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true })
      .order("updated_at", { ascending: false })
      .limit(50),
    supabase
      .from("notes")
      .select(
        "id, user_id, notebook_id, folder_id, title, body_markdown, tags, revision, is_favorite, archived_at, deleted_at, created_at, updated_at",
      )
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false })
      .limit(60),
    supabase
      .from("bookmarks")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("collections")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("is_pinned", { ascending: false })
      .order("updated_at", { ascending: false })
      .limit(30),
    supabase
      .from("collection_items")
      .select("collection_id")
      .eq("user_id", userId)
      .limit(500),
    supabase
      .from("article_highlights")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),
    supabase
      .from("reading_history")
      .select("*")
      .eq("user_id", userId)
      .order("last_visited_at", { ascending: false })
      .limit(30),
    supabase.from("learning_progress").select("*").eq("user_id", userId),
    supabase
      .from("study_sessions")
      .select("*")
      .eq("user_id", userId)
      .order("started_at", { ascending: false })
      .limit(200),
    supabase
      .from("study_tasks")
      .select("*")
      .eq("user_id", userId)
      .neq("status", "cancelled")
      .order("planned_date", { ascending: true })
      .limit(60),
    supabase
      .from("user_preferences")
      .select("timezone, daily_study_minutes")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("user_interests")
      .select("subject_key")
      .eq("user_id", userId),
    supabase
      .from("workspace_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("workspace_mutation_proposals")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(20),
  ])

  const countByCollection = new Map<string, number>()
  for (const item of colItemsRes.data ?? []) {
    countByCollection.set(
      item.collection_id,
      (countByCollection.get(item.collection_id) ?? 0) + 1,
    )
  }

  const notebooks = (nbRes.data ?? []).map(mapNotebookRow)
  const notes = (notesRes.data ?? []).map(mapNoteSummaryRow)
  const bookmarks = (bmRes.data ?? []).map(mapBookmarkRow)
  const collections = (colRes.data ?? []).map((row) =>
    mapCollectionRow(row, countByCollection.get(row.id) ?? 0),
  )
  const readingHistory = (histRes.data ?? []).map(mapHistoryRow)
  const progressRecords = (progRes.data ?? []).map(mapProgressRow)
  const sessions = (sessionsRes.data ?? []).map(mapStudySessionRow)
  const tasks = (tasksRes.data ?? []).map(mapStudyTaskRow)
  const eligibleArticles = getEligibleArticlesCatalog()
  const preferredSubjects = (interestsRes.data ?? []).map((i) => i.subject_key)

  const subjectProgress = computeSubjectProgressSummaries(
    eligibleArticles,
    progressRecords,
  )
  const continueLearning = buildContinueLearningQueue({
    eligibleArticles,
    progressRecords,
    readingHistory,
    pendingTasks: tasks.filter((t) => t.status === "pending"),
    preferredSubjects,
    limit: 6,
  })

  const totalStudySeconds = sessions
    .filter((s) => s.status === "completed")
    .reduce((acc, s) => acc + s.activeDurationSeconds, 0)

  const activeSession =
    sessions.find((s) => s.status === "active" || s.status === "paused") ?? null

  const heatmap = buildLearningHeatmap({
    range: heatmapRange,
    timezone: prefsRes.data?.timezone ?? "UTC",
    activities: [
      ...sessions
        .filter((s) => s.status === "completed")
        .map((s) => ({
          occurredAt: s.endedAt ?? s.startedAt,
          studyMinutes: Math.round(s.activeDurationSeconds / 60),
          eventCount: 1,
        })),
      ...progressRecords
        .filter((p) => p.completedAt)
        .map((p) => ({
          occurredAt: p.completedAt!,
          studyMinutes: 0,
          eventCount: 1,
        })),
      ...notes.map((n) => ({
        occurredAt: n.updatedAt,
        studyMinutes: 0,
        eventCount: 1,
      })),
    ],
  })

  return {
    counts: {
      notebooks: notebooks.length,
      notes: notes.length,
      bookmarks: bookmarks.length,
      collections: collections.length,
      highlights: hlCountRes.count ?? 0,
      completedTopics: progressRecords.filter((p) => p.status === "completed")
        .length,
      totalEligibleTopics: eligibleArticles.length,
      totalStudySeconds,
      pendingTasks: tasks.filter((t) => t.status === "pending").length,
    },
    studyGoal: {
      dailyStudyMinutes: prefsRes.data?.daily_study_minutes ?? null,
      timezone: prefsRes.data?.timezone ?? "UTC",
      preferredSubjects,
    },
    preferences: mapWorkspacePreferencesRow(userId, wsPrefsRes.data ?? null),
    activeSession,
    notebooks,
    recentNotes: notes.slice(0, 8),
    recentBookmarks: bookmarks.slice(0, 8),
    pinnedCollections: collections.filter((c) => c.isPinned).slice(0, 6),
    allCollections: collections,
    readingHistory: readingHistory.slice(0, 8),
    continueLearning,
    subjectProgress,
    upcomingTasks: tasks.filter((t) => t.status === "pending").slice(0, 8),
    heatmap,
    pendingProposals: (proposalsRes.data ?? []).map(mapProposalRow),
    articleTitles: resolveArticleMetaMap(),
  }
}

export async function getNotebookTreeDataServer(
  userId: string,
  notebookId?: string,
) {
  const supabase = await createSupabaseServerClient()
  const [nbRes, folderRes, notesRes] = await Promise.all([
    supabase
      .from("notebooks")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .order("sort_order", { ascending: true })
      .order("updated_at", { ascending: false }),
    notebookId
      ? supabase
          .from("notebook_folders")
          .select("*")
          .eq("user_id", userId)
          .eq("notebook_id", notebookId)
          .is("deleted_at", null)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true })
      : supabase
          .from("notebook_folders")
          .select("*")
          .eq("user_id", userId)
          .is("deleted_at", null)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true }),
    notebookId
      ? supabase
          .from("notes")
          .select(
            "id, user_id, notebook_id, folder_id, title, body_markdown, tags, revision, is_favorite, archived_at, deleted_at, created_at, updated_at",
          )
          .eq("user_id", userId)
          .eq("notebook_id", notebookId)
          .is("deleted_at", null)
          .order("updated_at", { ascending: false })
      : supabase
          .from("notes")
          .select(
            "id, user_id, notebook_id, folder_id, title, body_markdown, tags, revision, is_favorite, archived_at, deleted_at, created_at, updated_at",
          )
          .eq("user_id", userId)
          .is("deleted_at", null)
          .order("updated_at", { ascending: false })
          .limit(200),
  ])

  return {
    notebooks: (nbRes.data ?? []).map(mapNotebookRow),
    folders: (folderRes.data ?? []).map(mapFolderRow),
    notes: (notesRes.data ?? []).map(mapNoteSummaryRow),
  }
}

export async function getNoteDetailServer(userId: string, noteId: string) {
  const supabase = await createSupabaseServerClient()
  const [noteRes, revRes, backlinksRes, outgoingRes] = await Promise.all([
    supabase
      .from("notes")
      .select("*")
      .eq("id", noteId)
      .eq("user_id", userId)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("note_revisions")
      .select("*")
      .eq("note_id", noteId)
      .eq("user_id", userId)
      .order("revision", { ascending: false })
      .limit(50),
    supabase
      .from("knowledge_links")
      .select("*")
      .eq("user_id", userId)
      .eq("target_type", "note")
      .eq("target_id", noteId),
    supabase
      .from("knowledge_links")
      .select("*")
      .eq("user_id", userId)
      .eq("source_type", "note")
      .eq("source_id", noteId),
  ])

  if (!noteRes.data) return null

  const backlinkNoteIds = (backlinksRes.data ?? [])
    .filter((l) => l.source_type === "note")
    .map((l) => l.source_id)

  const backlinkNotesRes =
    backlinkNoteIds.length > 0
      ? await supabase
          .from("notes")
          .select("id, title, updated_at")
          .eq("user_id", userId)
          .is("deleted_at", null)
          .in("id", backlinkNoteIds)
      : { data: [] }

  return {
    note: mapNoteRow(noteRes.data),
    revisions: (revRes.data ?? []).map(mapRevisionRow),
    backlinks: (backlinkNotesRes.data ?? []).map((n) => ({
      id: n.id,
      title: n.title,
      updatedAt: n.updated_at,
    })),
    outgoingLinks: (outgoingRes.data ?? []).map(mapKnowledgeLinkRow),
    articleTitles: resolveArticleMetaMap(),
  }
}

export async function getKnowledgeGraphServer(userId: string) {
  const supabase = await createSupabaseServerClient()
  const [nbRes, notesRes, colRes, itemsRes, linksRes] = await Promise.all([
    supabase
      .from("notebooks")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .limit(40),
    supabase
      .from("notes")
      .select(
        "id, user_id, notebook_id, folder_id, title, body_markdown, tags, revision, is_favorite, archived_at, deleted_at, created_at, updated_at",
      )
      .eq("user_id", userId)
      .is("deleted_at", null)
      .limit(100),
    supabase
      .from("collections")
      .select("*")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .limit(30),
    supabase.from("collection_items").select("*").eq("user_id", userId).limit(200),
    supabase.from("knowledge_links").select("*").eq("user_id", userId).limit(300),
  ])

  return buildPersonalKnowledgeGraph({
    notebooks: (nbRes.data ?? []).map(mapNotebookRow),
    notes: (notesRes.data ?? []).map(mapNoteSummaryRow),
    collections: (colRes.data ?? []).map((c) => mapCollectionRow(c)),
    collectionItems: (itemsRes.data ?? []).map(mapCollectionItemRow),
    links: (linksRes.data ?? []).map(mapKnowledgeLinkRow),
    articleTitles: resolveArticleMetaMap(),
  })
}
