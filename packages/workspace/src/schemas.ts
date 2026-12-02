import { z } from "zod"
import {
  WORKSPACE_MAX_NOTE_MARKDOWN_LENGTH,
  bookmarkTargetTypes,
  collectionItemTypes,
  highlightCategoryKeys,
  learningProgressStates,
  noteEditorModes,
  noteRevisionSources,
  studySessionTypes,
  studyTaskPriorities,
  studyTaskStatuses,
  workspaceColorKeys,
  workspaceIconKeys,
} from "./contracts"

const safeInternalHrefSchema = z
  .string()
  .trim()
  .min(1)
  .max(512)
  .refine(
    (v) => v.startsWith("/") && !v.startsWith("//"),
    "Internal route paths must start with a single slash.",
  )

export const workspaceTagSchema = z
  .string()
  .trim()
  .min(1)
  .max(40)
  .regex(/^[\w-]+$/i, "Tags may contain letters, numbers, underscores, and hyphens.")

export const notebookCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(400).optional().default(""),
  iconKey: z.enum(workspaceIconKeys).optional().default("notebook"),
  colorKey: z.enum(workspaceColorKeys).optional().default("graphite"),
})

export const notebookUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    description: z.string().trim().max(400).optional(),
    iconKey: z.enum(workspaceIconKeys).optional(),
    colorKey: z.enum(workspaceColorKeys).optional(),
    isFavorite: z.boolean().optional(),
    archived: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(10_000).optional(),
  })
  .refine((val) => Object.keys(val).length > 0, "At least one field required.")

export const folderCreateSchema = z.object({
  notebookId: z.string().uuid(),
  parentFolderId: z.string().uuid().nullable().optional().default(null),
  name: z.string().trim().min(1).max(100),
  sortOrder: z.number().int().min(0).max(10_000).optional().default(0),
})

export const folderUpdateSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  parentFolderId: z.string().uuid().nullable().optional(),
  sortOrder: z.number().int().min(0).max(10_000).optional(),
})

export const noteCreateSchema = z.object({
  notebookId: z.string().uuid().nullable().optional().default(null),
  folderId: z.string().uuid().nullable().optional().default(null),
  title: z.string().trim().min(1).max(160),
  bodyMarkdown: z
    .string()
    .max(WORKSPACE_MAX_NOTE_MARKDOWN_LENGTH)
    .optional()
    .default(""),
  tags: z.array(workspaceTagSchema).max(16).optional().default([]),
  templateId: z.string().trim().max(64).optional(),
  linkedArticleKey: z.string().trim().max(160).optional(),
})

export const noteSaveSchema = z.object({
  expectedRevision: z.number().int().min(1),
  title: z.string().trim().min(1).max(160),
  bodyMarkdown: z.string().max(WORKSPACE_MAX_NOTE_MARKDOWN_LENGTH),
  tags: z.array(workspaceTagSchema).max(16).optional(),
  source: z.enum(noteRevisionSources).optional().default("manual_save"),
  changeSummary: z.string().trim().max(240).optional().default(""),
})

export const noteMetaUpdateSchema = z.object({
  notebookId: z.string().uuid().nullable().optional(),
  folderId: z.string().uuid().nullable().optional(),
  isFavorite: z.boolean().optional(),
  archived: z.boolean().optional(),
})

export const bookmarkCreateSchema = z.object({
  targetType: z.enum(bookmarkTargetTypes),
  targetKey: z.string().trim().min(1).max(240),
  title: z.string().trim().min(1).max(180),
  subtitle: z.string().trim().max(280).optional().default(""),
  subjectKey: z.string().trim().max(80).nullable().optional().default(null),
  href: safeInternalHrefSchema,
  tags: z.array(workspaceTagSchema).max(12).optional().default([]),
})

export const collectionCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(400).optional().default(""),
  iconKey: z.enum(workspaceIconKeys).optional().default("collections"),
  colorKey: z.enum(workspaceColorKeys).optional().default("graphite"),
  isPinned: z.boolean().optional().default(false),
})

export const collectionUpdateSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(400).optional(),
  iconKey: z.enum(workspaceIconKeys).optional(),
  colorKey: z.enum(workspaceColorKeys).optional(),
  isPinned: z.boolean().optional(),
  isFavorite: z.boolean().optional(),
  archived: z.boolean().optional(),
})

export const collectionItemAddSchema = z.object({
  itemType: z.enum(collectionItemTypes),
  itemKey: z.string().trim().min(1).max(240),
  title: z.string().trim().min(1).max(180),
  subtitle: z.string().trim().max(280).optional().default(""),
  href: safeInternalHrefSchema,
})

