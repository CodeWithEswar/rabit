import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import type { SlidingWindowVariant } from "../../../structures/arrays/sliding-window-state"
import {
  buildSlidingWindowInvariant,
  emitSlidingWindowInit,
  emitSlidingWindowResult,
  emptySwResult,
  snapshotFreqMap,
} from "./helpers"
import type { SlidingWindowInput } from "./schema"

function prepareCodePoints(raw: string, normalizeCase: boolean): string[] {
  const source = normalizeCase ? raw.toLowerCase() : raw
  return Array.from(source)
}

export function* executeUniqueSubstring(
  parsed: SlidingWindowInput,
  variant: SlidingWindowVariant,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const symbols = prepareCodePoints(parsed.textInput, parsed.normalizeCase)
  const n = symbols.length
  const effectiveVar =
    variant === "last-seen-jump" ? "last-seen-jump" : "frequency-contraction"

  yield* emitSlidingWindowInit({
    context,
    parsed,
    variant: effectiveVar,
    symbols,
    patternSymbols: [],
    locationKey: "window.initialize",
    detail: {
      title:
        effectiveVar === "last-seen-jump"
          ? "Initialize Unique Substring (Last-Seen Jump)"
          : "Initialize Unique Substring (Frequency Contraction)",
      formula: `codePoints = ${n}`,
      detail:
        effectiveVar === "last-seen-jump"
          ? "Track last-seen index per code point and jump left = max(left, prev + 1)."
          : "Maintain window character counts and contract left until duplicate count drops to 1.",
      decision: "init",
    },
  })

  if (n === 0) {
    const res = emptySwResult("longest-unique-substring", effectiveVar)
    res.found = true
    res.bestRange = { start: 0, endExclusive: 0 }
    res.bestNumericValue = 0
    res.bestSubstring = ""
    res.formula = "length = 0, range = [0, 0)"
    res.summary = "Empty text yields longest unique substring length 0."
    yield* emitSlidingWindowResult({
      context,
      locationKey: "window.evaluate",
      result: res,
      detail: {
        title: "Empty text",
        formula: res.formula,
        detail: res.summary,
        decision: "completed",
      },
    })
    return
  }

  let left = 0
  let bestStart = 0
  let bestLength = 0

  if (effectiveVar === "last-seen-jump") {
    const lastSeen = new Map<string, number>()
    for (let right = 0; right < n; right++) {
      const ch = symbols[right]!
      const prev = lastSeen.get(ch)
      let jumped = false
      let jumpDist = 0
      if (prev !== undefined && prev >= left) {
        jumpDist = prev + 1 - left
        left = prev + 1
        jumped = true
      }
      lastSeen.set(ch, right)
      const len = right - left + 1
      const improved = len > bestLength
      if (improved) {
        bestLength = len
        bestStart = left
      }

      yield context.record({
        type: "sw.window.updated",
        locationKey: jumped ? "substring.jump-left" : "substring.update-last-seen",
        metricDeltas: {
          reads: 1,
          comparisons: 2,
          ...(improved ? { bestUpdates: 1 } : {}),
        },
        payload: {
          phase: jumped ? "CONTRACTING" : "EVALUATING",
          activeRange: { start: left, endExclusive: right + 1 },
          bestRange: { start: bestStart, endExclusive: bestStart + bestLength },
          incomingIndex: right,
          windowValid: true,
          lastSeenMap: Array.from(lastSeen.entries()).map(([key, index]) => ({
            key,
            index,
          })),
          invariant: buildSlidingWindowInvariant({
            mode: "longest-unique-substring",
            start: left,
            endExclusive: right + 1,
            detail: "Every code point in [left, right] has lastSeen < left or equals right.",
          }),
          detail: {
            title: jumped
              ? `Jump left +${jumpDist} -> ${left} on duplicate '${ch}'`
              : `Accepted '${ch}' at [${right}]`,
            formula: `left=${left}, right=${right}, best="${symbols.slice(bestStart, bestStart + bestLength).join("")}"`,
            detail: jumped
              ? `Previous '${ch}' at ${prev} >= old left; jumped left to ${left} without backward scan.`
              : `No active duplicate of '${ch}'; window len = ${len}.`,
            decision: jumped ? "jump-left" : improved ? "update-best" : "retain",
          },
          metricsDelta: {
            characterReads: 1,
            mapReads: 1,
            mapWrites: 1,
            windowExpansions: 1,
            evaluatedWindows: 1,
            bestComparisons: 1,
            bestUpdates: improved ? 1 : 0,
            pointerAssignments: jumped ? 1 : 0,
            pointerDistance: jumpDist,
          },
        },
      })
    }
  } else {
    const freq = new Map<string, number>()
    for (let right = 0; right < n; right++) {
      const ch = symbols[right]!
      const nextCnt = (freq.get(ch) ?? 0) + 1
      freq.set(ch, nextCnt)

      yield context.record({
        type: "sw.window.updated",
        locationKey: "window.expand",
        metricDeltas: { reads: 1, comparisons: 1 },
        payload: {
          phase: "EXPANDING",
          activeRange: { start: left, endExclusive: right + 1 },
          bestRange:
            bestLength > 0
              ? { start: bestStart, endExclusive: bestStart + bestLength }
              : null,
          incomingIndex: right,
          windowValid: nextCnt <= 1,
          frequencies: snapshotFreqMap(freq),
          detail: {
            title: `Include '${ch}' at [${right}] (count=${nextCnt})`,
            formula: `freq['${ch}'] = ${nextCnt}`,
            detail:
              nextCnt > 1
                ? `Duplicate '${ch}' encountered; contract left until freq['${ch}'] === 1.`
                : `Window [${left}, ${right + 1}) remains duplicate-free.`,
            decision: nextCnt > 1 ? "duplicate-contract" : "valid-expand",
          },
          metricsDelta: {
            characterReads: 1,
            mapReads: 1,
            mapWrites: 1,
            windowExpansions: 1,
            peakLiveFrequencyKeys: freq.size,
            constraintChecks: 1,
          },
        },
      })

      while ((freq.get(ch) ?? 0) > 1) {
        const outIdx = left
        const outChar = symbols[outIdx]!
        const rem = (freq.get(outChar) ?? 1) - 1
        let deleted = 0
        if (rem <= 0) {
          freq.delete(outChar)
          deleted = 1
        } else {
          freq.set(outChar, rem)
        }
        left += 1
        yield context.record({
          type: "sw.window.updated",
          locationKey: "window.contract",
          metricDeltas: { reads: 1, comparisons: 1 },
          payload: {
            phase: "CONTRACTING",
            activeRange: { start: left, endExclusive: right + 1 },
            bestRange:
              bestLength > 0
                ? { start: bestStart, endExclusive: bestStart + bestLength }
                : null,
            outgoingIndex: outIdx,
            windowValid: (freq.get(ch) ?? 0) <= 1,
            frequencies: snapshotFreqMap(freq),
            detail: {
              title: `Contract left -> ${left} (dropped '${outChar}')`,
              formula: `freq['${ch}'] = ${freq.get(ch) ?? 0}`,
              detail: `Removed '${outChar}' at [${outIdx}] while resolving duplicate '${ch}'.`,
              decision: "contract",
            },
            metricsDelta: {
              characterReads: 1,
              mapReads: 1,
              mapWrites: deleted ? 0 : 1,
              mapDeletions: deleted,
              windowContractions: 1,
              pointerAssignments: 1,
              pointerDistance: 1,
              constraintChecks: 1,
            },
          },
        })
      }

      const len = right - left + 1
      const improved = len > bestLength
      if (improved) {
        bestLength = len
        bestStart = left
      }

      yield context.record({
        type: "sw.window.updated",
        locationKey: "window.evaluate",
        metricDeltas: {
          comparisons: 1,
          ...(improved ? { bestUpdates: 1 } : {}),
        },
        payload: {
          phase: "EVALUATING",
          activeRange: { start: left, endExclusive: right + 1 },
          bestRange: { start: bestStart, endExclusive: bestStart + bestLength },
          windowValid: true,
          frequencies: snapshotFreqMap(freq),
          detail: {
            title: improved
              ? `New best "${symbols.slice(left, right + 1).join("")}" (len=${len})`
              : `Valid window len=${len}`,
            formula: `bestLength = ${bestLength}`,
            detail: `Evaluated duplicate-free range [${left}, ${right + 1}).`,
            decision: improved ? "update-best" : "retain-best",
          },
          metricsDelta: {
            evaluatedWindows: 1,
            bestComparisons: 1,
            bestUpdates: improved ? 1 : 0,
          },
        },
      })
    }
  }

  const bestSub = symbols.slice(bestStart, bestStart + bestLength).join("")
  const res = emptySwResult("longest-unique-substring", effectiveVar)
  res.found = true
  res.bestRange = { start: bestStart, endExclusive: bestStart + bestLength }
  res.bestNumericValue = bestLength
  res.bestSubstring = bestSub
  res.formula = `"${bestSub}" (length ${bestLength}) at [${bestStart}, ${bestStart + bestLength})`
  res.summary = `Longest unique substring is "${bestSub}" with length ${bestLength} at code-point range [${bestStart}, ${bestStart + bestLength}).`

  yield* emitSlidingWindowResult({
    context,
    locationKey: "window.evaluate",
    result: res,
    detail: {
      title: "Unique substring search complete",
      formula: res.formula,
      detail: res.summary,
      decision: "completed",
    },
  })
}

