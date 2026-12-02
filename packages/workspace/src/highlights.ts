import type { HighlightAnchor } from "./contracts"

export type AnchorResolutionStatus = "resolved" | "ambiguous" | "orphaned"

export interface AnchorResolutionResult {
  status: AnchorResolutionStatus
  startOffset: number | null
  endOffset: number | null
  confidence: "exact_offset" | "context_match" | "unique_quote" | "none"
}

const CONTEXT_WINDOW = 48

export function buildHighlightAnchor(options: {
  articleKey: string
  headingKey: string | null
  fullText: string
  startOffset: number
  endOffset: number
}): HighlightAnchor {
  const safeStart = Math.max(0, Math.min(options.startOffset, options.fullText.length))
  const safeEnd = Math.max(safeStart, Math.min(options.endOffset, options.fullText.length))
  const exact = options.fullText.slice(safeStart, safeEnd)
  const prefix = options.fullText.slice(
    Math.max(0, safeStart - CONTEXT_WINDOW),
    safeStart,
  )
  const suffix = options.fullText.slice(
    safeEnd,
    Math.min(options.fullText.length, safeEnd + CONTEXT_WINDOW),
  )

  return {
    version: 1,
    articleKey: options.articleKey,
    headingKey: options.headingKey,
    exact,
    prefix,
    suffix,
    startOffset: safeStart,
    endOffset: safeEnd,
  }
}

/**
 * Resolve a saved highlight anchor against current article plain text.
 * Never silently attaches an anchor to unrelated text when content changed or matches are ambiguous.
 */
export function resolveHighlightAnchor(
  fullText: string,
  anchor: HighlightAnchor,
): AnchorResolutionResult {
  if (!anchor.exact || !fullText) {
    return { status: "orphaned", startOffset: null, endOffset: null, confidence: "none" }
  }

  // 1. Direct text-position verification
  if (
    anchor.startOffset >= 0 &&
    anchor.endOffset <= fullText.length &&
    fullText.slice(anchor.startOffset, anchor.endOffset) === anchor.exact
  ) {
    return {
      status: "resolved",
      startOffset: anchor.startOffset,
      endOffset: anchor.endOffset,
      confidence: "exact_offset",
    }
  }

  // 2. Collect all occurrences of exact quote
  const matches: number[] = []
  let cursor = fullText.indexOf(anchor.exact)
  while (cursor !== -1 && matches.length < 50) {
    matches.push(cursor)
    cursor = fullText.indexOf(anchor.exact, cursor + 1)
  }

  if (matches.length === 0) {
    return { status: "orphaned", startOffset: null, endOffset: null, confidence: "none" }
  }

  if (matches.length === 1) {
    const idx = matches[0]!
    return {
      status: "resolved",
      startOffset: idx,
      endOffset: idx + anchor.exact.length,
      confidence: "unique_quote",
    }
  }

  // 3. Disambiguate using prefix + suffix context scoring
  const scored = matches.map((idx) => {
    const pre = fullText.slice(Math.max(0, idx - anchor.prefix.length), idx)
    const suf = fullText.slice(
      idx + anchor.exact.length,
      Math.min(fullText.length, idx + anchor.exact.length + anchor.suffix.length),
    )
    let score = 0
    if (anchor.prefix && pre === anchor.prefix) score += 2
    else if (
      anchor.prefix.length >= 8 &&
      pre.endsWith(anchor.prefix.slice(-Math.min(16, anchor.prefix.length)))
    ) {
      score += 1
    }
    if (anchor.suffix && suf === anchor.suffix) score += 2
    else if (
      anchor.suffix.length >= 8 &&
      suf.startsWith(anchor.suffix.slice(0, Math.min(16, anchor.suffix.length)))
    ) {
      score += 1
    }
    return { idx, score, distance: Math.abs(idx - anchor.startOffset) }
  })

  scored.sort((a, b) => b.score - a.score || a.distance - b.distance)
  const best = scored[0]!
  const runnerUp = scored[1]!

  if (best.score >= 2 && best.score > runnerUp.score) {
    return {
      status: "resolved",
      startOffset: best.idx,
      endOffset: best.idx + anchor.exact.length,
      confidence: "context_match",
    }
  }

  return { status: "ambiguous", startOffset: null, endOffset: null, confidence: "none" }
}