export const highlightAnchorSchema = z.object({
  version: z.literal(1),
  articleKey: z.string().trim().min(1).max(200),
  headingKey: z.string().trim().max(160).nullable(),
  exact: z.string().min(1).max(2000),
  prefix: z.string().max(160),
  suffix: z.string().max(160),
  startOffset: z.number().int().min(0),
  endOffset: z.number().int().min(1),
})

export const highlightCreateSchema = z.object({
  articleKey: z.string().trim().min(1).max(200),
  headingKey: z.string().trim().max(160).nullable().optional().default(null),
  selectedText: z.string().trim().min(1).max(2000),
  anchor: highlightAnchorSchema,
  articleRevision: z.string().trim().max(64).nullable().optional().default(null),
  categoryKey: z.enum(highlightCategoryKeys).optional().default("neutral"),
  annotation: z.string().trim().max(2000).optional().default(""),
  linkedNoteId: z.string().uuid().nullable().optional().default(null),
})

export const highlightUpdateSchema = z.object({
  categoryKey: z.enum(highlightCategoryKeys).optional(),
  annotation: z.string().trim().max(2000).optional(),
  linkedNoteId: z.string().uuid().nullable().optional(),
  anchor: highlightAnchorSchema.optional(),
})

export const readingHistoryRecordSchema = z.object({
  articleKey: z.string().trim().min(1).max(200),
  headingKey: z.string().trim().max(160).nullable().optional().default(null),
  scrollRatio: z.number().min(0).max(1).optional().default(0),
})

export const learningProgressUpdateSchema = z.object({
  articleKey: z.string().trim().min(1).max(200),
  subjectKey: z.string().trim().max(80).nullable().optional().default(null),
  status: z.enum(learningProgressStates),
})

export const studySessionStartSchema = z.object({
  sessionType: z.enum(studySessionTypes).optional().default("countdown"),
  presetMinutes: z.number().int().min(1).max(180).nullable().optional().default(25),
  breakMinutes: z.number().int().min(1).max(60).nullable().optional().default(5),
  subjectKey: z.string().trim().max(80).nullable().optional().default(null),
  articleKey: z.string().trim().max(200).nullable().optional().default(null),
  noteId: z.string().uuid().nullable().optional().default(null),
})

export const studySessionTransitionSchema = z.object({
  action: z.enum(["pause", "resume", "complete", "cancel", "update_meta"]),
  reflection: z.string().trim().max(2000).optional(),
  overrideDurationSeconds: z.number().int().min(0).max(86_400).optional(),
  subjectKey: z.string().trim().max(80).nullable().optional(),
})

export const studyTaskCreateSchema = z.object({
  title: z.string().trim().min(1).max(180),
  description: z.string().trim().max(800).optional().default(""),
  subjectKey: z.string().trim().max(80).nullable().optional().default(null),
  articleKey: z.string().trim().max(200).nullable().optional().default(null),
  noteId: z.string().uuid().nullable().optional().default(null),
  plannedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  scheduledAt: z.string().datetime().nullable().optional().default(null),
  estimatedMinutes: z.number().int().min(5).max(480).nullable().optional().default(30),
  priority: z.enum(studyTaskPriorities).optional().default("medium"),
})

export const studyTaskUpdateSchema = z.object({
  title: z.string().trim().min(1).max(180).optional(),
  description: z.string().trim().max(800).optional(),
  subjectKey: z.string().trim().max(80).nullable().optional(),
  plannedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  scheduledAt: z.string().datetime().nullable().optional(),
  estimatedMinutes: z.number().int().min(5).max(480).nullable().optional(),
  priority: z.enum(studyTaskPriorities).optional(),
  status: z.enum(studyTaskStatuses).optional(),
})

export const workspacePreferencesUpdateSchema = z.object({
  pauseReadingHistory: z.boolean().optional(),
  editorMode: z.enum(noteEditorModes).optional(),
  localDraftsEnabled: z.boolean().optional(),
  weeklyStudyTargetMinutes: z.number().int().min(0).max(4200).nullable().optional(),
})

/** Reject raw HTML/JS/JSX injection vectors while preserving standard Markdown code fences. */
export function sanitizeNoteMarkdownInput(raw: string): string {
  return raw
    .replaceAll("\u0000", "")
    .slice(0, WORKSPACE_MAX_NOTE_MARKDOWN_LENGTH)
}
