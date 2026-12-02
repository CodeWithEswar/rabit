import type { IconName } from "@rabit/ui/icons"
import type {
  ComplexitySummary,
  DifficultyLevel,
  KnowledgeDomainId,
  KnowledgeGraph,
  KnowledgeValidationReport,
  ReadingTimeBreakdown,
  ReferenceEntry,
} from "@rabit/content/knowledge"

export type DocumentLink = {
  id?: string
  label: string
  href: string
  description?: string
  difficulty?: DifficultyLevel | null
}

export type DocsNavNode = {
  id: string
  title: string
  href?: string
  description?: string
  children?: readonly DocsNavNode[]
}

export type DocsSubject = {
  id: string
  slug?: string
  title: string
  href: string
  description?: string
  domain?: KnowledgeDomainId
  icon?: IconName
  count: number
  totalMinutes?: number
  updated?: string | null
}

export type ArticleKnowledgeContext = {
  id: string
  breadcrumbs: { label: string; href?: string }[]
  subject?: string
  subjectSlug?: string
  chapter?: string | null
  previous?: DocumentLink
  next?: DocumentLink
  prerequisites: DocumentLink[]
  related: DocumentLink[]
  recommendedNext: DocumentLink[]
  readingTime: ReadingTimeBreakdown
  objectives: readonly string[]
  complexity: ComplexitySummary | null
  references: readonly ReferenceEntry[]
}

export type DocsDiagnosticsSnapshot = {
  validation: KnowledgeValidationReport
  graph: KnowledgeGraph
  subjectCount: number
  articleCount: number
}
