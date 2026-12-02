import type {
  ArticleHighlightRecord,
  BookmarkRecord,
  BookmarkTargetType,
  CollectionItemRecord,
  CollectionItemType,
  CollectionRecord,
  HeatmapRange,
  HighlightAnchor,
  HighlightCategoryKey,
  KnowledgeLinkRecord,
  LearningProgressRecord,
  LearningProgressState,
  NotebookFolderRecord,
  NotebookRecord,
  NoteRecord,
  NoteRevisionRecord,
  NoteSummaryRecord,
  PersonalKnowledgeGraph,
  ReadingHistoryRecord,
  StudySessionRecord,
  StudySessionType,
  StudyTaskPriority,
  StudyTaskRecord,
  StudyTaskStatus,
  WorkspaceColorKey,
  WorkspaceIconKey,
  WorkspaceMutationProposalRecord,
} from "@rabit/workspace"
import { McpPolicyError, type ToolHandlerContext } from "../../contracts"

export interface WorkspaceOverviewSnapshot {
  counts: {
    notebooks: number
    notes: number
    bookmarks: number
    collections: number
    highlights: number
    completedTopics: number
    totalStudySeconds: number
    pendingTasks: number
  }
  timezone: string
  dailyStudyMinutes: number | null
  activeSession: StudySessionRecord | null
}

export interface WorkspaceMcpAdapter {
  isConfigured: () => boolean

  getOverview: (userId: string) => Promise<WorkspaceOverviewSnapshot>

  // Notebooks & folders
  listNotebooks: (userId: string) => Promise<NotebookRecord[]>
  getNotebookTree: (
    userId: string,
    notebookId: string,
  ) => Promise<{
    notebook: NotebookRecord | null
    folders: NotebookFolderRecord[]
    notes: NoteSummaryRecord[]
  }>
  createNotebook: (
    userId: string,
    input: {
      name: string
      description?: string
      iconKey?: WorkspaceIconKey
      colorKey?: WorkspaceColorKey
    },
  ) => Promise<NotebookRecord>
  updateNotebook: (
    userId: string,
    notebookId: string,
    patch: {
      name?: string
      description?: string
      iconKey?: WorkspaceIconKey
      colorKey?: WorkspaceColorKey
      isFavorite?: boolean
    },
  ) => Promise<NotebookRecord | null>
  createFolder: (
    userId: string,
    input: {
      notebookId: string
      parentFolderId?: string | null
      name: string
    },
  ) => Promise<NotebookFolderRecord>
  moveFolder: (
    userId: string,
    folderId: string,
    parentFolderId: string | null,
  ) => Promise<NotebookFolderRecord | null>

  // Notes & revisions & backlinks
  listNotes: (
    userId: string,
    filter?: { notebookId?: string; favoritesOnly?: boolean; limit?: number },
  ) => Promise<NoteSummaryRecord[]>
  getNote: (userId: string, noteId: string) => Promise<NoteRecord | null>
  searchPrivateNotes: (
    userId: string,
    query: string,
    limit?: number,
  ) => Promise<
    Array<{
      resourceType: string
      resourceId: string
      title: string
      subtitle: string
      excerpt: string
      href: string
      rank: number
    }>
  >
  createNote: (
    userId: string,
    input: {
      notebookId?: string | null
      folderId?: string | null
      title: string
      bodyMarkdown: string
      tags?: string[]
    },
  ) => Promise<NoteRecord>
  saveNote: (
    userId: string,
    input: {
      noteId: string
      expectedRevision: number
      title: string
      bodyMarkdown: string
      tags?: string[]
      changeSummary?: string
    },
  ) => Promise<{ note: NoteRecord | null; conflict: boolean }>
  moveNote: (
    userId: string,
    noteId: string,
    notebookId: string | null,
    folderId: string | null,
  ) => Promise<NoteRecord | null>
  listNoteRevisions: (
    userId: string,
    noteId: string,
  ) => Promise<NoteRevisionRecord[]>
  createMutationProposal: (input: {
    userId: string
    grantId: string | null
    clientId: string
    clientName: string
    operation:
      | "note.restore_revision"
      | "note.apply_overwrite"
      | "note.delete"
    resourceType: "note" | "notebook" | "collection"
    resourceId: string
    expectedRevision?: number | null
    summary: string
    payload: Record<string, unknown>
  }) => Promise<WorkspaceMutationProposalRecord>
  getNoteBacklinks: (
    userId: string,
    noteId: string,
  ) => Promise<{
    incoming: Array<{ id: string; title: string; updatedAt: string }>
    outgoing: KnowledgeLinkRecord[]
  }>
  getKnowledgeGraph: (userId: string) => Promise<PersonalKnowledgeGraph>

