export type GapValidationResult =
  | { ok: true; gaps: number[] }
  | { ok: false; error: string }

/**
 * Strictly validates a Shell Sort gap sequence against the current array length n.
 * Never silently reorders, clamps, or repairs invalid custom sequences.
 */
export function validateGapSequence(
  gaps: readonly number[],
  n: number,
): GapValidationResult {
  if (!Number.isInteger(n) || n < 0) {
    return { ok: false, error: `Invalid array length n = ${n}.` }
  }

  if (n <= 1) {
    if (gaps.length === 0) {
      return { ok: true, gaps: [] }
    }
    return {
      ok: false,
      error: `Arrays of length ${n} require an empty gap sequence [] (no gaps strictly smaller than ${n}).`,
    }
  }

  if (gaps.length === 0) {
    return {
      ok: false,
      error:
        "Provide at least one positive gap ending with 1 (for example: 4, 2, 1).",
    }
  }

  const normalized: number[] = []
  for (let idx = 0; idx < gaps.length; idx++) {
    const gap = gaps[idx]!
    if (!Number.isFinite(gap) || Number.isNaN(gap) || !Number.isInteger(gap)) {
      return {
        ok: false,
        error: `Gap ${gap} at position ${idx + 1} must be a positive integer (floats and non-finite values are rejected).`,
      }
    }
    if (gap <= 0) {
      return {
        ok: false,
        error: `Gap ${gap} at position ${idx + 1} must be >= 1.`,
      }
    }
    if (gap >= n) {
      return {
        ok: false,
        error: `Gap ${gap} must be strictly smaller than array length n = ${n}.`,
      }
    }
    if (idx > 0 && gap >= gaps[idx - 1]!) {
      return {
        ok: false,
        error: `Gaps must be strictly decreasing (found ${gap} after ${gaps[idx - 1]!} — reorder manually without automatic sorting).`,
      }
    }
    normalized.push(gap)
  }

  if (normalized[normalized.length - 1] !== 1) {
    return {
      ok: false,
      error:
        "Gap sequence must end with final gap 1 to guarantee a completely sorted output.",
    }
  }

  return { ok: true, gaps: normalized }
}

/**
 * Parses comma- or whitespace-separated custom gap text and validates against n.
 */
export function parseCustomGapSequence(
  rawText: string,
  n: number,
): GapValidationResult {
  const trimmed = rawText.trim()
  if (!trimmed) {
    if (n <= 1) {
      return { ok: true, gaps: [] }
    }
    return {
      ok: false,
      error: "Enter a comma-separated decreasing gap sequence ending in 1 (e.g. 4, 2, 1).",
    }
  }

  const tokens = trimmed
    .split(/[\s,]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0)

  const intPattern = /^[+-]?\d+$/
  const parsed: number[] = []
  for (let idx = 0; idx < tokens.length; idx++) {
    const token = tokens[idx]!
    if (!intPattern.test(token)) {
      return {
        ok: false,
        error: `Invalid gap token "${token}" at position ${idx + 1}. Gaps must be positive integers (e.g. 4, 2, 1).`,
      }
    }
    const num = Number(token)
    if (!Number.isSafeInteger(num)) {
      return {
        ok: false,
        error: `Gap token "${token}" is outside safe integer bounds.`,
      }
    }
    parsed.push(num)
  }

  return validateGapSequence(parsed, n)
}
