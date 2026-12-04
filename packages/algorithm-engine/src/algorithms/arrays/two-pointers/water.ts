import type { ExecutionContextInterface } from "../../../core/contracts"
import type { ExecutionEvent } from "../../../core/events"
import {
  emitTwoPointersInit,
  emitTwoPointersResult,
  emptyResultBase,
} from "./helpers"
import { buildTwoPointersInvariant } from "./invariants"
import type { TwoPointersInput } from "./schema"

export function* executeContainerWater(
  parsed: TwoPointersInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const heights = parsed.values
  const n = heights.length

  yield* emitTwoPointersInit({
    context,
    parsed,
    pointers: {
      left: n > 0 ? 0 : null,
      right: n > 0 ? n - 1 : null,
    },
    detail: {
      title: "Initialize Container With Most Water",
      formula: n >= 2 ? `left = 0, right = ${n - 1}, bestArea = 0` : `n = ${n}`,
      detail: "Maximize (right - left) * min(h[left], h[right]) by moving the shorter wall inward.",
      decision: "init",
    },
  })

  if (n < 2) {
    const result = emptyResultBase("container-water")
    result.foundMatch = true
    result.waterResult = {
      bestArea: 0,
      bestContainer: null,
      totalWater: 0,
      waterPerPosition: heights.map(() => 0),
    }
    result.summary = `Fewer than 2 vertical lines (n=${n}); maximum area is 0.`
    result.formula = "bestArea = 0"
    yield* emitTwoPointersResult({
      context,
      mode: "container-water",
      result,
      detail: {
        title: "Empty container",
        formula: "bestArea = 0",
        detail: result.summary,
        decision: "terminate",
      },
    })
    return
  }

  let left = 0
  let right = n - 1
  let bestArea = 0
  let bestContainer: [number, number] | null = [left, right]
  let step = 0

  while (left < right) {
    step += 1
    const hl = heights[left]!
    const hr = heights[right]!
    const width = right - left
    const minHeight = Math.min(hl, hr)
    const area = width * minHeight
    const isBest = area > bestArea || bestContainer === null

    if (isBest) {
      bestArea = area
      bestContainer = [left, right]
    }

    const moveLeft = hl <= hr
    yield context.record({
      type: "tp.pair.compared",
      locationKey: "tp.container.area",
      metricDeltas: {
        reads: 2,
        subtractions: 1,
        multiplications: 1,
        comparisons: 2,
        bestUpdates: isBest ? 1 : 0,
      },
      payload: {
        activePair: [left, right],
        currentArea: area,
        bestArea,
        bestContainer,
        candidateEntry: {
          step,
          anchorIndex: null,
          left,
          right,
          leftValue: hl,
          rightValue: hr,
          combinedValue: area,
          outcome: "water-check",
          eliminatedSide: moveLeft ? "left" : "right",
        },
        eliminatedIndices: [moveLeft ? left : right],
        invariant: buildTwoPointersInvariant({
          mode: "container-water",
          pointers: { left, right },
        }),
        detail: {
          title: isBest
            ? `New best area = ${area} at [${left}, ${right}]`
            : `Area(${left}, ${right}) = ${area} <= best (${bestArea})`,
          formula: `(${right} - ${left}) × min(${hl}, ${hr}) = ${width} × ${minHeight} = ${area}`,
          detail: moveLeft
            ? `h[${left}] (${hl}) <= h[${right}] (${hr}); any narrower container using bar ${left} is bounded by ${hl}, so advance left.`
            : `h[${right}] (${hr}) < h[${left}] (${hl}); advance right past shorter bar ${right}.`,
          decision: moveLeft ? "left++" : "right--",
        },
        metricsDelta: {
          reads: 2,
          subtractions: 1,
          multiplications: 1,
          comparisons: 2,
          bestUpdates: isBest ? 1 : 0,
          eliminatedElements: 1,
        },
      },
    })

    if (isBest) {
      yield context.record({
        type: "tp.match.recorded",
        locationKey: "tp.container.best",
        metricDeltas: { matchesFound: 1 },
        payload: {
          pair: [left, right],
          matchedIndices: [left, right],
          detail: {
            title: `Updated best container [${left}, ${right}] -> ${bestArea}`,
            formula: `bestArea = ${bestArea}`,
            detail: `Wall heights ${hl} and ${hr} over span ${width}.`,
            decision: "best-update",
          },
        },
      })
    }

    if (moveLeft) {
      left += 1
    } else {
      right -= 1
    }

    yield context.record({
      type: "tp.pointers.moved",
      locationKey: "tp.container.step",
      metricDeltas: { pointerMovements: 1, eliminatedElements: 1 },
      payload: {
        phase: "TRAVERSAL",
        pointers: { left, right },
        activePair: left < right ? [left, right] : null,
        invariant: buildTwoPointersInvariant({
          mode: "container-water",
          pointers: { left, right },
        }),
        detail: {
          title: `Move ${moveLeft ? `left -> ${left}` : `right -> ${right}`}`,
          formula: `left=${left}, right=${right}, bestArea=${bestArea}`,
          detail: "Continuing greedy shorter-wall elimination.",
          decision: moveLeft ? "left++" : "right--",
        },
        metricsDelta: { pointerMovements: 1 },
      },
    })
  }

  const result = emptyResultBase("container-water")
  result.foundMatch = true
  result.waterResult = {
    bestArea,
    bestContainer,
    totalWater: bestArea,
    waterPerPosition: heights.map(() => 0),
  }
  result.summary = bestContainer
    ? `Maximum water area = ${bestArea} between indices [${bestContainer[0]}, ${bestContainer[1]}].`
    : `Maximum water area = ${bestArea}.`
  result.formula = bestContainer
    ? `bestArea = ${bestArea} at [${bestContainer[0]}, ${bestContainer[1]}]`
    : `bestArea = ${bestArea}`

  yield* emitTwoPointersResult({
    context,
    mode: "container-water",
    result,
    detail: {
      title: "Container search complete",
      formula: result.formula,
      detail: result.summary,
      decision: "completed",
    },
  })
}

