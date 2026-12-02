import type { Database } from "@rabit/database"
import type { WorkspaceMcpAdapter } from "@rabit/mcp-core"
import { McpPolicyError } from "@rabit/mcp-core"
import {
  buildLearningHeatmap,
  buildPersonalKnowledgeGraph,
  extractKnowledgeReferences,
  extractMarkdownExcerpt,
  type ArticleHighlightRecord,
  type BookmarkRecord,
  type CollectionItemRecord,
  type CollectionRecord,
  type HighlightCategoryKey,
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
} from "@rabit/workspace"
import type { SupabaseClient } from "@supabase/supabase-js"

type Tables = Database["public"]["Tables"]

function mapNotebook(row: Tables["notebooks"]["Row"]): NotebookRecord {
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

function mapFolder(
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

function mapNote(row: Tables["notes"]["Row"]): NoteRecord {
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

function mapNoteSummary(row: Tables["notes"]["Row"]): NoteSummaryRecord {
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

function mapRevision(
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

function mapBookmark(row: Tables["bookmarks"]["Row"]): BookmarkRecord {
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

function mapCollection(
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

function mapCollectionItem(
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

function mapHighlight(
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
        typeof anchor.headingKey === "string"
          ? anchor.headingKey
          : row.heading_key,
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
    categoryKey: row.category_key as HighlightCategoryKey,
    annotation: row.annotation,
    linkedNoteId: row.linked_note_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapHistory(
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

function mapProgress(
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

function mapStudySession(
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

function mapStudyTask(row: Tables["study_tasks"]["Row"]): StudyTaskRecord {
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

function mapKnowledgeLink(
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

function mapProposal(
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

export function createSupabaseWorkspaceAdapter(
  admin: SupabaseClient<Database> | null,
): WorkspaceMcpAdapter {
  const db = () => {
    if (!admin) {
      throw new McpPolicyError(
        "SERVICE_UNAVAILABLE",
        "Supabase workspace adapter is unavailable.",
        503,
      )
    }
    return admin
  }

  return {
    isConfigured: () => Boolean(admin),

    async getOverview(userId) {
      const client = db()
      const [nbC, noteC, bmC, colC, hlC, progRes, sessRes, taskC, prefRes] =
        await Promise.all([
          client
            .from("notebooks")
            .select("id", { count: "exact", head: true })
            .eq("user_id", userId)
            .is("deleted_at", null),
          client
            .from("notes")
            .select("id", { count: "exact", head: true })
            .eq("user_id", userId)
            .is("deleted_at", null),
          client
            .from("bookmarks")
            .select("id", { count: "exact", head: true })
            .eq("user_id", userId),
          client
            .from("collections")
            .select("id", { count: "exact", head: true })
            .eq("user_id", userId)
            .is("deleted_at", null),
          client
            .from("article_highlights")
            .select("id", { count: "exact", head: true })
            .eq("user_id", userId),
          client
            .from("learning_progress")
            .select("status")
            .eq("user_id", userId)
            .eq("status", "completed"),
          client
            .from("study_sessions")
            .select("*")
            .eq("user_id", userId)
            .limit(200),
          client
            .from("study_tasks")
            .select("id", { count: "exact", head: true })
            .eq("user_id", userId)
            .eq("status", "pending"),
          client
            .from("user_preferences")
            .select("timezone, daily_study_minutes")
            .eq("user_id", userId)
            .maybeSingle(),
        ])

      const sessions = (sessRes.data ?? []).map(mapStudySession)
      const totalStudySeconds = sessions
        .filter((s) => s.status === "completed")
        .reduce((acc, s) => acc + s.activeDurationSeconds, 0)
      const activeSession =
        sessions.find((s) => s.status === "active" || s.status === "paused") ??
        null

      return {
        counts: {
          notebooks: nbC.count ?? 0,
          notes: noteC.count ?? 0,
          bookmarks: bmC.count ?? 0,
          collections: colC.count ?? 0,
          highlights: hlC.count ?? 0,
          completedTopics: (progRes.data ?? []).length,
          totalStudySeconds,
          pendingTasks: taskC.count ?? 0,
        },
        timezone: prefRes.data?.timezone ?? "UTC",
        dailyStudyMinutes: prefRes.data?.daily_study_minutes ?? null,
        activeSession,
      }
    },

    async listNotebooks(userId) {
      const { data } = await db()
        .from("notebooks")
        .select("*")
        .eq("user_id", userId)
        .is("deleted_at", null)
        .order("sort_order", { ascending: true })
      return (data ?? []).map(mapNotebook)
    },

    async getNotebookTree(userId, notebookId) {
      const client = db()
      const [nbRes, folderRes, noteRes] = await Promise.all([
        client
          .from("notebooks")
          .select("*")
          .eq("id", notebookId)
          .eq("user_id", userId)
          .is("deleted_at", null)
          .maybeSingle(),
        client
          .from("notebook_folders")
          .select("*")
          .eq("notebook_id", notebookId)
          .eq("user_id", userId)
          .is("deleted_at", null)
          .order("sort_order", { ascending: true }),
        client
          .from("notes")
          .select("*")
          .eq("notebook_id", notebookId)
          .eq("user_id", userId)
          .is("deleted_at", null)
          .order("updated_at", { ascending: false })
          .limit(100),
      ])
      return {
        notebook: nbRes.data ? mapNotebook(nbRes.data) : null,
        folders: (folderRes.data ?? []).map(mapFolder),
        notes: (noteRes.data ?? []).map(mapNoteSummary),
      }
    },

    async createNotebook(userId, input) {
      const { data, error } = await db()
        .from("notebooks")
        .insert({
          user_id: userId,
          name: input.name,
          description: input.description ?? "",
          icon_key: input.iconKey ?? "notebook",
          color_key: input.colorKey ?? "graphite",
        })
        .select("*")
        .single()
      if (error || !data) {
        throw new McpPolicyError(
          "UNKNOWN_ERROR",
          error?.message ?? "Failed to create notebook.",
          500,
        )
      }
      return mapNotebook(data)
    },

    async updateNotebook(userId, notebookId, patch) {
      const update: Tables["notebooks"]["Update"] = {}
      if (patch.name !== undefined) update.name = patch.name
      if (patch.description !== undefined)
        update.description = patch.description
      if (patch.iconKey !== undefined) update.icon_key = patch.iconKey
      if (patch.colorKey !== undefined) update.color_key = patch.colorKey
      if (patch.isFavorite !== undefined) update.is_favorite = patch.isFavorite

      const { data } = await db()
        .from("notebooks")
        .update(update)
        .eq("id", notebookId)
        .eq("user_id", userId)
        .is("deleted_at", null)
        .select("*")
        .maybeSingle()
      return data ? mapNotebook(data) : null
    },

    async createFolder(userId, input) {
      const { data, error } = await db()
        .from("notebook_folders")
        .insert({
          user_id: userId,
          notebook_id: input.notebookId,
          parent_folder_id: input.parentFolderId ?? null,
          name: input.name,
        })
        .select("*")
        .single()
      if (error || !data) {
        throw new McpPolicyError(
          "VALIDATION_ERROR",
          error?.message ?? "Could not create folder.",
          400,
        )
      }
      return mapFolder(data)
    },

    async moveFolder(userId, folderId, parentFolderId) {
      const { data, error } = await db()
        .from("notebook_folders")
        .update({ parent_folder_id: parentFolderId })
        .eq("id", folderId)
        .eq("user_id", userId)
        .is("deleted_at", null)
        .select("*")
        .maybeSingle()
      if (error) {
        throw new McpPolicyError("VALIDATION_ERROR", error.message, 400)
      }
      return data ? mapFolder(data) : null
    },

    async listNotes(userId, filter) {
      let query = db()
        .from("notes")
        .select("*")
        .eq("user_id", userId)
        .is("deleted_at", null)
        .order("updated_at", { ascending: false })
        .limit(filter?.limit ?? 25)
      if (filter?.notebookId) query = query.eq("notebook_id", filter.notebookId)
      if (filter?.favoritesOnly) query = query.eq("is_favorite", true)
      const { data } = await query
      return (data ?? []).map(mapNoteSummary)
    },

    async getNote(userId, noteId) {
      const { data } = await db()
        .from("notes")
        .select("*")
        .eq("id", noteId)
        .eq("user_id", userId)
        .is("deleted_at", null)
        .maybeSingle()
      return data ? mapNote(data) : null
    },

    async searchPrivateNotes(userId, query, limit = 20) {
      const clean = query.trim().toLowerCase()
      if (!clean) return []
      const [notesRes, nbRes, bmRes] = await Promise.all([
        db()
          .from("notes")
          .select("id, title, body_markdown, notebook_id")
          .eq("user_id", userId)
          .is("deleted_at", null)
          .or(`title.ilike.%${clean}%,body_markdown.ilike.%${clean}%`)
          .limit(limit),
        db()
          .from("notebooks")
          .select("id, name, description")
          .eq("user_id", userId)
          .is("deleted_at", null)
          .ilike("name", `%${clean}%`)
          .limit(8),
        db()
          .from("bookmarks")
          .select("id, title, subtitle, href, target_type")
          .eq("user_id", userId)
          .ilike("title", `%${clean}%`)
          .limit(8),
      ])

      const hits = [
        ...(notesRes.data ?? []).map((n) => ({
          resourceType: "note",
          resourceId: n.id,
          title: n.title,
          subtitle: "Personal note",
          excerpt: extractMarkdownExcerpt(n.body_markdown),
          href: `/workspace/notes/${n.id}`,
          rank: 1,
        })),
        ...(nbRes.data ?? []).map((nb) => ({
          resourceType: "notebook",
          resourceId: nb.id,
          title: nb.name,
          subtitle: "Notebook",
          excerpt: nb.description,
          href: `/workspace/notebooks/${nb.id}`,
          rank: 0.9,
        })),
        ...(bmRes.data ?? []).map((b) => ({
          resourceType: "bookmark",
          resourceId: b.id,
          title: b.title,
          subtitle: `Bookmark · ${b.target_type}`,
          excerpt: b.subtitle,
          href: b.href,
          rank: 0.8,
        })),
      ]
      return hits.slice(0, limit)
    },

    async createNote(userId, input) {
      const client = db()
      const { data, error } = await client
        .from("notes")
        .insert({
          user_id: userId,
          notebook_id: input.notebookId ?? null,
          folder_id: input.folderId ?? null,
          title: input.title,
          body_markdown: input.bodyMarkdown,
          tags: input.tags ?? [],
          revision: 1,
        })
        .select("*")
        .single()
      if (error || !data) {
        throw new McpPolicyError(
          "UNKNOWN_ERROR",
          error?.message ?? "Could not create note.",
          500,
        )
      }
      await client.from("note_revisions").insert({
        user_id: userId,
        note_id: data.id,
        revision: 1,
        title: data.title,
        body_markdown: data.body_markdown,
        tags: data.tags,
        source: "initial",
        change_summary: "Created via MCP",
      })
      return mapNote(data)
    },

    async saveNote(userId, input) {
      const client = db()
      const { data: current } = await client
        .from("notes")
        .select("*")
        .eq("id", input.noteId)
        .eq("user_id", userId)
        .is("deleted_at", null)
        .maybeSingle()

      if (!current) return { note: null, conflict: false }
      if (current.revision !== input.expectedRevision) {
        return { note: null, conflict: true }
      }

      const nextRev = current.revision + 1
      const { data: updated, error } = await client
        .from("notes")
        .update({
          title: input.title,
          body_markdown: input.bodyMarkdown,
          tags: input.tags ?? current.tags,
          revision: nextRev,
        })
        .eq("id", input.noteId)
        .eq("user_id", userId)
        .eq("revision", input.expectedRevision)
        .select("*")
        .maybeSingle()

      if (error || !updated) return { note: null, conflict: true }

      const refs = extractKnowledgeReferences(input.bodyMarkdown)
      await Promise.all([
        client.from("note_revisions").insert({
          user_id: userId,
          note_id: updated.id,
          revision: nextRev,
          title: updated.title,
          body_markdown: updated.body_markdown,
          tags: updated.tags,
          source: "mcp_direct",
          change_summary: input.changeSummary ?? "Updated via MCP",
        }),
        client
          .from("knowledge_links")
          .delete()
          .eq("user_id", userId)
          .eq("source_type", "note")
          .eq("source_id", updated.id),
      ])

      if (refs.length > 0) {
        await client.from("knowledge_links").upsert(
          refs.map((r) => ({
            user_id: userId,
            source_type: "note",
            source_id: updated.id,
            target_type: r.targetType,
            target_id: r.targetKey,
            target_label: r.displayLabel,
          })),
          {
            onConflict: "user_id,source_type,source_id,target_type,target_id",
          },
        )
      }
      return { note: mapNote(updated), conflict: false }
    },

    async moveNote(userId, noteId, notebookId, folderId) {
      const { data } = await db()
        .from("notes")
        .update({ notebook_id: notebookId, folder_id: folderId })
        .eq("id", noteId)
        .eq("user_id", userId)
        .is("deleted_at", null)
        .select("*")
        .maybeSingle()
      return data ? mapNote(data) : null
    },

    async listNoteRevisions(userId, noteId) {
      const { data } = await db()
        .from("note_revisions")
        .select("*")
        .eq("note_id", noteId)
        .eq("user_id", userId)
        .order("revision", { ascending: false })
        .limit(50)
      return (data ?? []).map(mapRevision)
    },

    async createMutationProposal(input) {
      const expiresAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString()
      const { data, error } = await db()
        .from("workspace_mutation_proposals")
        .insert({
          user_id: input.userId,
          grant_id: input.grantId,
          client_id: input.clientId,
          client_name: input.clientName,
          operation: input.operation,
          resource_type: input.resourceType,
          resource_id: input.resourceId,
          expected_revision: input.expectedRevision ?? null,
          summary: input.summary,
          payload: input.payload as Database["public"]["Tables"]["workspace_mutation_proposals"]["Insert"]["payload"],
          status: "pending",
          expires_at: expiresAt,
        })
        .select("*")
        .single()
      if (error || !data) {
        throw new McpPolicyError(
          "UNKNOWN_ERROR",
          error?.message ?? "Failed to queue proposal.",
          500,
        )
      }
      return mapProposal(data)
    },

    async getNoteBacklinks(userId, noteId) {
      const client = db()
      const [inRes, outRes] = await Promise.all([
        client
          .from("knowledge_links")
          .select("source_id")
          .eq("user_id", userId)
          .eq("target_type", "note")
          .eq("target_id", noteId),
        client
          .from("knowledge_links")
          .select("*")
          .eq("user_id", userId)
          .eq("source_type", "note")
          .eq("source_id", noteId),
      ])

      const ids = (inRes.data ?? []).map((r) => r.source_id)
      const incomingNotes =
        ids.length > 0
          ? await client
              .from("notes")
              .select("id, title, updated_at")
              .eq("user_id", userId)
              .is("deleted_at", null)
              .in("id", ids)
          : { data: [] }

      return {
        incoming: (incomingNotes.data ?? []).map((n) => ({
          id: n.id,
          title: n.title,
          updatedAt: n.updated_at,
        })),
        outgoing: (outRes.data ?? []).map(mapKnowledgeLink),
      }
    },

    async getKnowledgeGraph(userId) {
      const client = db()
      const [nbRes, notesRes, colRes, itemsRes, linksRes] = await Promise.all([
        client
          .from("notebooks")
          .select("*")
          .eq("user_id", userId)
          .is("deleted_at", null)
          .limit(40),
        client
          .from("notes")
          .select("*")
          .eq("user_id", userId)
          .is("deleted_at", null)
          .limit(100),
        client
          .from("collections")
          .select("*")
          .eq("user_id", userId)
          .is("deleted_at", null)
          .limit(30),
        client
          .from("collection_items")
          .select("*")
          .eq("user_id", userId)
          .limit(200),
        client
          .from("knowledge_links")
          .select("*")
          .eq("user_id", userId)
          .limit(300),
      ])

      return buildPersonalKnowledgeGraph({
        notebooks: (nbRes.data ?? []).map(mapNotebook),
        notes: (notesRes.data ?? []).map(mapNoteSummary),
        collections: (colRes.data ?? []).map((c) => mapCollection(c)),
        collectionItems: (itemsRes.data ?? []).map(mapCollectionItem),
        links: (linksRes.data ?? []).map(mapKnowledgeLink),
      })
    },

    async listBookmarks(userId, filter) {
      let query = db()
        .from("bookmarks")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(200)
      if (filter?.targetType) query = query.eq("target_type", filter.targetType)
      if (filter?.subjectKey) query = query.eq("subject_key", filter.subjectKey)
      const { data } = await query
      return (data ?? []).map(mapBookmark)
    },

    async addBookmark(userId, input) {
      const client = db()
      const { data: existing } = await client
        .from("bookmarks")
        .select("*")
        .eq("user_id", userId)
        .eq("target_type", input.targetType)
        .eq("target_key", input.targetKey)
        .maybeSingle()
      if (existing) return mapBookmark(existing)

      const { data, error } = await client
        .from("bookmarks")
        .insert({
          user_id: userId,
          target_type: input.targetType,
          target_key: input.targetKey,
          title: input.title,
          subtitle: input.subtitle ?? "",
          subject_key: input.subjectKey ?? null,
          href: input.href,
          tags: input.tags ?? [],
        })
        .select("*")
        .single()
      if (error || !data) {
        throw new McpPolicyError(
          "UNKNOWN_ERROR",
          error?.message ?? "Failed to create bookmark.",
          500,
        )
      }
      return mapBookmark(data)
    },

    async removeBookmark(userId, bookmarkId) {
      const { data } = await db()
        .from("bookmarks")
        .delete()
        .eq("id", bookmarkId)
        .eq("user_id", userId)
        .select("id")
        .maybeSingle()
      return Boolean(data)
    },

    async listCollections(userId) {
      const { data } = await db()
        .from("collections")
        .select("*")
        .eq("user_id", userId)
        .is("deleted_at", null)
        .order("is_pinned", { ascending: false })
      return (data ?? []).map((c) => mapCollection(c))
    },

    async getCollection(userId, collectionId) {
      const client = db()
      const [cRes, iRes] = await Promise.all([
        client
          .from("collections")
          .select("*")
          .eq("id", collectionId)
          .eq("user_id", userId)
          .is("deleted_at", null)
          .maybeSingle(),
        client
          .from("collection_items")
          .select("*")
          .eq("collection_id", collectionId)
          .eq("user_id", userId)
          .order("sort_order", { ascending: true }),
      ])
      return {
        collection: cRes.data
          ? mapCollection(cRes.data, (iRes.data ?? []).length)
          : null,
        items: (iRes.data ?? []).map(mapCollectionItem),
      }
    },

    async createCollection(userId, input) {
      const { data, error } = await db()
        .from("collections")
        .insert({
          user_id: userId,
          name: input.name,
          description: input.description ?? "",
          icon_key: input.iconKey ?? "collections",
          color_key: input.colorKey ?? "graphite",
          is_pinned: input.isPinned ?? false,
        })
        .select("*")
        .single()
      if (error || !data) {
        throw new McpPolicyError(
          "UNKNOWN_ERROR",
          error?.message ?? "Could not create collection.",
          500,
        )
      }
      return mapCollection(data, 0)
    },

    async addToCollection(userId, input) {
      const { data, error } = await db()
        .from("collection_items")
        .insert({
          user_id: userId,
          collection_id: input.collectionId,
          item_type: input.itemType,
          item_key: input.itemKey,
          title: input.title,
          subtitle: input.subtitle ?? "",
          href: input.href,
        })
        .select("*")
        .single()
      if (error || !data) {
        throw new McpPolicyError(
          "CONFLICT",
          error?.message ?? "Could not add item to collection.",
          409,
        )
      }
      return mapCollectionItem(data)
    },

    async removeFromCollection(userId, collectionId, itemId) {
      const { data } = await db()
        .from("collection_items")
        .delete()
        .eq("id", itemId)
        .eq("collection_id", collectionId)
        .eq("user_id", userId)
        .select("id")
        .maybeSingle()
      return Boolean(data)
    },

    async listHighlights(userId, filter) {
      let query = db()
        .from("article_highlights")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(200)
      if (filter?.articleKey) query = query.eq("article_key", filter.articleKey)
      if (filter?.categoryKey)
        query = query.eq("category_key", filter.categoryKey)
      const { data } = await query
      return (data ?? []).map(mapHighlight)
    },

    async createHighlight(userId, input) {
      const { data, error } = await db()
        .from("article_highlights")
        .insert({
          user_id: userId,
          article_key: input.articleKey,
          heading_key: input.headingKey ?? null,
          selected_text: input.selectedText,
          anchor:
            input.anchor as unknown as Tables["article_highlights"]["Insert"]["anchor"],
          anchor_version: input.anchor.version,
          category_key: input.categoryKey ?? "neutral",
          annotation: input.annotation ?? "",
          linked_note_id: input.linkedNoteId ?? null,
        })
        .select("*")
        .single()
      if (error || !data) {
        throw new McpPolicyError(
          "UNKNOWN_ERROR",
          error?.message ?? "Could not create highlight.",
          500,
        )
      }
      return mapHighlight(data)
    },

    async updateHighlight(userId, highlightId, patch) {
      const update: Tables["article_highlights"]["Update"] = {}
      if (patch.categoryKey !== undefined)
        update.category_key = patch.categoryKey
      if (patch.annotation !== undefined) update.annotation = patch.annotation
      if (patch.linkedNoteId !== undefined)
        update.linked_note_id = patch.linkedNoteId

      const { data } = await db()
        .from("article_highlights")
        .update(update)
        .eq("id", highlightId)
        .eq("user_id", userId)
        .select("*")
        .maybeSingle()
      return data ? mapHighlight(data) : null
    },

    async listLearningProgress(userId) {
      const { data } = await db()
        .from("learning_progress")
        .select("*")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false })
      return (data ?? []).map(mapProgress)
    },

    async upsertLearningProgress(userId, input) {
      const now = new Date().toISOString()
      const { data: existing } = await db()
        .from("learning_progress")
        .select("*")
        .eq("user_id", userId)
        .eq("article_key", input.articleKey)
        .maybeSingle()

      const { data, error } = await db()
        .from("learning_progress")
        .upsert(
          {
            user_id: userId,
            article_key: input.articleKey,
            subject_key: input.subjectKey ?? existing?.subject_key ?? null,
            status: input.status,
            started_at:
              input.status === "not_started"
                ? null
                : (existing?.started_at ?? now),
            completed_at:
              input.status === "completed"
                ? (existing?.completed_at ?? now)
                : null,
            last_reviewed_at: now,
          },
          { onConflict: "user_id,article_key" },
        )
        .select("*")
        .single()
      if (error || !data) {
        throw new McpPolicyError(
          "UNKNOWN_ERROR",
          error?.message ?? "Could not update progress.",
          500,
        )
      }
      return mapProgress(data)
    },

    async listReadingHistory(userId, limit = 20) {
      const { data } = await db()
        .from("reading_history")
        .select("*")
        .eq("user_id", userId)
        .order("last_visited_at", { ascending: false })
        .limit(limit)
      return (data ?? []).map(mapHistory)
    },

    async getLearningActivity(userId, range) {
      const client = db()
      const [sessRes, progRes, prefRes] = await Promise.all([
        client
          .from("study_sessions")
          .select("*")
          .eq("user_id", userId)
          .eq("status", "completed")
          .limit(300),
        client
          .from("learning_progress")
          .select("*")
          .eq("user_id", userId)
          .eq("status", "completed"),
        client
          .from("user_preferences")
          .select("timezone")
          .eq("user_id", userId)
          .maybeSingle(),
      ])

      const sessions = (sessRes.data ?? []).map(mapStudySession)
      const progress = (progRes.data ?? []).map(mapProgress)
      const heatmap = buildLearningHeatmap({
        range,
        timezone: prefRes.data?.timezone ?? "UTC",
        activities: [
          ...sessions.map((s) => ({
            occurredAt: s.endedAt ?? s.startedAt,
            studyMinutes: Math.round(s.activeDurationSeconds / 60),
            eventCount: 1,
          })),
          ...progress
            .filter((p) => p.completedAt)
            .map((p) => ({
              occurredAt: p.completedAt!,
              studyMinutes: 0,
              eventCount: 1,
            })),
        ],
      })

      return {
        range,
        timezone: heatmap.timezone,
        totalStudyMinutes: heatmap.totalStudyMinutes,
        activeSessionsCount: sessions.length,
        completedTopicsCount: progress.length,
        activeDays: heatmap.activeDays,
      }
    },

    async getPreferredSubjects(userId) {
      const { data } = await db()
        .from("user_interests")
        .select("subject_key")
        .eq("user_id", userId)
      return (data ?? []).map((r) => r.subject_key)
    },

    async listStudySessions(userId, limit = 25) {
      const { data } = await db()
        .from("study_sessions")
        .select("*")
        .eq("user_id", userId)
        .order("started_at", { ascending: false })
        .limit(limit)
      return (data ?? []).map(mapStudySession)
    },

    async startStudySession(userId, input) {
      const client = db()
      const { data: existing } = await client
        .from("study_sessions")
        .select("id")
        .eq("user_id", userId)
        .in("status", ["active", "paused"])
        .maybeSingle()
      if (existing) {
        throw new McpPolicyError(
          "CONFLICT",
          "An active or paused study session already exists.",
          409,
        )
      }
      const now = new Date().toISOString()
      const { data, error } = await client
        .from("study_sessions")
        .insert({
          user_id: userId,
          subject_key: input.subjectKey ?? null,
          article_key: input.articleKey ?? null,
          note_id: input.noteId ?? null,
          session_type: input.sessionType,
          preset_minutes:
            input.sessionType === "stopwatch"
              ? null
              : (input.presetMinutes ?? 25),
          break_minutes:
            input.sessionType === "pomodoro"
              ? (input.breakMinutes ?? 5)
              : null,
          status: "active",
          started_at: now,
          last_resumed_at: now,
          active_duration_seconds: 0,
        })
        .select("*")
        .single()
      if (error || !data) {
        throw new McpPolicyError(
          "UNKNOWN_ERROR",
          error?.message ?? "Failed to start session.",
          500,
        )
      }
      await client.from("study_session_intervals").insert({
        user_id: userId,
        session_id: data.id,
        started_at: now,
      })
      return mapStudySession(data)
    },

    async transitionStudySession(userId, input) {
      const client = db()
      const { data: current } = await client
        .from("study_sessions")
        .select("*")
        .eq("id", input.sessionId)
        .eq("user_id", userId)
        .maybeSingle()
      if (!current) return null

      const now = new Date().toISOString()
      const nowMs = Date.parse(now)
      let delta = 0
      if (current.status === "active") {
        const anchor = Date.parse(current.last_resumed_at ?? current.started_at)
        delta = Number.isFinite(anchor)
          ? Math.max(0, Math.floor((nowMs - anchor) / 1000))
          : 0
        await client
          .from("study_session_intervals")
          .update({ ended_at: now, duration_seconds: delta })
          .eq("session_id", current.id)
          .eq("user_id", userId)
          .is("ended_at", null)
      }

      if (input.action === "pause") {
        if (current.status !== "active") {
          throw new McpPolicyError("CONFLICT", "Session is not active.", 409)
        }
        const { data } = await client
          .from("study_sessions")
          .update({
            status: "paused",
            active_duration_seconds: Math.min(
              86_400,
              current.active_duration_seconds + delta,
            ),
            last_resumed_at: null,
          })
          .eq("id", current.id)
          .eq("user_id", userId)
          .select("*")
          .maybeSingle()
        return data ? mapStudySession(data) : null
      }

      if (input.action === "resume") {
        if (current.status !== "paused") {
          throw new McpPolicyError("CONFLICT", "Session is not paused.", 409)
        }
        await client.from("study_session_intervals").insert({
          user_id: userId,
          session_id: current.id,
          started_at: now,
        })
        const { data } = await client
          .from("study_sessions")
          .update({
            status: "active",
            last_resumed_at: now,
          })
          .eq("id", current.id)
          .eq("user_id", userId)
          .select("*")
          .maybeSingle()
        return data ? mapStudySession(data) : null
      }

      if (current.status !== "active" && current.status !== "paused") {
        throw new McpPolicyError("CONFLICT", "Session already finalized.", 409)
      }
      const { data } = await client
        .from("study_sessions")
        .update({
          status: input.action === "complete" ? "completed" : "cancelled",
          ended_at: now,
          last_resumed_at: null,
          active_duration_seconds: Math.min(
            86_400,
            current.active_duration_seconds + delta,
          ),
          reflection: input.reflection ?? current.reflection,
        })
        .eq("id", current.id)
        .eq("user_id", userId)
        .select("*")
        .maybeSingle()
      return data ? mapStudySession(data) : null
    },

    async listStudyTasks(userId, status) {
      let query = db()
        .from("study_tasks")
        .select("*")
        .eq("user_id", userId)
        .order("planned_date", { ascending: true })
        .limit(200)
      if (status) query = query.eq("status", status)
      const { data } = await query
      return (data ?? []).map(mapStudyTask)
    },

    async createStudyTask(userId, input) {
      const { data, error } = await db()
        .from("study_tasks")
        .insert({
          user_id: userId,
          title: input.title,
          description: input.description ?? "",
          subject_key: input.subjectKey ?? null,
          article_key: input.articleKey ?? null,
          note_id: input.noteId ?? null,
          planned_date: input.plannedDate,
          estimated_minutes: input.estimatedMinutes ?? 30,
          priority: input.priority ?? "medium",
          status: "pending",
        })
        .select("*")
        .single()
      if (error || !data) {
        throw new McpPolicyError(
          "UNKNOWN_ERROR",
          error?.message ?? "Failed to create study task.",
          500,
        )
      }
      return mapStudyTask(data)
    },
  }
}
