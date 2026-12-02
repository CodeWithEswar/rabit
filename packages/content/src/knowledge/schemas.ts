import { z } from "zod"

export const publicationStatusSchema = z.enum([
  "draft",
  "in_review",
  "published",
  "archived",
])

export type PublicationStatus = z.infer<typeof publicationStatusSchema>

export const rawDifficultySchema = z.enum([
  "Beginner",
  "Intermediate",
  "Advanced",
  "beginner",
  "intermediate",
  "advanced",
])

export type DifficultyLevel = "Beginner" | "Intermediate" | "Advanced"

export function normalizeDifficulty(
  input?: z.infer<typeof rawDifficultySchema> | null,
): DifficultyLevel | null {
  if (!input) return null
  const lower = input.toLowerCase()
  if (lower === "beginner") return "Beginner"
  if (lower === "intermediate") return "Intermediate"
  if (lower === "advanced") return "Advanced"
  return null
}

export const stableContentIdSchema = z
  .string()
  .trim()
  .regex(
    /^[a-z][a-z0-9-]*(?:\.[a-z0-9-]+){1,5}$/,
    "Content ID must use dot-separated lowercase segments (e.g. cs.algorithms.searching.binary-search).",
  )

export const complexitySummarySchema = z.object({
  best: z.string().trim().min(1).max(60),
  average: z.string().trim().min(1).max(60),
  worst: z.string().trim().min(1).max(60),
  space: z.string().trim().min(1).max(60),
  notes: z.string().trim().max(240).optional(),
})

export type ComplexitySummary = z.infer<typeof complexitySummarySchema>

export const referenceEntrySchema = z.object({
  title: z.string().trim().min(1).max(200),
  author: z.string().trim().max(120).optional(),
  organization: z.string().trim().max(120).optional(),
  url: z
    .string()
    .trim()
    .url()
    .refine((value) => /^https?:\/\//i.test(value), {
      message: "Reference URL must use http:// or https://",
    })
    .optional(),
  identifier: z.string().trim().max(120).optional(),
  version: z.string().trim().max(40).optional(),
  publishedAt: z.string().trim().max(40).optional(),
})

export type ReferenceEntry = z.infer<typeof referenceEntrySchema>

export const articleFrontmatterSchema = z.object({
  id: stableContentIdSchema.optional(),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(320).optional(),
  algorithmId: z.string().trim().min(1).max(80).optional(),
  category: z.string().trim().min(1).max(64).optional(),
  subject: z.string().trim().min(1).max(64).optional(),
  chapter: z.string().trim().min(1).max(80).optional(),
  order: z.number().int().min(0).max(10_000).optional(),
  status: publicationStatusSchema.optional(),
  difficulty: rawDifficultySchema.optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
  prerequisites: z.array(z.string().trim().min(1).max(180)).max(16).optional(),
  related: z.array(z.string().trim().min(1).max(180)).max(16).optional(),
  objectives: z.array(z.string().trim().min(1).max(240)).max(12).optional(),
  complexity: complexitySummarySchema.optional(),
  references: z.array(referenceEntrySchema).max(24).optional(),
  author: z.string().trim().max(100).optional(),
  authors: z.array(z.string().trim().min(1).max(80)).max(8).optional(),
  updated: z.iso.date().optional(),
  reviewedAt: z.iso.date().optional(),
  visualizations: z.array(z.string().trim().min(1).max(100)).max(6).optional(),
  practiceChallenges: z
    .array(z.string().trim().min(1).max(100))
    .max(6)
    .optional(),
})

export type ArticleFrontmatter = z.infer<typeof articleFrontmatterSchema>

export type KnowledgeDomainId =
  | "foundations"
  | "programming"
  | "algorithms-and-ds"
  | "systems"
  | "software-and-web"
  | "data-and-ai"
  | "theory"
  | "documentation"

export interface TaxonomySubject {
  id: string
  slug: string
  title: string
  description: string
  domain: KnowledgeDomainId
  icon:
    | "book"
    | "code"
    | "terminal"
    | "brain"
    | "shield"
    | "folder"
    | "settings"
    | "task"
    | "sort"
  order: number
  prerequisiteSubjects?: readonly string[]
}

export interface GlossaryConcept {
  id: string
  term: string
  definition: string
  distinction?: string
  example?: string
  aliases?: readonly string[]
  articleId?: string
}

export interface ReadingTimeBreakdown {
  minutes: number
  proseWords: number
  codeLines: number
  mathExpressions: number
  diagrams: number
  isEstimate: true
}

export interface KnowledgeHeading {
  level: number
  title: string
  anchor: string
}

export interface KnowledgeCodeExample {
  id: string
  language: string
  filename: string | null
  code: string
  section: string | null
}

export interface KnowledgeDiagram {
  id: string
  title: string | null
  diagramType: "mermaid"
  source: string
  section: string | null
}

export interface KnowledgeArticleRecord {
  id: string
  slug: string
  route: string
  filePath: string
  subject: string
  subjectTitle: string
  chapter: string | null
  chapterTitle: string | null
  order: number
  status: PublicationStatus
  title: string
  description: string
  difficulty: DifficultyLevel | null
  tags: readonly string[]
  prerequisites: readonly string[]
  related: readonly string[]
  objectives: readonly string[]
  complexity: ComplexitySummary | null
  references: readonly ReferenceEntry[]
  authors: readonly string[]
  updated: string | null
  reviewedAt: string | null
  readingTime: ReadingTimeBreakdown
  headings: readonly KnowledgeHeading[]
  internalLinks: readonly string[]
  codeExamples: readonly KnowledgeCodeExample[]
  diagrams: readonly KnowledgeDiagram[]
  bodyMarkdown: string
  revision: string
}

export type KnowledgeGraphNodeType =
  "subject" | "chapter" | "article" | "concept"

export type KnowledgeGraphEdgeType =
  "parent" | "prerequisite" | "related" | "recommended_next"

export interface KnowledgeGraphNode {
  id: string
  type: KnowledgeGraphNodeType
  label: string
  route?: string
  subject?: string
  difficulty?: DifficultyLevel | null
}

export interface KnowledgeGraphEdge {
  from: string
  to: string
  type: KnowledgeGraphEdgeType
}

export interface KnowledgeGraph {
  generatedAt: string
  nodes: readonly KnowledgeGraphNode[]
  edges: readonly KnowledgeGraphEdge[]
}

export interface ValidationIssue {
  severity: "error" | "warning"
  code: string
  message: string
  sourcePath: string
  articleId?: string
}

export interface KnowledgeValidationReport {
  ok: boolean
  checkedArticles: number
  publishedArticles: number
  draftOrHiddenArticles: number
  errors: readonly ValidationIssue[]
  warnings: readonly ValidationIssue[]
}