  // Bookmarks & collections
  listBookmarks: (
    userId: string,
    filter?: { targetType?: BookmarkTargetType; subjectKey?: string },
  ) => Promise<BookmarkRecord[]>
  addBookmark: (
    userId: string,
    input: {
      targetType: BookmarkTargetType
      targetKey: string
      title: string
      subtitle?: string
      subjectKey?: string | null
      href: string
      tags?: string[]
    },
  ) => Promise<BookmarkRecord>
  removeBookmark: (userId: string, bookmarkId: string) => Promise<boolean>
  listCollections: (userId: string) => Promise<CollectionRecord[]>
  getCollection: (
    userId: string,
    collectionId: string,
  ) => Promise<{
    collection: CollectionRecord | null
    items: CollectionItemRecord[]
  }>
  createCollection: (
    userId: string,
    input: {
      name: string
      description?: string
      iconKey?: WorkspaceIconKey
      colorKey?: WorkspaceColorKey
      isPinned?: boolean
    },
  ) => Promise<CollectionRecord>
  addToCollection: (
    userId: string,
    input: {
      collectionId: string
      itemType: CollectionItemType
      itemKey: string
      title: string
      subtitle?: string
      href: string
    },
  ) => Promise<CollectionItemRecord>
  removeFromCollection: (
    userId: string,
    collectionId: string,
    itemId: string,
  ) => Promise<boolean>

  // Highlights
  listHighlights: (
    userId: string,
    filter?: { articleKey?: string; categoryKey?: HighlightCategoryKey },
  ) => Promise<ArticleHighlightRecord[]>
  createHighlight: (
    userId: string,
    input: {
      articleKey: string
      headingKey?: string | null
      selectedText: string
      anchor: HighlightAnchor
      categoryKey?: HighlightCategoryKey
      annotation?: string
      linkedNoteId?: string | null
    },
  ) => Promise<ArticleHighlightRecord>
  updateHighlight: (
    userId: string,
    highlightId: string,
    patch: {
      categoryKey?: HighlightCategoryKey
      annotation?: string
      linkedNoteId?: string | null
    },
  ) => Promise<ArticleHighlightRecord | null>

  // Learning management
  listLearningProgress: (userId: string) => Promise<LearningProgressRecord[]>
  upsertLearningProgress: (
    userId: string,
    input: {
      articleKey: string
      subjectKey?: string | null
      status: LearningProgressState
    },
  ) => Promise<LearningProgressRecord>
  listReadingHistory: (
    userId: string,
    limit?: number,
  ) => Promise<ReadingHistoryRecord[]>
  getLearningActivity: (
    userId: string,
    range: HeatmapRange,
  ) => Promise<{
    range: HeatmapRange
    timezone: string
    totalStudyMinutes: number
    activeSessionsCount: number
    completedTopicsCount: number
    activeDays: number
  }>
  getPreferredSubjects: (userId: string) => Promise<string[]>