export function* executeKDistinctSubstring(
  parsed: SlidingWindowInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const symbols = prepareCodePoints(parsed.textInput, parsed.normalizeCase)
  const n = symbols.length
  const k = parsed.distinctLimit
  const exactMode = parsed.mode === "exactly-k-distinct"

  yield* emitSlidingWindowInit({
    context,
    parsed,
    variant: "canonical",
    symbols,
    patternSymbols: [],
    locationKey: "window.initialize",
    detail: {
      title: exactMode
        ? `Initialize Exactly K=${k} Distinct Substring`
        : `Initialize At Most K=${k} Distinct Substring`,
      formula: `distinct ${exactMode ? "===" : "<="} ${k}`,
      detail: exactMode
        ? `Contract when distinct > ${k} and evaluate candidates only when distinct === ${k}.`
        : `Contract when distinct > ${k} and evaluate every restored window.`,
      decision: "init",
    },
  })

  if (k === 0) {
    const res = emptySwResult(parsed.mode, "canonical")
    res.found = true
    res.bestRange = { start: 0, endExclusive: 0 }
    res.bestNumericValue = 0
    res.bestSubstring = ""
    res.formula = "K = 0 -> length 0, [0, 0)"
    res.summary = "With distinctLimit K = 0, the qualifying substring is empty [0, 0)."
    yield* emitSlidingWindowResult({
      context,
      locationKey: "window.evaluate",
      result: res,
      detail: {
        title: "Zero distinct limit",
        formula: res.formula,
        detail: res.summary,
        decision: "completed",
      },
    })
    return
  }

  const freq = new Map<string, number>()
  let left = 0
  let bestLength: number | null = null
  let bestStart = -1

  for (let right = 0; right < n; right++) {
    const ch = symbols[right]!
    freq.set(ch, (freq.get(ch) ?? 0) + 1)

    yield context.record({
      type: "sw.window.updated",
      locationKey: "window.expand",
      metricDeltas: { reads: 1, comparisons: 1 },
      payload: {
        phase: "EXPANDING",
        activeRange: { start: left, endExclusive: right + 1 },
        bestRange:
          bestLength !== null
            ? { start: bestStart, endExclusive: bestStart + bestLength }
            : null,
        incomingIndex: right,
        windowValid: freq.size <= k,
        frequencies: snapshotFreqMap(freq),
        detail: {
          title: `Expand right -> ${right} ('${ch}')`,
          formula: `distinct = ${freq.size} (limit K=${k})`,
          detail:
            freq.size > k
              ? `Distinct count ${freq.size} > ${k}; contract left.`
              : `Included '${ch}'; distinct count = ${freq.size}.`,
          decision: freq.size > k ? "contract-needed" : "expand",
        },
        metricsDelta: {
          characterReads: 1,
          mapReads: 1,
          mapWrites: 1,
          windowExpansions: 1,
          peakLiveFrequencyKeys: freq.size,
          constraintChecks: 1,
        },
      },
    })

    while (freq.size > k) {
      const outIdx = left
      const outChar = symbols[outIdx]!
      const nextCnt = (freq.get(outChar) ?? 1) - 1
      let del = 0
      if (nextCnt <= 0) {
        freq.delete(outChar)
        del = 1
      } else {
        freq.set(outChar, nextCnt)
      }
      left += 1
      yield context.record({
        type: "sw.window.updated",
        locationKey: "window.contract",
        metricDeltas: { reads: 1, comparisons: 1 },
        payload: {
          phase: "CONTRACTING",
          activeRange: { start: left, endExclusive: right + 1 },
          bestRange:
            bestLength !== null
              ? { start: bestStart, endExclusive: bestStart + bestLength }
              : null,
          outgoingIndex: outIdx,
          windowValid: freq.size <= k,
          frequencies: snapshotFreqMap(freq),
          detail: {
            title: `Contract left -> ${left} (removed '${outChar}')`,
            formula: `distinct = ${freq.size}`,
            detail: `Reduced active window to ${freq.size} distinct characters.`,
            decision: "contract",
          },
          metricsDelta: {
            characterReads: 1,
            mapReads: 1,
            mapWrites: del ? 0 : 1,
            mapDeletions: del,
            windowContractions: 1,
            pointerAssignments: 1,
            pointerDistance: 1,
            constraintChecks: 1,
          },
        },
      })
    }

    const qualifies = exactMode ? freq.size === k : freq.size <= k
    const len = right - left + 1
    const improved = qualifies && (bestLength === null || len > bestLength)
    if (improved) {
      bestLength = len
      bestStart = left
    }

    yield context.record({
      type: "sw.window.updated",
      locationKey: "window.evaluate",
      metricDeltas: {
        comparisons: 1,
        ...(improved ? { bestUpdates: 1 } : {}),
      },
      payload: {
        phase: "EVALUATING",
        activeRange: { start: left, endExclusive: right + 1 },
        bestRange:
          bestLength !== null
            ? { start: bestStart, endExclusive: bestStart + bestLength }
            : null,
        windowValid: qualifies,
        frequencies: snapshotFreqMap(freq),
        detail: {
          title: qualifies
            ? improved
              ? `New best "${symbols.slice(left, right + 1).join("")}" (len=${len})`
              : `Qualified [${left}, ${right + 1}) len=${len}`
            : `Only ${freq.size} < ${k} distinct characters`,
          formula: `distinct = ${freq.size}, bestLen = ${bestLength ?? 0}`,
          detail: qualifies
            ? `Evaluated valid substring with ${freq.size} distinct characters.`
            : "Waiting until distinct count reaches K.",
          decision: improved ? "update-best" : qualifies ? "retain-best" : "skip",
        },
        metricsDelta: {
          evaluatedWindows: qualifies ? 1 : 0,
          bestComparisons: qualifies ? 1 : 0,
          bestUpdates: improved ? 1 : 0,
        },
      },
    })
  }

  const res = emptySwResult(parsed.mode, "canonical")
  if (bestLength !== null && bestStart >= 0) {
    const sub = symbols.slice(bestStart, bestStart + bestLength).join("")
    res.found = true
    res.bestRange = { start: bestStart, endExclusive: bestStart + bestLength }
    res.bestNumericValue = bestLength
    res.bestSubstring = sub
    res.formula = `"${sub}" (length ${bestLength}) at [${bestStart}, ${bestStart + bestLength})`
    res.summary = `Longest substring (${parsed.mode}, K=${k}) is "${sub}" (length ${bestLength}) at [${bestStart}, ${bestStart + bestLength}).`
  } else {
    res.found = false
    res.bestRange = null
    res.bestNumericValue = null
    res.bestSubstring = null
    res.formula = `null (no substring reaches K=${k} distinct characters)`
    res.summary = `No substring contains exactly ${k} distinct characters.`
  }

  yield* emitSlidingWindowResult({
    context,
    locationKey: "window.evaluate",
    result: res,
    detail: {
      title: "Distinct character substring search complete",
      formula: res.formula,
      detail: res.summary,
      decision: "completed",
    },
  })
}

