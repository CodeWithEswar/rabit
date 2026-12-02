export const WORKSPACE_MAX_FOLDER_DEPTH = 8 as const
export const WORKSPACE_MAX_NOTE_MARKDOWN_LENGTH = 40_000 as const
export const WORKSPACE_TRASH_RETENTION_DAYS = 30 as const
export const WORKSPACE_AUTOSAVE_DEBOUNCE_MS = 1000 as const
export const WORKSPACE_ABANDONED_SESSION_SECONDS = 4 * 3600

export const workspaceColorKeys = [
  "graphite",
  "slate",
  "blue",
  "emerald",
  "amber",
  "rose",
  "violet",
] as const

export type WorkspaceColorKey = (typeof workspaceColorKeys)[number]

export const workspaceIconKeys = [
  "notebook",
  "book",
  "code",
  "terminal",
  "brain",
  "collections",
  "folder",
  "note",
  "graph",
  "highlight",
  "bookmark",
  "task",
  "shield",
  "clock",
] as const

export type WorkspaceIconKey = (typeof workspaceIconKeys)[number]

export const highlightCategoryKeys = [
  "neutral",
  "important",
  "definition",
  "question",
  "revision",
] as const

export type HighlightCategoryKey = (typeof highlightCategoryKeys)[number]

export const highlightCategoryMeta: Readonly<
  Record<
    HighlightCategoryKey,
    { label: string; description: string; symbol: string }
  >
> = {
  neutral: {
    label: "Neutral",
    description: "General reading mark",
    symbol: "○",
  },
  important: {
    label: "Important",
    description: "Core takeaway or invariant",
    symbol: "★",
  },
  definition: {
    label: "Definition",
    description: "Formal definition or theorem",
    symbol: "◆",
  },
  question: {
    label: "Question",
    description: "Open question to revisit",
    symbol: "?",
  },
  revision: {
    label: "Revision",
    description: "Needs active recall review",
    symbol: "↻",
  },
}

export const bookmarkTargetTypes = [
  "article",
  "article_heading",
  "note",
  "discussion",
] as const

export type BookmarkTargetType = (typeof bookmarkTargetTypes)[number]

export const collectionItemTypes = [
  "article",
  "note",
  "bookmark",
  "highlight",
  "discussion",
] as const

export type CollectionItemType = (typeof collectionItemTypes)[number]

export const noteEditorModes = ["write", "preview", "split", "focus"] as const
export type NoteEditorMode = (typeof noteEditorModes)[number]

export type NoteSaveState =
  | "saved"
  | "unsaved"
  | "saving"
  | "saved_locally"
  | "offline"
  | "conflict"
  | "failed"

export const learningProgressStates = [
  "not_started",
  "in_progress",
  "completed",
] as const

export type LearningProgressState = (typeof learningProgressStates)[number]

export const studySessionTypes = ["stopwatch", "countdown", "pomodoro"] as const
export type StudySessionType = (typeof studySessionTypes)[number]

export const studySessionStatuses = [
  "active",
  "paused",
  "completed",
  "cancelled",
] as const

export type StudySessionStatus = (typeof studySessionStatuses)[number]

export const studyTaskPriorities = ["low", "medium", "high"] as const
export type StudyTaskPriority = (typeof studyTaskPriorities)[number]

export const studyTaskStatuses = [
  "pending",
  "completed",
  "cancelled",
] as const
export type StudyTaskStatus = (typeof studyTaskStatuses)[number]

export const noteRevisionSources = [
  "manual_save",
  "autosave",
  "restore",
  "template",
  "mcp_client",
] as const

export type NoteRevisionSource = (typeof noteRevisionSources)[number]

export const workspaceDomainEvents = [
  "note.created",
  "note.updated",
  "note.deleted",
  "bookmark.added",
  "bookmark.removed",
  "highlight.created",
  "article.started",
  "article.completed",
  "study_session.started",
  "study_session.completed",
  "study_task.completed",
] as const

export type WorkspaceDomainEventType = (typeof workspaceDomainEvents)[number]

