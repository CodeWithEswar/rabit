import type { IconName } from "@rabit/ui/icons"

export type SearchMode = "all" | "docs" | "commands" | "themes" | "mcp"

/**
 * Search providers active today alongside typed future provider slots.
 * Unavailable future domains (such as notes/practice/community) are never
 * exposed as selectable tabs in the UI until their real data exists.
 */
export type SearchProviderDomain =
  | "docs"
  | "design"
  | "commands"
  | "themes"
  | "mcp"
  | "navigation"
  | "workspace"

export type SearchResultKind =
  | "doc"
  | "doc-heading"
  | "design"
  | "command"
  | "theme"
  | "mcp-tool"
  | "mcp-resource"
  | "mcp-prompt"
  | "mcp-guide"
  | "mcp-section"
  | "navigation"
  | "workspace-item"

export type CommandRisk = "safe" | "confirm" | "protected"

export interface SearchPreviewMeta {
  summary?: string
  headings?: readonly { title: string; anchor: string; href: string }[]
  tags?: readonly string[]
  difficulty?: string | null
  codeLanguages?: readonly string[]
  palette?: readonly string[]
  appearance?: "dark" | "light"
  themeSource?: "Built-in" | "Saved"
  mcpScopes?: readonly string[]
  mcpOperation?: "read" | "write"
  mcpTransport?: readonly string[]
  commandGroup?: string
  requiresConfirmation?: boolean
  confirmationMessage?: string
}

export interface SearchItem {
  id: string
  kind: SearchResultKind
  domain: SearchProviderDomain
  title: string
  subtitle?: string
  description?: string
  href?: string
  breadcrumb: string
  category: string
  icon: IconName
  score: number
  sourceWeight?: number
  badges?: readonly string[]
  shortcut?: string
  aliases?: readonly string[]
  keywords?: readonly string[]
  risk?: CommandRisk
  requiresAuth?: boolean
  pinned?: boolean
  recent?: boolean
  preview?: SearchPreviewMeta
  /** Optional nested view identifier pushed onto command stack when selected. */
  nestedViewId?: "themes" | "docs-toc"
  run?: () => void | Promise<void>
}

export interface ParsedSearchQuery {
  raw: string
  text: string
  normalizedText: string
  mode: SearchMode
  modeExplicit: boolean
  prefixToken: string | null
  isCommandPrefix: boolean
  isTagMention: boolean
  tokens: readonly string[]
  expandedTerms: readonly string[]
  isEmpty: boolean
}

export interface HighlightSegment {
  text: string
  match: boolean
}

export interface SearchHistoryEntry {
  id: string
  query: string
  itemId?: string
  title: string
  href?: string
  mode: SearchMode
  timestamp: number
}

export interface PinnedCommandEntry {
  id: string
  title: string
  category: string
  timestamp: number
}

export type ProviderStatusState =
  "idle" | "loading" | "ok" | "error" | "timeout" | "offline" | "aborted"

export interface ProviderDiagnostics {
  providerId: string
  domain: SearchProviderDomain | "remote"
  status: ProviderStatusState
  count: number
  latencyMs: number
  errorMessage?: string
}

export interface SearchResponsePayload {
  query: string
  mode: SearchMode
  parsed: ParsedSearchQuery
  results: SearchItem[]
  totalMatched: number
  latencyMs: number
  authenticated: boolean
  stats?: {
    docArticles: number
    docHeadings: number
    designEntries: number
    mcpCapabilities: number
  }
}

export interface SearchProviderContext {
  parsed: ParsedSearchQuery
  signal: AbortSignal
  authenticated: boolean
  limit: number
}

export interface SearchProvider {
  id: string
  domain: SearchProviderDomain
  supportsMode: (mode: SearchMode) => boolean
  search: (context: SearchProviderContext) => Promise<SearchItem[]>
}