export function* executePatternAndAnagramMatching(
  parsed: SlidingWindowInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const text = prepareCodePoints(parsed.textInput, parsed.normalizeCase)
  const pat = prepareCodePoints(parsed.patternInput, parsed.normalizeCase)
  const n = text.length
  const m = pat.length
  const findAll = parsed.mode === "find-anagrams"

  const req = new Map<string, number>()
  for (const ch of pat) {
    req.set(ch, (req.get(ch) ?? 0) + 1)
  }
  const requiredKinds = req.size
  const win = new Map<string, number>()

  yield* emitSlidingWindowInit({
    context,
    parsed,
    variant: "canonical",
    symbols: text,
    patternSymbols: pat,
    frequencies: snapshotFreqMap(win, req),
    requiredKinds,
    satisfiedKinds: 0,
    locationKey: "window.initialize",
    detail: {
      title: findAll
        ? `Initialize Find All Anagrams (|pattern|=${m})`
        : `Initialize Permutation in String (|pattern|=${m})`,
      formula: `requiredKinds = ${requiredKinds}, windowSize = ${m}`,
      detail: "Maintain exact character multiplicities incrementally in O(n + m) expected time.",
      decision: "init",
    },
  })

  if (m === 0) {
    const allBoundaries = findAll
      ? Array.from({ length: n + 1 }, (_, i) => i)
      : []
    const res = emptySwResult(parsed.mode, "canonical")
    res.found = true
    res.bestRange = { start: 0, endExclusive: 0 }
    res.bestNumericValue = findAll ? allBoundaries.length : 1
    res.bestSubstring = ""
    res.anagramIndices = allBoundaries
    res.outputValues = allBoundaries
    res.permutationMatched = true
    res.formula = findAll
      ? `empty pattern -> boundaries [0..${n}]`
      : "empty pattern -> true at [0, 0)"
    res.summary = findAll
      ? `Empty pattern matches every boundary 0..${n} (${allBoundaries.length} entries).`
      : "Empty pattern matches range [0, 0)."
    yield* emitSlidingWindowResult({
      context,
      locationKey: "window.evaluate",
      result: res,
      detail: {
        title: "Empty pattern matched",
        formula: res.formula,
        detail: res.summary,
        decision: "completed",
      },
    })
    return
  }

  if (m > n) {
    const res = emptySwResult(parsed.mode, "canonical")
    res.found = false
    res.anagramIndices = []
    res.permutationMatched = false
    res.formula = findAll ? "[]" : "false (|pattern| > |text|)"
    res.summary = `Pattern length (${m}) exceeds text length (${n}); no permutation possible.`
    yield* emitSlidingWindowResult({
      context,
      locationKey: "window.evaluate",
      result: res,
      detail: {
        title: "Pattern longer than text",
        formula: res.formula,
        detail: res.summary,
        decision: "completed",
      },
    })
    return
  }

  let matchedKinds = 0
  const matches: number[] = []
  let firstRange: { start: number; endExclusive: number } | null = null

  for (let right = 0; right < n; right++) {
    const inCh = text[right]!
    const inReq = req.get(inCh)
    if (inReq !== undefined) {
      const nextCnt = (win.get(inCh) ?? 0) + 1
      win.set(inCh, nextCnt)
      if (nextCnt === inReq) {
        matchedKinds += 1
      } else if (nextCnt === inReq + 1) {
        matchedKinds -= 1
      }
    }

    let outIdx: number | null = null
    if (right >= m) {
      outIdx = right - m
      const outCh = text[outIdx]!
      const outReq = req.get(outCh)
      if (outReq !== undefined) {
        const prevCnt = win.get(outCh) ?? 0
        const nextCnt = prevCnt - 1
        if (prevCnt === outReq) {
          matchedKinds -= 1
        } else if (nextCnt === outReq) {
          matchedKinds += 1
        }
        if (nextCnt <= 0) {
          win.delete(outCh)
        } else {
          win.set(outCh, nextCnt)
        }
      }
    }

    const left = Math.max(0, right - m + 1)
    const isComplete = right >= m - 1
    const isMatch = isComplete && matchedKinds === requiredKinds
    if (isMatch) {
      matches.push(left)
      if (firstRange === null) {
        firstRange = { start: left, endExclusive: right + 1 }
      }
    }

    yield context.record({
      type: "sw.window.updated",
      locationKey: "frequency.check-constraint",
      metricDeltas: {
        reads: outIdx !== null ? 2 : 1,
        comparisons: isComplete ? 1 : 0,
        ...(isMatch ? { outputWrites: 1, bestUpdates: 1 } : {}),
      },
      payload: {
        phase: isComplete ? "EVALUATING" : "BUILDING_WINDOW",
        activeRange: { start: left, endExclusive: right + 1 },
        bestRange: isMatch ? { start: left, endExclusive: right + 1 } : firstRange,
        incomingIndex: right,
        outgoingIndex: outIdx,
        windowValid: isMatch,
        requiredKinds,
        satisfiedKinds: matchedKinds,
        frequencies: snapshotFreqMap(win, req),
        outputAppend: isMatch ? left : undefined,
        detail: {
          title: isMatch
            ? `Anagram match at [${left}, ${right + 1})`
            : isComplete
              ? `Window [${left}, ${right + 1}) matched ${matchedKinds}/${requiredKinds} kinds`
              : `Building pattern window [0, ${right + 1})`,
          formula: `matchedKinds = ${matchedKinds} / ${requiredKinds}`,
          detail: isMatch
            ? `All required character multiplicities match at index ${left}.`
            : "Sliding fixed pattern-length frequency window.",
          decision: isMatch ? "match-found" : "slide",
        },
        metricsDelta: {
          characterReads: outIdx !== null ? 2 : 1,
          mapReads: 1 + (outIdx !== null ? 1 : 0),
          mapWrites: inReq !== undefined ? 1 : 0,
          evaluatedWindows: isComplete ? 1 : 0,
          constraintChecks: isComplete ? 1 : 0,
          outputWrites: isMatch ? 1 : 0,
          ...(right >= m ? { completeSlides: 1 } : {}),
        },
      },
    })

    if (!findAll && isMatch) {
      const sub = text.slice(left, right + 1).join("")
      const res = emptySwResult("permutation-in-string", "canonical")
      res.found = true
      res.bestRange = { start: left, endExclusive: right + 1 }
      res.bestSubstring = sub
      res.permutationMatched = true
      res.outputValues = [left]
      res.formula = `true -> "${sub}" at [${left}, ${right + 1})`
      res.summary = `Found contiguous permutation "${sub}" at [${left}, ${right + 1}).`
      yield* emitSlidingWindowResult({
        context,
        locationKey: "window.evaluate",
        result: res,
        detail: {
          title: "Permutation found",
          formula: res.formula,
          detail: res.summary,
          decision: "completed",
        },
      })
      return
    }
  }

  const res = emptySwResult(parsed.mode, "canonical")
  res.found = matches.length > 0
  res.bestRange = firstRange
  res.bestNumericValue = matches.length
  res.bestSubstring =
    firstRange !== null
      ? text.slice(firstRange.start, firstRange.endExclusive).join("")
      : null
  res.anagramIndices = matches
  res.outputValues = matches
  res.permutationMatched = matches.length > 0
  res.formula = findAll
    ? `[${matches.join(", ")}]`
    : matches.length > 0
      ? "true"
      : "false"
  res.summary = findAll
    ? `Found ${matches.length} anagram start indices: [${matches.join(", ")}].`
    : "No permutation of the pattern exists in text."

  yield* emitSlidingWindowResult({
    context,
    locationKey: "window.evaluate",
    result: res,
    detail: {
      title: findAll ? "All anagrams scan complete" : "Permutation scan complete",
      formula: res.formula,
      detail: res.summary,
      decision: "completed",
    },
  })
}

