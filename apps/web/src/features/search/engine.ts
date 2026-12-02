import {
  escapeRegExp,
  expandTechnicalSynonyms,
  tokenizeTechnicalSearch,
} from "@rabit/mcp-core/search"
import type {
  HighlightSegment,
  ParsedSearchQuery,
  ProviderDiagnostics,
  SearchItem,
  SearchMode,
  SearchProvider,
} from "./types"

const MODE_PREFIXES: readonly {
  prefix: string
  mode: SearchMode
  isCommand?: boolean
  isMention?: boolean
}[] = [
  { prefix: "@docs", mode: "docs", isMention: true },
  { prefix: "@doc", mode: "docs", isMention: true },
  { prefix: "@themes", mode: "themes", isMention: true },
  { prefix: "@theme", mode: "themes", isMention: true },
  { prefix: "@mcp", mode: "mcp", isMention: true },
  { prefix: ">", mode: "commands", isCommand: true },
]

/**
 * Parses a unified Command Center query while preserving technical symbols
 * such as C++, C#, O(n), HTTP/2, and React.useEffect.
 */
export function parseSearchQuery(
  rawInput: string,
  fallbackMode: SearchMode = "all",
): ParsedSearchQuery {
  const raw = rawInput ?? ""
  const trimmed = raw.trim()

  let mode: SearchMode = fallbackMode
  let modeExplicit = false
  let prefixToken: string | null = null
  let isCommandPrefix = false
  let isTagMention = false
  let body = trimmed

  if (trimmed.startsWith(">")) {
    mode = "commands"
    modeExplicit = true
    prefixToken = ">"
    isCommandPrefix = true
    body = trimmed.slice(1).trimStart()
  } else {
    const lower = trimmed.toLowerCase()
    for (const candidate of MODE_PREFIXES) {
      if (candidate.prefix === ">") continue
      if (
        lower === candidate.prefix ||
        lower.startsWith(`${candidate.prefix} `) ||
        lower.startsWith(`${candidate.prefix}:`)
      ) {
        mode = candidate.mode
        modeExplicit = true
        prefixToken = candidate.prefix
        isTagMention = Boolean(candidate.isMention)
        body = trimmed.slice(candidate.prefix.length).replace(/^[:\s]+/, "")
        break
      }
    }
  }

  const normalizedText = body.trim().toLowerCase()
  const tokens = tokenizeTechnicalSearch(normalizedText)
  const { phrases, tokens: synTokens } = expandTechnicalSynonyms(tokens)

  return {
    raw,
    text: body.trim(),
    normalizedText,
    mode,
    modeExplicit,
    prefixToken,
    isCommandPrefix,
    isTagMention,
    tokens,
    expandedTerms: [...phrases, ...synTokens],
    isEmpty: normalizedText.length === 0,
  }
}

/**
 * Scores an arbitrary SearchItem deterministically against a parsed query.
 */
export function scoreSearchItem(
  item: SearchItem,
  parsed: ParsedSearchQuery,
): number {
  const baseWeight = item.sourceWeight ?? 0
  if (parsed.isEmpty) {
    return (
      baseWeight + item.score + (item.pinned ? 14 : 0) + (item.recent ? 8 : 0)
    )
  }

  const needle = parsed.normalizedText
  const titleLower = item.title.toLowerCase()
  const subtitleLower = (item.subtitle ?? "").toLowerCase()
  const descLower = (item.description ?? "").toLowerCase()
  const crumbLower = item.breadcrumb.toLowerCase()
  const aliasText = [
    ...(item.aliases ?? []),
    ...(item.keywords ?? []),
    ...(item.badges ?? []),
  ]
    .join(" ")
    .toLowerCase()

  let lexical = 0

  if (titleLower === needle) lexical += 120
  else if (titleLower.startsWith(needle)) lexical += 95
  else if (
    new RegExp(`(^|[^a-z0-9])${escapeRegExp(needle)}`, "i").test(titleLower)
  ) {
    lexical += 82
  } else if (titleLower.includes(needle)) {
    lexical += 64
  }

  if (aliasText.includes(needle)) lexical += 48
  if (crumbLower.includes(needle)) lexical += 30
  if (subtitleLower.includes(needle)) lexical += 24
  if (descLower.includes(needle)) lexical += 18

  if (parsed.tokens.length > 0) {
    let matchedTokenCount = 0
    for (const token of parsed.tokens) {
      let tokenScore = 0
      if (titleLower.includes(token)) tokenScore += 22
      else if (aliasText.includes(token)) tokenScore += 16
      else if (crumbLower.includes(token)) tokenScore += 10
      else if (subtitleLower.includes(token) || descLower.includes(token)) {
        tokenScore += 7
      }
      if (tokenScore > 0) {
        matchedTokenCount += 1
        lexical += tokenScore
      }
    }
    if (
      matchedTokenCount === parsed.tokens.length &&
      parsed.tokens.length > 1
    ) {
      lexical += 25
    }
  }

  // Apply lower-weight synonym expansion only when synonyms help surface recall
  if (parsed.expandedTerms.length > 0) {
    const combined = `${titleLower} ${aliasText} ${crumbLower} ${descLower}`
    for (const term of parsed.expandedTerms) {
      if (combined.includes(term)) {
        lexical += titleLower.includes(term) ? 14 : 6
      }
    }
  }

  if (lexical <= 0) return 0

  const pinBoost = item.pinned ? 8 : 0
  const recentBoost = item.recent ? 4 : 0
  return lexical + baseWeight + pinBoost + recentBoost
}

/**
 * Deduplicates results cleanly across local and server providers while keeping
 * higher-ranked hits and preserving distinct section anchor links.
 */
