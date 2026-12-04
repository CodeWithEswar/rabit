import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  emitTwoPointersInit,
  emitTwoPointersResult,
  emptyResultBase,
} from "./helpers"
import { buildTwoPointersInvariant } from "./invariants"
import type { TwoPointersInput } from "./schema"

export function normalizePalindromeCodepoints(
  rawText: string,
  normalize: boolean,
): string[] {
  if (!normalize) {
    return Array.from(rawText)
  }
  const nfkc = rawText.normalize("NFKC")
  const out: string[] = []
  for (const ch of nfkc) {
    if (/[\p{L}\p{N}]/u.test(ch)) {
      out.push(ch.toLowerCase())
    }
  }
  return out
}

export function* executePalindromeCheck(
  parsed: TwoPointersInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const chars = normalizePalindromeCodepoints(
    parsed.textInput,
    parsed.palindromeNormalize,
  )
  const n = chars.length

  yield* emitTwoPointersInit({
    context,
    parsed,
    pointers: {
      left: n > 0 ? 0 : null,
      right: n > 0 ? n - 1 : null,
    },
    detail: {
      title: "Initialize Palindrome Verification",
      formula: parsed.palindromeNormalize
        ? `normalized length = ${n} ("${chars.join("")}")`
        : `exact codepoints = ${n}`,
      detail:
        parsed.palindromeNormalize
          ? "Normalized input via NFKC alphanumeric lowercasing; compare symmetric codepoints."
          : "Using exact Unicode codepoint comparison without normalization.",
      decision: "init",
    },
  })

  yield context.record({
    type: "tp.preprocessed",
    locationKey: "tp.palindrome.preprocess",
    payload: {
      normalizedChars: chars,
      preprocessingOps: parsed.palindromeNormalize ? Array.from(parsed.textInput).length : 0,
      pointers: {
        left: n > 0 ? 0 : null,
        right: n > 0 ? n - 1 : null,
      },
      invariant: buildTwoPointersInvariant({
        mode: "palindrome",
        pointers: { left: 0, right: Math.max(0, n - 1) },
      }),
      detail: {
        title: parsed.palindromeNormalize
          ? "Codepoint stream normalized"
          : "Exact codepoint stream ready",
        formula: `[${chars.map((c) => `'${c}'`).join(", ")}]`,
        detail: `Inspecting ${n} Unicode codepoints from outer bounds inward.`,
        decision: "preprocess",
      },
    },
  })

  if (n <= 1) {
    yield context.record({
      type: "tp.match.recorded",
      locationKey: "tp.palindrome.match",
      metricDeltas: { matchesFound: 1 },
      payload: {
        isPalindrome: true,
        matchedIndices: n === 1 ? [0] : [],
        invariant: buildTwoPointersInvariant({
          mode: "palindrome",
          pointers: { left: 0, right: 0 },
          holds: true,
        }),
        detail: {
          title: "Trivial palindrome",
          formula: `n = ${n} <= 1 -> true`,
          detail: "Empty or single-codepoint normalized sequence is always a palindrome.",
          decision: "palindrome-true",
        },
      },
    })
    const result = emptyResultBase("palindrome")
    result.foundMatch = true
    result.isPalindrome = true
    result.summary = `Verified palindrome (normalized length ${n}).`
    result.formula = "true"
    yield* emitTwoPointersResult({
      context,
      mode: "palindrome",
      result,
      detail: {
        title: "Palindrome verified",
        formula: "true",
        detail: result.summary,
        decision: "palindrome-true",
      },
    })
    return
  }

  let left = 0
  let right = n - 1

  while (left < right) {
    const chL = chars[left]!
    const chR = chars[right]!
    const matches = chL === chR

    yield context.record({
      type: "tp.pair.compared",
      locationKey: "tp.palindrome.compare",
      metricDeltas: { reads: 2, comparisons: 1 },
      payload: {
        activePair: [left, right],
        invariant: buildTwoPointersInvariant({
          mode: "palindrome",
          pointers: { left, right },
          holds: matches,
        }),
        detail: {
          title: matches
            ? `Codepoints match at [${left}] & [${right}]`
            : `Mismatch at [${left}] & [${right}]`,
          formula: `'${chL}' ${matches ? "===" : "!=="} '${chR}'`,
          detail: matches
            ? `Symmetric codepoints '${chL}' match; advance left and decrement right.`
            : `Early exit: '${chL}' differs from '${chR}', so input is not a palindrome.`,
          decision: matches ? "match-continue" : "mismatch-halt",
        },
        metricsDelta: { reads: 2, comparisons: 1 },
      },
    })

    if (!matches) {
      yield context.record({
        type: "tp.match.recorded",
        locationKey: "tp.palindrome.mismatch",
        metricDeltas: { earlyExit: 1 },
        payload: {
          isPalindrome: false,
          mismatchPair: [left, right],
          invariant: buildTwoPointersInvariant({
            mode: "palindrome",
            pointers: { left, right },
            holds: false,
            detail: `Counterexample found at [${left}] ('${chL}') != [${right}] ('${chR}').`,
          }),
          detail: {
            title: "Palindrome false — mismatch detected",
            formula: `'${chL}' !== '${chR}' at [${left}, ${right}]`,
            detail: "Halted immediately on first mismatch.",
            decision: "palindrome-false",
          },
        },
      })

      const result = emptyResultBase("palindrome")
      result.foundMatch = false
      result.isPalindrome = false
      result.summary = `Not a palindrome: '${chL}' at [${left}] !== '${chR}' at [${right}].`
      result.formula = `false (mismatch at [${left}, ${right}])`

      yield* emitTwoPointersResult({
        context,
        mode: "palindrome",
        result,
        detail: {
          title: "Not a palindrome",
          formula: result.formula,
          detail: result.summary,
          decision: "palindrome-false",
        },
      })
      return
    }

    const matchedL = left
    const matchedR = right
    left += 1
    right -= 1
    yield context.record({
      type: "tp.pointers.moved",
      locationKey: "tp.palindrome.step",
      metricDeltas: { pointerMovements: 2 },
      payload: {
        phase: "TRAVERSAL",
        pointers: { left, right },
        activePair: left < right ? [left, right] : null,
        finalizedIndices: [matchedL, matchedR],
        invariant: buildTwoPointersInvariant({
          mode: "palindrome",
          pointers: { left, right },
        }),
        detail: {
          title: `Shrink bounds -> [${left}, ${right}]`,
          formula: `left = ${left}, right = ${right}`,
          detail: `Verified pair [${matchedL}, ${matchedR}]; continuing inward.`,
          decision: "advance-both",
        },
        metricsDelta: { pointerMovements: 2 },
      },
    })
  }

  yield context.record({
    type: "tp.match.recorded",
    locationKey: "tp.palindrome.verified",
    metricDeltas: { matchesFound: 1 },
    payload: {
      isPalindrome: true,
      matchedIndices: left === right ? [left] : [],
      invariant: buildTwoPointersInvariant({
        mode: "palindrome",
        pointers: { left, right },
        holds: true,
      }),
      detail: {
        title: "All mirrored pairs matched",
        formula: "isPalindrome = true",
        detail: "Every outer pair compared identically through the midpoint.",
        decision: "palindrome-true",
      },
    },
  })

  const result = emptyResultBase("palindrome")
  result.foundMatch = true
  result.isPalindrome = true
  result.summary = `Verified palindrome across ${n} ${parsed.palindromeNormalize ? "normalized alphanumeric" : "exact Unicode"} codepoints.`
  result.formula = "true"

  yield* emitTwoPointersResult({
    context,
    mode: "palindrome",
    result,
    detail: {
      title: "Palindrome verified",
      formula: "true",
      detail: result.summary,
      decision: "palindrome-true",
    },
  })
}