  // Study sessions & planner
  listStudySessions: (
    userId: string,
    limit?: number,
  ) => Promise<StudySessionRecord[]>
  startStudySession: (
    userId: string,
    input: {
      sessionType: StudySessionType
      presetMinutes?: number | null
      breakMinutes?: number | null
      subjectKey?: string | null
      articleKey?: string | null
      noteId?: string | null
    },
  ) => Promise<StudySessionRecord>
  transitionStudySession: (
    userId: string,
    input: {
      sessionId: string
      action: "pause" | "resume" | "complete" | "cancel"
      reflection?: string
    },
  ) => Promise<StudySessionRecord | null>
  listStudyTasks: (
    userId: string,
    status?: StudyTaskStatus,
  ) => Promise<StudyTaskRecord[]>
  createStudyTask: (
    userId: string,
    input: {
      title: string
      description?: string
      subjectKey?: string | null
      articleKey?: string | null
      noteId?: string | null
      plannedDate: string
      estimatedMinutes?: number
      priority?: StudyTaskPriority
    },
  ) => Promise<StudyTaskRecord>
}

export function requireWorkspaceActor(
  adapter: WorkspaceMcpAdapter | undefined,
  ctx: ToolHandlerContext,
) {
  if (!adapter || !adapter.isConfigured()) {
    throw new McpPolicyError(
      "SERVICE_UNAVAILABLE",
      "Workspace storage backend is not configured.",
      503,
    )
  }
  const principal = ctx.request.principal
  if (!principal.authenticated || !principal.userId) {
    throw new McpPolicyError(
      "UNAUTHENTICATED",
      "Authenticated OAuth access is required for personal workspace operations.",
      401,
    )
  }
  return {
    adapter,
    userId: principal.userId,
    clientId: principal.clientId ?? "mcp-client",
    grantId: principal.grantId ?? null,
  }
}

export function createDiscoveryWorkspaceAdapter(): WorkspaceMcpAdapter {
  const unconfigured = () => {
    throw new McpPolicyError(
      "SERVICE_UNAVAILABLE",
      "Workspace discovery adapter cannot execute mutations.",
      503,
    )
  }
  return {
    isConfigured: () => true,
    getOverview: async () => ({
      counts: {
        notebooks: 0,
        notes: 0,
        bookmarks: 0,
        collections: 0,
        highlights: 0,
        completedTopics: 0,
        totalStudySeconds: 0,
        pendingTasks: 0,
      },
      timezone: "UTC",
      dailyStudyMinutes: null,
      activeSession: null,
    }),
    listNotebooks: async () => [],
    getNotebookTree: async () => ({ notebook: null, folders: [], notes: [] }),
    createNotebook: unconfigured,
    updateNotebook: unconfigured,
    createFolder: unconfigured,
    moveFolder: unconfigured,
    listNotes: async () => [],
    getNote: async () => null,
    searchPrivateNotes: async () => [],
    createNote: unconfigured,
    saveNote: unconfigured,
    moveNote: unconfigured,
    listNoteRevisions: async () => [],
    createMutationProposal: unconfigured,
    getNoteBacklinks: async () => ({ incoming: [], outgoing: [] }),
    getKnowledgeGraph: async () => ({
      nodes: [],
      edges: [],
      truncated: false,
    }),
    listBookmarks: async () => [],
    addBookmark: unconfigured,
    removeBookmark: unconfigured,
    listCollections: async () => [],
    getCollection: async () => ({ collection: null, items: [] }),
    createCollection: unconfigured,
    addToCollection: unconfigured,
    removeFromCollection: unconfigured,
    listHighlights: async () => [],
    createHighlight: unconfigured,
    updateHighlight: unconfigured,
    listLearningProgress: async () => [],
    upsertLearningProgress: unconfigured,
    listReadingHistory: async () => [],
    getLearningActivity: async (_uid, range) => ({
      range,
      timezone: "UTC",
      totalStudyMinutes: 0,
      activeSessionsCount: 0,
      completedTopicsCount: 0,
      activeDays: 0,
    }),
    getPreferredSubjects: async () => [],
    listStudySessions: async () => [],
    startStudySession: unconfigured,
    transitionStudySession: unconfigured,
    listStudyTasks: async () => [],
    createStudyTask: unconfigured,
  }
}