export function deduplicateSearchItems(
  items: readonly SearchItem[],
): SearchItem[] {
  const byKey = new Map<string, SearchItem>()

  for (const item of items) {
    const normalizedHref = item.href
      ? item.href.replace(/\/$/, "")
      : `cmd:${item.id}`
    const dedupeKey =
      item.kind === "command" || item.kind === "theme"
        ? `${item.kind}:${item.id}`
        : normalizedHref

    const existing = byKey.get(dedupeKey)
    if (!existing) {
      byKey.set(dedupeKey, item)
      continue
    }

    if (item.score > existing.score) {
      byKey.set(dedupeKey, {
        ...item,
        pinned: Boolean(item.pinned || existing.pinned),
        recent: Boolean(item.recent || existing.recent),
      })
    }
  }

  return [...byKey.values()].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    if (Boolean(b.pinned) !== Boolean(a.pinned)) {
      return Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))
    }
    return a.title.localeCompare(b.title)
  })
}

/**
 * Extracts XSS-safe highlight text segments (rendered via JSX text nodes only;
 * never injects raw HTML strings).
 */
export function extractHighlightSegments(
  text: string,
  query: string,
  maxLength?: number,
): HighlightSegment[] {
  if (!text) return []
  const cleaned = text.replace(/\s+/g, " ").trim()
  const terms = tokenizeTechnicalSearch(query).slice(0, 6)

  let sliceText = cleaned
  if (maxLength && cleaned.length > maxLength) {
    const lower = cleaned.toLowerCase()
    const firstMatchIdx = terms
      .map((t) => lower.indexOf(t))
      .filter((i) => i >= 0)
      .sort((a, b) => a - b)[0]

    if (typeof firstMatchIdx === "number" && firstMatchIdx > maxLength * 0.45) {
      const start = Math.max(0, firstMatchIdx - Math.floor(maxLength * 0.3))
      const trimmedLeft = cleaned.slice(start).replace(/^\S*\s+/, "")
      sliceText = `… ${trimmedLeft.slice(0, maxLength - 4)}…`
    } else {
      sliceText = `${cleaned.slice(0, maxLength - 1).trimEnd()}…`
    }
  }

  if (terms.length === 0) {
    return [{ text: sliceText, match: false }]
  }

  const pattern = new RegExp(
    `(${terms
      .slice()
      .sort((a, b) => b.length - a.length)
      .map(escapeRegExp)
      .join("|")})`,
    "gi",
  )

  const parts = sliceText.split(pattern).filter((part) => part.length > 0)
  const termSet = new Set(terms.map((t) => t.toLowerCase()))

  return parts.map((part) => ({
    text: part,
    match: termSet.has(part.toLowerCase()),
  }))
}

/**
 * Runs local and remote search providers concurrently with request cancellation,
 * timeout isolation, and offline resilience.
 */
export async function orchestrateSearch(params: {
  providers: readonly SearchProvider[]
  parsed: ParsedSearchQuery
  signal: AbortSignal
  authenticated: boolean
  limit?: number
  timeoutMs?: number
}): Promise<{
  items: SearchItem[]
  diagnostics: ProviderDiagnostics[]
}> {
  const activeProviders = params.providers.filter((provider) =>
    provider.supportsMode(params.parsed.mode),
  )
  const limit = params.limit ?? 24
  const timeoutMs = params.timeoutMs ?? 4000

  const results = await Promise.all(
    activeProviders.map(async (provider) => {
      const started =
        typeof performance !== "undefined" ? performance.now() : Date.now()
      const controller = new AbortController()
      if (params.signal.aborted) {
        controller.abort()
      }
      const onParentAbort = () => controller.abort()
      params.signal.addEventListener("abort", onParentAbort, { once: true })

      const timer = setTimeout(() => {
        controller.abort(new Error("PROVIDER_TIMEOUT"))
      }, timeoutMs)

      try {
        const items = await provider.search({
          parsed: params.parsed,
          signal: controller.signal,
          authenticated: params.authenticated,
          limit,
        })
        const latencyMs = Math.max(
          0,
          Math.round(
            (typeof performance !== "undefined"
              ? performance.now()
              : Date.now()) - started,
          ),
        )
        return {
          diag: {
            providerId: provider.id,
            domain: provider.domain,
            status: "ok" as const,
            count: items.length,
            latencyMs,
          },
          items,
        }
      } catch (error) {
        const latencyMs = Math.max(
          0,
          Math.round(
            (typeof performance !== "undefined"
              ? performance.now()
              : Date.now()) - started,
          ),
        )
        if (params.signal.aborted) {
          return {
            diag: {
              providerId: provider.id,
              domain: provider.domain,
              status: "aborted" as const,
              count: 0,
              latencyMs,
            },
            items: [] as SearchItem[],
          }
        }
        const isOffline =
          typeof navigator !== "undefined" && navigator.onLine === false
        const isTimeout =
          error instanceof Error &&
          (error.message === "PROVIDER_TIMEOUT" ||
            controller.signal.reason instanceof Error)
        const status = isOffline
          ? ("offline" as const)
          : isTimeout
            ? ("timeout" as const)
            : ("error" as const)

        return {
          diag: {
            providerId: provider.id,
            domain: provider.domain,
            status,
            count: 0,
            latencyMs,
            errorMessage:
              error instanceof Error ? error.message : "Provider unavailable",
          },
          items: [] as SearchItem[],
        }
      } finally {
        clearTimeout(timer)
        params.signal.removeEventListener("abort", onParentAbort)
      }
    }),
  )

  const combinedItems = results.flatMap((entry) => entry.items)
  const diagnostics = results.map((entry) => entry.diag)

  return {
    items: deduplicateSearchItems(combinedItems).slice(0, limit * 2),
    diagnostics,
  }
}
