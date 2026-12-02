import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type { CombSortState } from "./comb-state"

export function createInitialCombState(
  values: readonly number[],
  shrinkFactor = 1.3,
): CombSortState {
  const n = values.length
  return {
    shrinkFactor,
    initialGap: n,
    gap: n,
    previousGap: null,
    i: null,
    j: null,
    passIndex: 0,
    swappedInPass: true,
    completedPasses: 0,
    completedGapOnePasses: 0,
    gapReductions: 0,
    distinctExecutedGaps: [],
    executedGaps: [],
    adjacentSwaps: 0,
    nonAdjacentSwaps: 0,
    totalSwapDistance: 0,
    maxExecutedGap: 0,
    comparingIndices: null,
    swappingIndices: null,
    lastCalculation: null,
    pendingStartValues: [...values],
    currentPassComparisons: 0,
    currentPassSwaps: 0,
    currentPassWrites: 0,
    currentPassAdjacentSwaps: 0,
    currentPassNonAdjacentSwaps: 0,
    currentPassSwapDistance: 0,
    passHistory: [],
    convergenceStatus: null,
    terminationReason: null,
    phase: "initialization",
  }
}

export function cloneCombState(state: CombSortState | null): CombSortState | null {
  if (!state) return null
  return {
    ...state,
    distinctExecutedGaps: [...state.distinctExecutedGaps],
    executedGaps: [...state.executedGaps],
    comparingIndices: state.comparingIndices ? [...state.comparingIndices] : null,
    swappingIndices: state.swappingIndices ? [...state.swappingIndices] : null,
    lastCalculation: state.lastCalculation ? { ...state.lastCalculation } : null,
    pendingStartValues: [...state.pendingStartValues],
    passHistory: state.passHistory.map((row) => ({
      ...row,
      valuesBefore: [...row.valuesBefore],
      valuesAfter: [...row.valuesAfter],
      itemIdsAfter: [...row.itemIdsAfter],
    })),
  }
}

function ensureCombState(next: UniversalVisualizationState): CombSortState {
  if (next.combState) return next.combState
  const created = createInitialCombState(next.items.map((x) => x.value))
  next.combState = created
  return created
}

export function reduceCombEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  switch (event.type) {
    case "gap.initialized": {
      const comb = ensureCombState(next)
      comb.initialGap = event.payload.initialGap
      comb.gap = event.payload.initialGap
      comb.shrinkFactor = event.payload.shrinkFactor
      comb.previousGap = null
      comb.phase = event.payload.elementCount <= 1 ? "completed" : "initialization"
      if (event.payload.elementCount <= 1) {
        comb.terminationReason = "trivial-input"
      }
      return true
    }

    case "gap.reduction_started": {
      const comb = ensureCombState(next)
      comb.lastCalculation = {
        previousGap: event.payload.previousGap,
        shrinkFactor: event.payload.shrinkFactor,
        rawQuotient: event.payload.rawQuotient,
        flooredValue: event.payload.flooredValue,
        nextGap: event.payload.clampedGap,
      }
      comb.phase = "gap-reduction"
      return true
    }

    case "gap.changed": {
      const comb = ensureCombState(next)
      comb.previousGap = event.payload.previousGap
      comb.gap = event.payload.nextGap
      comb.gapReductions = event.payload.reductionNumber
      next.metrics.gapReductions = comb.gapReductions
      if (!comb.distinctExecutedGaps.includes(event.payload.nextGap)) {
        comb.distinctExecutedGaps.push(event.payload.nextGap)
        next.metrics.distinctExecutedGaps = comb.distinctExecutedGaps.length
      }
      comb.maxExecutedGap = Math.max(comb.maxExecutedGap, event.payload.nextGap)
      next.metrics.maxExecutedGap = comb.maxExecutedGap
      comb.phase = event.payload.nextGap === 1 ? "final-convergence" : "gap-reduction"
      return true
    }

    case "gap.retained": {
      const comb = ensureCombState(next)
      comb.previousGap = comb.gap
      comb.gap = event.payload.gap
      comb.phase = "final-convergence"
      return true
    }

    case "convergence.started": {
      const comb = ensureCombState(next)
      comb.phase = "final-convergence"
      comb.convergenceStatus = `Executing gap-1 convergence pass #${event.payload.passIndex}.`
      return true
    }

    case "convergence.checked": {
      const comb = ensureCombState(next)
      comb.convergenceStatus = event.payload.converged
        ? "All adjacent pairs ordered with zero swaps — convergence confirmed."
        : event.payload.remainingAction
      if (event.payload.converged) {
        comb.terminationReason = "gap-one-no-swaps"
      }
      return true
    }

    default:
      return false
  }
}