export function* executeMinimumWindowSubstring(
  parsed: SlidingWindowInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const text = prepareCodePoints(parsed.textInput, parsed.normalizeCase)
  const pat = prepareCodePoints(parsed.patternInput, parsed.normalizeCase)
  const n = text.length
  const m = pat.length

  const required = new Map<string, number>()
  for (const ch of pat) {
    required.set(ch, (required.get(ch) ?? 0) + 1)
  }
  const requiredKinds = required.size
  const win = new Map<string, number>()

  yield* emitSlidingWindowInit({
    context,
    parsed,
    variant: "canonical",
    symbols: text,
    patternSymbols: pat,
    frequencies: snapshotFreqMap(win, required),
    requiredKinds,
    satisfiedKinds: 0,
    locationKey: "window.initialize",
    detail: {
      title: `Initialize Minimum Window Substring (|pattern|=${m})`,
      formula: `requiredKinds = ${requiredKinds}`,
      detail: "Expand right until formed === requiredKinds, then shrink left while validity holds.",
      decision: "init",
    },
  })

  if (m === 0) {
    const res = emptySwResult("minimum-window-substring", "canonical")
    res.found = true
    res.bestRange = { start: 0, endExclusive: 0 }
    res.bestNumericValue = 0
    res.bestSubstring = ""
    res.formula = '"" (length 0, [0, 0))'
    res.summary = "Empty pattern yields empty minimum window [0, 0)."
    yield* emitSlidingWindowResult({
      context,
      locationKey: "window.evaluate",
      result: res,
      detail: {
        title: "Empty pattern",
        formula: res.formula,
        detail: res.summary,
        decision: "completed",
      },
    })
    return
  }

  let formed = 0
  let left = 0
  let bestStart = -1
  let bestLength: number | null = null

  for (let right = 0; right < n; right++) {
    const ch = text[right]!
    const reqCnt = required.get(ch)
    if (reqCnt !== undefined) {
      const nextCnt = (win.get(ch) ?? 0) + 1
      win.set(ch, nextCnt)
      if (nextCnt === reqCnt) formed += 1
    }

    yield context.record({
      type: "sw.window.updated",
      locationKey: "window.expand",
      metricDeltas: { reads: 1, comparisons: 1 },
      payload: {
        phase: "EXPANDING",
        activeRange: { start: left, endExclusive: right + 1 },
        bestRange:
          bestLength !== null
            ? { start: bestStart, endExclusive: bestStart + bestLength }
            : null,
        incomingIndex: right,
        windowValid: formed === requiredKinds,
        requiredKinds,
        satisfiedKinds: formed,
        frequencies: snapshotFreqMap(win, required),
        detail: {
          title: `Expand right -> ${right} ('${ch}')`,
          formula: `formed = ${formed} / ${requiredKinds}`,
          detail:
            formed === requiredKinds
              ? "All required multiplicities satisfied; begin left contraction."
              : `Expanded window; formed kinds = ${formed}/${requiredKinds}.`,
          decision: formed === requiredKinds ? "satisfied-contract" : "expand",
        },
        metricsDelta: {
          characterReads: 1,
          mapReads: 1,
          mapWrites: reqCnt !== undefined ? 1 : 0,
          windowExpansions: 1,
          peakLiveFrequencyKeys: win.size,
          constraintChecks: 1,
        },
      },
    })

    while (formed === requiredKinds && left <= right) {
      const len = right - left + 1
      const improved = bestLength === null || len < bestLength
      if (improved) {
        bestLength = len
        bestStart = left
      }

      const outIdx = left
      const outCh = text[outIdx]!
      const outReq = required.get(outCh)
      let deleted = 0
      if (outReq !== undefined) {
        const nextCnt = (win.get(outCh) ?? 1) - 1
        if (nextCnt < outReq) {
          formed -= 1
        }
        if (nextCnt <= 0) {
          win.delete(outCh)
          deleted = 1
        } else {
          win.set(outCh, nextCnt)
        }
      }
      left += 1

      yield context.record({
        type: "sw.window.updated",
        locationKey: "window.contract",
        metricDeltas: {
          reads: 1,
          comparisons: 2,
          ...(improved ? { bestUpdates: 1 } : {}),
        },
        payload: {
          phase: "CONTRACTING",
          activeRange: { start: left, endExclusive: right + 1 },
          bestRange:
            bestLength !== null
              ? { start: bestStart, endExclusive: bestStart + bestLength }
              : null,
          outgoingIndex: outIdx,
          windowValid: formed === requiredKinds,
          requiredKinds,
          satisfiedKinds: formed,
          frequencies: snapshotFreqMap(win, required),
          detail: {
            title: improved
              ? `Recorded min "${text.slice(outIdx, right + 1).join("")}" (len=${len}); contract to ${left}`
              : `Contracted left -> ${left} (removed '${outCh}')`,
            formula: `best = ${bestLength}, formed = ${formed}/${requiredKinds}`,
            detail: `Removed '${outCh}' at [${outIdx}]; advanced left to ${left}.`,
            decision: improved ? "update-best-contract" : "contract",
          },
          metricsDelta: {
            characterReads: 1,
            mapReads: outReq !== undefined ? 1 : 0,
            mapWrites: outReq !== undefined && !deleted ? 1 : 0,
            mapDeletions: deleted,
            windowContractions: 1,
            evaluatedWindows: 1,
            bestComparisons: 1,
            bestUpdates: improved ? 1 : 0,
            pointerAssignments: 1,
            pointerDistance: 1,
            constraintChecks: 1,
          },
        },
      })
    }
  }

  const res = emptySwResult("minimum-window-substring", "canonical")
  if (bestLength !== null && bestStart >= 0) {
    const bestSub = text.slice(bestStart, bestStart + bestLength).join("")
    res.found = true
    res.bestRange = { start: bestStart, endExclusive: bestStart + bestLength }
    res.bestNumericValue = bestLength
    res.bestSubstring = bestSub
    res.formula = `"${bestSub}" (length ${bestLength}) at [${bestStart}, ${bestStart + bestLength})`
    res.summary = `Minimum window substring is "${bestSub}" (length ${bestLength}) at [${bestStart}, ${bestStart + bestLength}).`
  } else {
    res.found = false
    res.bestRange = null
    res.bestNumericValue = null
    res.bestSubstring = null
    res.formula = "null (pattern cannot be covered)"
    res.summary = "No substring covers all required pattern multiplicities."
  }

  yield* emitSlidingWindowResult({
    context,
    locationKey: "window.evaluate",
    result: res,
    detail: {
      title: res.found ? "Minimum window found" : "No valid window",
      formula: res.formula,
      detail: res.summary,
      decision: "completed",
    },
  })
}