export interface NotebookRecord {
  id: string
  userId: string
  name: string
  description: string
  iconKey: WorkspaceIconKey
  colorKey: WorkspaceColorKey
  sortOrder: number
  isFavorite: boolean
  archivedAt: string | null
  deletedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface NotebookFolderRecord {
  id: string
  userId: string
  notebookId: string
  parentFolderId: string | null
  name: string
  sortOrder: number
  deletedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface NoteRecord {
  id: string
  userId: string
  notebookId: string | null
  folderId: string | null
  title: string
  bodyMarkdown: string
  tags: string[]
  revision: number
  isFavorite: boolean
  archivedAt: string | null
  deletedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface NoteSummaryRecord {
  id: string
  userId: string
  notebookId: string | null
  folderId: string | null
  title: string
  excerpt: string
  tags: string[]
  revision: number
  isFavorite: boolean
  archivedAt: string | null
  deletedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface NoteRevisionRecord {
  id: string
  userId: string
  noteId: string
  revision: number
  title: string
  bodyMarkdown: string
  tags: string[]
  source: NoteRevisionSource
  changeSummary: string
  createdAt: string
}

export interface KnowledgeLinkRecord {
  id: string
  userId: string
  sourceType: "note" | "highlight" | "collection"
  sourceId: string
  targetType: "note" | "article" | "discussion" | "highlight"
  targetId: string
  targetLabel: string
  createdAt: string
}

export interface BookmarkRecord {
  id: string
  userId: string
  targetType: BookmarkTargetType
  targetKey: string
  title: string
  subtitle: string
  subjectKey: string | null
  href: string
  tags: string[]
  createdAt: string
}

export interface CollectionRecord {
  id: string
  userId: string
  name: string
  description: string
  iconKey: WorkspaceIconKey
  colorKey: WorkspaceColorKey
  isPinned: boolean
  isFavorite: boolean
  revision: number
  itemCount?: number
  archivedAt: string | null
  deletedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface CollectionItemRecord {
  id: string
  userId: string
  collectionId: string
  itemType: CollectionItemType
  itemKey: string
  title: string
  subtitle: string
  href: string
  sortOrder: number
  createdAt: string
}

export interface HighlightAnchor {
  version: 1
  articleKey: string
  headingKey: string | null
  exact: string
  prefix: string
  suffix: string
  startOffset: number
  endOffset: number
}

export interface ArticleHighlightRecord {
  id: string
  userId: string
  articleKey: string
  headingKey: string | null
  selectedText: string
  anchor: HighlightAnchor
  anchorVersion: number
  articleRevision: string | null
  categoryKey: HighlightCategoryKey
  annotation: string
  linkedNoteId: string | null
  createdAt: string
  updatedAt: string
}

export interface ReadingHistoryRecord {
  id: string
  userId: string
  articleKey: string
  headingKey: string | null
  scrollRatio: number
  status: "reading" | "paused" | "completed"
  visitCount: number
  firstVisitedAt: string
  lastVisitedAt: string
}

export interface LearningProgressRecord {
  userId: string
  articleKey: string
  subjectKey: string | null
  status: LearningProgressState
  startedAt: string | null
  completedAt: string | null
  lastReviewedAt: string | null
  updatedAt: string
}

export interface StudySessionRecord {
  id: string
  userId: string
  subjectKey: string | null
  articleKey: string | null
  noteId: string | null
  sessionType: StudySessionType
  presetMinutes: number | null
  breakMinutes: number | null
  status: StudySessionStatus
  startedAt: string
  endedAt: string | null
  lastResumedAt: string | null
  activeDurationSeconds: number
  isManualOverride: boolean
  reflection: string
  createdAt: string
  updatedAt: string
}

export interface StudyTaskRecord {
  id: string
  userId: string
  title: string
  description: string
  subjectKey: string | null
  articleKey: string | null
  noteId: string | null
  plannedDate: string
  scheduledAt: string | null
  estimatedMinutes: number | null
  priority: StudyTaskPriority
  status: StudyTaskStatus
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface WorkspacePreferencesRecord {
  userId: string
  pauseReadingHistory: boolean
  editorMode: NoteEditorMode
  localDraftsEnabled: boolean
  weeklyStudyTargetMinutes: number | null
  updatedAt: string
}

export interface WorkspaceMutationProposalRecord {
  id: string
  userId: string
  grantId: string | null
  clientId: string
  clientName: string
  operation: string
  resourceType: "note" | "notebook" | "folder" | "collection" | "bookmark"
  resourceId: string
  expectedRevision: number | null
  summary: string
  payload: Record<string, unknown>
  status: "pending" | "approved" | "rejected" | "expired" | "applied"
  createdAt: string
  expiresAt: string
  resolvedAt: string | null
}