export function* executeTrappingRainWater(
  parsed: TwoPointersInput,
  context: ExecutionContextInterface<ExecutionEvent>,
): Generator<ExecutionEvent, void, void> {
  const heights = parsed.values
  const n = heights.length

  yield* emitTwoPointersInit({
    context,
    parsed,
    pointers: {
      left: n > 0 ? 0 : null,
      right: n > 0 ? n - 1 : null,
    },
    detail: {
      title: "Initialize O(1)-Space Trapping Rain Water",
      formula: n >= 3 ? `left = 0, right = ${n - 1}, total = 0` : `n = ${n}`,
      detail: "Track leftMax and rightMax while always settling the lower outer wall.",
      decision: "init",
    },
  })

  if (n < 3) {
    const result = emptyResultBase("trapping-rain-water")
    result.foundMatch = true
    result.waterResult = {
      bestArea: 0,
      bestContainer: null,
      totalWater: 0,
      waterPerPosition: heights.map(() => 0),
    }
    result.summary = `Fewer than 3 bars (n=${n}); cannot trap rainwater (total = 0).`
    result.formula = "totalWater = 0"
    yield* emitTwoPointersResult({
      context,
      mode: "trapping-rain-water",
      result,
      detail: {
        title: "No water trapped",
        formula: "totalWater = 0",
        detail: result.summary,
        decision: "terminate",
      },
    })
    return
  }

  let left = 0
  let right = n - 1
  let leftMax = 0
  let rightMax = 0
  let totalWater = 0
  const waterPerPos: number[] = Array.from({ length: n }, () => 0)

  while (left <= right) {
    const hl = heights[left]!
    const hr = heights[right]!
    const settleLeft = hl <= hr

    if (settleLeft) {
      const prevMax = leftMax
      leftMax = Math.max(leftMax, hl)
      const trapped = Math.max(0, leftMax - hl)
      waterPerPos[left] = trapped
      totalWater += trapped

      yield context.record({
        type: "tp.pair.compared",
        locationKey: "tp.rain.compare-left",
        metricDeltas: {
          reads: 2,
          comparisons: 2,
          subtractions: trapped > 0 ? 1 : 0,
          additions: trapped > 0 ? 1 : 0,
          bestUpdates: leftMax > prevMax ? 1 : 0,
        },
        payload: {
          activePair: [left, right],
          leftMax,
          rightMax,
          leftMaxIndex: left,
          leftMaxValue: leftMax,
          invariant: buildTwoPointersInvariant({
            mode: "trapping-rain-water",
            pointers: { left, right },
          }),
          detail: {
            title: `Settle left index [${left}] (h=${hl})`,
            formula:
              trapped > 0
                ? `water[${left}] = leftMax (${leftMax}) - h[${left}] (${hl}) = ${trapped}`
                : `leftMax = max(${prevMax}, ${hl}) = ${leftMax}, water[${left}] = 0`,
            detail: `Since h[${left}] (${hl}) <= h[${right}] (${hr}), water at [${left}] is bounded solely by leftMax (${leftMax}).`,
            decision: "settle-left",
          },
          metricsDelta: {
            reads: 2,
            comparisons: 2,
            subtractions: trapped > 0 ? 1 : 0,
            additions: trapped > 0 ? 1 : 0,
          },
        },
      })

      yield context.record({
        type: "tp.match.recorded",
        locationKey: "tp.rain.fill-left",
        metricDeltas: trapped > 0 ? { matchesFound: 1 } : undefined,
        payload: {
          waterIndex: left,
          waterAmount: trapped,
          totalWater,
          matchedIndices: trapped > 0 ? [left] : [],
          detail: {
            title: `Accumulate water[${left}] = ${trapped}`,
            formula: `totalWater = ${totalWater}`,
            detail: `Bar [${left}] traps ${trapped} unit${trapped === 1 ? "" : "s"} of water.`,
            decision: "water-settled",
          },
        },
      })

      left += 1
      yield context.record({
        type: "tp.pointers.moved",
        locationKey: "tp.rain.step-left",
        metricDeltas: { pointerMovements: 1 },
        payload: {
          phase: "TRAVERSAL",
          pointers: {
            left: left <= right ? left : null,
            right: left <= right ? right : null,
          },
          finalizedIndices: [left - 1],
          detail: {
            title: `Advance left -> ${left}`,
            formula: `left=${left}, right=${right}, totalWater=${totalWater}`,
            detail: "Left wall settled cleanly in O(1) space.",
            decision: "left++",
          },
          metricsDelta: { pointerMovements: 1 },
        },
      })
    } else {
      const prevMax = rightMax
      rightMax = Math.max(rightMax, hr)
      const trapped = Math.max(0, rightMax - hr)
      waterPerPos[right] = trapped
      totalWater += trapped

      yield context.record({
        type: "tp.pair.compared",
        locationKey: "tp.rain.compare-right",
        metricDeltas: {
          reads: 2,
          comparisons: 2,
          subtractions: trapped > 0 ? 1 : 0,
          additions: trapped > 0 ? 1 : 0,
          bestUpdates: rightMax > prevMax ? 1 : 0,
        },
        payload: {
          activePair: [left, right],
          leftMax,
          rightMax,
          rightMaxIndex: right,
          rightMaxValue: rightMax,
          invariant: buildTwoPointersInvariant({
            mode: "trapping-rain-water",
            pointers: { left, right },
          }),
          detail: {
            title: `Settle right index [${right}] (h=${hr})`,
            formula:
              trapped > 0
                ? `water[${right}] = rightMax (${rightMax}) - h[${right}] (${hr}) = ${trapped}`
                : `rightMax = max(${prevMax}, ${hr}) = ${rightMax}, water[${right}] = 0`,
            detail: `Since h[${right}] (${hr}) < h[${left}] (${hl}), water at [${right}] is bounded solely by rightMax (${rightMax}).`,
            decision: "settle-right",
          },
          metricsDelta: {
            reads: 2,
            comparisons: 2,
            subtractions: trapped > 0 ? 1 : 0,
            additions: trapped > 0 ? 1 : 0,
          },
        },
      })

      yield context.record({
        type: "tp.match.recorded",
        locationKey: "tp.rain.fill-right",
        metricDeltas: trapped > 0 ? { matchesFound: 1 } : undefined,
        payload: {
          waterIndex: right,
          waterAmount: trapped,
          totalWater,
          matchedIndices: trapped > 0 ? [right] : [],
          detail: {
            title: `Accumulate water[${right}] = ${trapped}`,
            formula: `totalWater = ${totalWater}`,
            detail: `Bar [${right}] traps ${trapped} unit${trapped === 1 ? "" : "s"} of water.`,
            decision: "water-settled",
          },
        },
      })

      right -= 1
      yield context.record({
        type: "tp.pointers.moved",
        locationKey: "tp.rain.step-right",
        metricDeltas: { pointerMovements: 1 },
        payload: {
          phase: "TRAVERSAL",
          pointers: {
            left: left <= right ? left : null,
            right: left <= right ? right : null,
          },
          finalizedIndices: [right + 1],
          detail: {
            title: `Move right -> ${right}`,
            formula: `left=${left}, right=${right}, totalWater=${totalWater}`,
            detail: "Right wall settled cleanly in O(1) space.",
            decision: "right--",
          },
          metricsDelta: { pointerMovements: 1 },
        },
      })
    }
  }

  const result = emptyResultBase("trapping-rain-water")
  result.foundMatch = true
  result.waterResult = {
    bestArea: totalWater,
    bestContainer: null,
    totalWater,
    waterPerPosition: waterPerPos,
  }
  result.outputValues = waterPerPos
  result.summary = `Total trapped rainwater = ${totalWater} unit${totalWater === 1 ? "" : "s"}.`
  result.formula = `totalWater = ${totalWater} ([${waterPerPos.join(", ")}])`

  yield* emitTwoPointersResult({
    context,
    mode: "trapping-rain-water",
    result,
    detail: {
      title: "Trapping rain water complete",
      formula: result.formula,
      detail: result.summary,
      decision: "completed",
    },
  })
}