function computeActualMaxFreq(freq: ReadonlyMap<string, number>): number {
  let maxVal = 0
  for (const count of freq.values()) {
    if (count > maxVal) maxVal = count
  }
  return maxVal
}

export function* executeCharacterReplacement(
  parsed: SlidingWindowInput,
  variant: SlidingWindowVariant,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const symbols = prepareCodePoints(parsed.textInput, parsed.normalizeCase)
  const n = symbols.length
  const k = parsed.budgetK
  const effectiveVar =
    variant === "exact-frequency" ? "exact-frequency" : "historical-max"

  yield* emitSlidingWindowInit({
    context,
    parsed,
    variant: effectiveVar,
    symbols,
    patternSymbols: [],
    locationKey: "window.initialize",
    detail: {
      title:
        effectiveVar === "exact-frequency"
          ? `Initialize Character Replacement (Exact Max, K=${k})`
          : `Initialize Character Replacement (Historical Max, K=${k})`,
      formula: `windowLength - maxFreq <= ${k}`,
      detail:
        effectiveVar === "exact-frequency"
          ? "Recomputes actual current maximum frequency across live window keys on contraction."
          : "Uses nondecreasing historicalMax optimization while tracking actual current maximum separately for visualization.",
      decision: "init",
    },
  })

  if (n === 0) {
    const res = emptySwResult("character-replacement", effectiveVar)
    res.found = true
    res.bestRange = { start: 0, endExclusive: 0 }
    res.bestNumericValue = 0
    res.bestSubstring = ""
    res.formula = "length = 0 at [0, 0)"
    res.summary = "Empty string yields length 0."
    yield* emitSlidingWindowResult({
      context,
      locationKey: "window.evaluate",
      result: res,
      detail: {
        title: "Empty input",
        formula: res.formula,
        detail: res.summary,
        decision: "completed",
      },
    })
    return
  }

  const freq = new Map<string, number>()
  let left = 0
  let historicalMax = 0
  let bestLength = 0
  let bestStart = 0

  for (let right = 0; right < n; right++) {
    const ch = symbols[right]!
    const nextCnt = (freq.get(ch) ?? 0) + 1
    freq.set(ch, nextCnt)
    if (nextCnt > historicalMax) historicalMax = nextCnt

    const actualMax = computeActualMaxFreq(freq)
    const trackedMax =
      effectiveVar === "exact-frequency" ? actualMax : historicalMax

    yield context.record({
      type: "sw.window.updated",
      locationKey: "window.expand",
      metricDeltas: { reads: 1, comparisons: 1 },
      payload: {
        phase: "EXPANDING",
        activeRange: { start: left, endExclusive: right + 1 },
        bestRange:
          bestLength > 0
            ? { start: bestStart, endExclusive: bestStart + bestLength }
            : null,
        incomingIndex: right,
        historicalMaxFrequency: historicalMax,
        actualMaxFrequency: actualMax,
        windowValid: right - left + 1 - actualMax <= k,
        frequencies: snapshotFreqMap(freq),
        detail: {
          title: `Expand right -> ${right} ('${ch}')`,
          formula: `len(${right - left + 1}) - ${effectiveVar === "exact-frequency" ? "actualMax" : "histMax"}(${trackedMax}) = ${right - left + 1 - trackedMax}`,
          detail: `actualMax=${actualMax}, historicalMax=${historicalMax}, budget K=${k}.`,
          decision: right - left + 1 - trackedMax > k ? "contract-needed" : "valid",
        },
        metricsDelta: {
          characterReads: 1,
          mapReads: 1,
          mapWrites: 1,
          windowExpansions: 1,
          peakLiveFrequencyKeys: freq.size,
          constraintChecks: 1,
        },
      },
    })

    while (
      right - left + 1 - (effectiveVar === "exact-frequency" ? computeActualMaxFreq(freq) : historicalMax) > k
    ) {
      const outIdx = left
      const outCh = symbols[outIdx]!
      const rem = (freq.get(outCh) ?? 1) - 1
      let del = 0
      if (rem <= 0) {
        freq.delete(outCh)
        del = 1
      } else {
        freq.set(outCh, rem)
      }
      left += 1
      const curActual = computeActualMaxFreq(freq)
      yield context.record({
        type: "sw.window.updated",
        locationKey: "window.contract",
        metricDeltas: { reads: 1, comparisons: 1 },
        payload: {
          phase: "CONTRACTING",
          activeRange: { start: left, endExclusive: right + 1 },
          bestRange:
            bestLength > 0
              ? { start: bestStart, endExclusive: bestStart + bestLength }
              : null,
          outgoingIndex: outIdx,
          historicalMaxFrequency: historicalMax,
          actualMaxFrequency: curActual,
          windowValid: right - left + 1 - curActual <= k,
          frequencies: snapshotFreqMap(freq),
          detail: {
            title: `Contract left -> ${left} (removed '${outCh}')`,
            formula: `actualMax=${curActual}, histMax=${historicalMax}`,
            detail: `Shrunk working window to [${left}, ${right + 1}).`,
            decision: "contract",
          },
          metricsDelta: {
            characterReads: 1,
            mapReads: 1,
            mapWrites: del ? 0 : 1,
            mapDeletions: del,
            windowContractions: 1,
            pointerAssignments: 1,
            pointerDistance: 1,
            constraintChecks: 1,
          },
        },
      })
    }

    const len = right - left + 1
    const curActualEnd = computeActualMaxFreq(freq)
    const genuinelyValid = len - curActualEnd <= k
    const improved = len > bestLength && (effectiveVar === "exact-frequency" || genuinelyValid)
    if (improved) {
      bestLength = len
      bestStart = left
    }

    yield context.record({
      type: "sw.window.updated",
      locationKey: "window.evaluate",
      metricDeltas: {
        comparisons: 1,
        ...(improved ? { bestUpdates: 1 } : {}),
      },
      payload: {
        phase: "EVALUATING",
        activeRange: { start: left, endExclusive: right + 1 },
        bestRange:
          bestLength > 0
            ? { start: bestStart, endExclusive: bestStart + bestLength }
            : null,
        historicalMaxFrequency: historicalMax,
        actualMaxFrequency: curActualEnd,
        windowValid: genuinelyValid,
        frequencies: snapshotFreqMap(freq),
        detail: {
          title: improved
            ? `New best replacement window [${left}, ${right + 1}) len=${len}`
            : genuinelyValid
              ? `Valid window [${left}, ${right + 1}) len=${len}`
              : `Stale historical-max window [${left}, ${right + 1}) (actualMax=${curActualEnd})`,
          formula: `actualMax=${curActualEnd}, histMax=${historicalMax}, bestLen=${bestLength}`,
          detail: genuinelyValid
            ? `Replacements needed (${len - curActualEnd}) <= budget K (${k}).`
            : `Note: historicalMax (${historicalMax}) > actualMax (${curActualEnd}), so this working window would need ${len - curActualEnd} > ${k} replacements and does not replace best.`,
          decision: improved ? "update-best" : "retain",
        },
        metricsDelta: {
          evaluatedWindows: 1,
          bestComparisons: 1,
          bestUpdates: improved ? 1 : 0,
        },
      },
    })
  }

  const bestSub = symbols.slice(bestStart, bestStart + bestLength).join("")
  const res = emptySwResult("character-replacement", effectiveVar)
  res.found = true
  res.bestRange = { start: bestStart, endExclusive: bestStart + bestLength }
  res.bestNumericValue = bestLength
  res.bestSubstring = bestSub
  res.formula = `"${bestSub}" (length ${bestLength}) at [${bestStart}, ${bestStart + bestLength})`
  res.summary = `Longest repeating character replacement (K=${k}): length ${bestLength} ("${bestSub}") at [${bestStart}, ${bestStart + bestLength}).`

  yield* emitSlidingWindowResult({
    context,
    locationKey: "window.evaluate",
    result: res,
    detail: {
      title: "Character replacement complete",
      formula: res.formula,
      detail: res.summary,
      decision: "completed",
    },
  })
}