export function syncCombSharedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
) {
  const comb = next.combState
  if (!comb) return

  switch (event.type) {
    case "pass.started": {
      comb.passIndex = event.payload.passNumber
      comb.swappedInPass = false
      comb.i = null
      comb.j = null
      comb.comparingIndices = null
      comb.swappingIndices = null
      comb.currentPassComparisons = 0
      comb.currentPassSwaps = 0
      comb.currentPassWrites = 0
      comb.currentPassAdjacentSwaps = 0
      comb.currentPassNonAdjacentSwaps = 0
      comb.currentPassSwapDistance = 0
      comb.pendingStartValues = next.items.map((item) => item.value)
      comb.executedGaps.push(comb.gap)
      comb.phase = comb.gap === 1 ? "final-convergence" : "gap-traversal"
      break
    }

    case "pointer.move":
      if (event.payload.name === "i") {
        comb.i = event.payload.index
        comb.j = event.payload.index + comb.gap
      }
      break

    case "element.compare":
      comb.i = event.payload.leftIndex
      comb.j = event.payload.rightIndex
      comb.comparingIndices = [event.payload.leftIndex, event.payload.rightIndex]
      comb.swappingIndices = null
      comb.currentPassComparisons += 1
      break

    case "element.swap": {
      const { leftIndex, rightIndex } = event.payload
      const dist = Math.abs(rightIndex - leftIndex)
      comb.swappingIndices = [leftIndex, rightIndex]
      comb.comparingIndices = null
      comb.swappedInPass = true
      comb.currentPassSwaps += 1
      comb.currentPassWrites += 2
      comb.currentPassSwapDistance += dist
      comb.totalSwapDistance += dist
      next.metrics.totalSwapDistance = comb.totalSwapDistance
      if (dist === 1) {
        comb.currentPassAdjacentSwaps += 1
        comb.adjacentSwaps += 1
        next.metrics.adjacentSwaps = comb.adjacentSwaps
      } else {
        comb.currentPassNonAdjacentSwaps += 1
        comb.nonAdjacentSwaps += 1
        next.metrics.nonAdjacentSwaps = comb.nonAdjacentSwaps
      }
      break
    }

    case "pass.completed": {
      comb.completedPasses = event.payload.passNumber
      comb.i = null
      comb.j = null
      comb.comparingIndices = null
      comb.swappingIndices = null
      if (comb.gap === 1) {
        comb.completedGapOnePasses += 1
        next.metrics.gapOnePasses = comb.completedGapOnePasses
      }
      comb.passHistory.push({
        passIndex: event.payload.passNumber,
        gap: comb.gap,
        comparisons: comb.currentPassComparisons,
        swaps: comb.currentPassSwaps,
        writes: comb.currentPassWrites,
        adjacentSwaps: comb.currentPassAdjacentSwaps,
        nonAdjacentSwaps: comb.currentPassNonAdjacentSwaps,
        totalSwapDistance: comb.currentPassSwapDistance,
        swappedInPass: event.payload.swappedInPass,
        valuesBefore: [...comb.pendingStartValues],
        valuesAfter: next.items.map((item) => item.value),
        itemIdsAfter: next.items.map((item) => item.id),
        stepIndex: event.stepIndex,
      })
      // Update pass matrix row label to show exact Comb gap stride
      const lastRow = next.passMatrixRows[next.passMatrixRows.length - 1]
      if (lastRow) {
        lastRow.label = `Gap ${comb.gap} · Pass ${event.payload.passNumber}`
      }
      break
    }

    case "execution.completed": {
      if (!comb.terminationReason) {
        comb.terminationReason = next.items.length <= 1 ? "trivial-input" : "gap-one-no-swaps"
      }
      comb.phase = "completed"
      comb.i = null
      comb.j = null
      comb.comparingIndices = null
      comb.swappingIndices = null
      next.completedIndices = next.items.map((_, idx) => idx)
      next.sortedPrefixLength = next.items.length
      next.sortedFromIndex = 0
      next.metrics.settledElements = next.items.length
      break
    }
  }
}
