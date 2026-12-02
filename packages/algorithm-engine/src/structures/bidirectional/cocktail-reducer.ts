import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import type {
  CocktailSortState,
  ElementMovementRecord,
} from "./cocktail-state"

export function createInitialCocktailState(
  values: readonly number[],
): CocktailSortState {
  const n = values.length
  const initialSlots = values.map((value, idx) => ({
    id: `el-${idx}`,
    value,
    initialIndex: idx,
  }))
  const movementByItemId: Record<string, ElementMovementRecord> = {}
  for (const item of initialSlots) {
    movementByItemId[item.id] = {
      itemId: item.id,
      initialIndex: item.initialIndex,
      value: item.value,
      forwardMoves: 0,
      backwardMoves: 0,
      totalDistanceMoved: 0,
    }
  }
  return {
    left: 0,
    right: Math.max(0, n - 1),
    activeI: null,
    direction: null,
    sweepIndex: 0,
    cycleIndex: 0,
    swappedInSweep: false,
    comparingIndices: null,
    swappingIndices: null,
    completedForwardSweeps: 0,
    completedBackwardSweeps: 0,
    completedSweeps: 0,
    completedCycles: 0,
    directionReversals: 0,
    boundaryMovements: 0,
    currentSweepComparisons: 0,
    currentSweepSwaps: 0,
    currentSweepWrites: 0,
    settledPrefixCount: 0,
    settledSuffixCount: 0,
    terminationReason: null,
    sweepHistory: [],
    movementByItemId,
    pendingStartValues: [...values],
    pendingStartItemIds: initialSlots.map((item) => item.id),
    phase: "idle",
    lastSettledBoundaryIndex: null,
    initialSlots,
  }
}

export function cloneCocktailState(
  state: CocktailSortState | null,
): CocktailSortState | null {
  if (!state) return null
  const clonedMovements: Record<string, ElementMovementRecord> = {}
  for (const [key, rec] of Object.entries(state.movementByItemId)) {
    clonedMovements[key] = { ...rec }
  }
  return {
    ...state,
    comparingIndices: state.comparingIndices ? [...state.comparingIndices] : null,
    swappingIndices: state.swappingIndices ? [...state.swappingIndices] : null,
    sweepHistory: state.sweepHistory.map((row) => ({
      ...row,
      beforeValues: [...row.beforeValues],
      afterValues: [...row.afterValues],
      beforeItemIds: [...row.beforeItemIds],
      afterItemIds: [...row.afterItemIds],
    })),
    movementByItemId: clonedMovements,
    pendingStartValues: [...state.pendingStartValues],
    pendingStartItemIds: [...state.pendingStartItemIds],
    initialSlots: state.initialSlots.map((item) => ({ ...item })),
  }
}

function ensureCocktailState(next: UniversalVisualizationState): CocktailSortState {
  if (next.cocktailState) return next.cocktailState
  const created = createInitialCocktailState(next.items.map((item) => item.value))
  next.cocktailState = created
  return created
}

export function reduceCocktailEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  switch (event.type) {
    case "range.initialized": {
      const cocktail = ensureCocktailState(next)
      cocktail.left = event.payload.left
      cocktail.right = event.payload.right
      cocktail.settledPrefixCount = 0
      cocktail.settledSuffixCount = 0
      cocktail.phase = event.payload.elementCount <= 1 ? "completed" : "forward-sweep"
      next.totalPossiblePasses = Math.max(0, event.payload.elementCount - 1)
      return true
    }

    case "cycle.started": {
      const cocktail = ensureCocktailState(next)
      cocktail.cycleIndex = event.payload.cycleIndex
      cocktail.left = event.payload.left
      cocktail.right = event.payload.right
      return true
    }

    case "sweep.started": {
      const cocktail = ensureCocktailState(next)
      cocktail.sweepIndex = event.payload.sweepIndex
      cocktail.cycleIndex = event.payload.cycleIndex
      cocktail.direction = event.payload.direction
      cocktail.left = event.payload.left
      cocktail.right = event.payload.right
      cocktail.swappedInSweep = false
      cocktail.currentSweepComparisons = 0
      cocktail.currentSweepSwaps = 0
      cocktail.currentSweepWrites = 0
      cocktail.activeI = null
      cocktail.comparingIndices = null
      cocktail.swappingIndices = null
      cocktail.lastSettledBoundaryIndex = null
      cocktail.pendingStartValues = [...event.payload.values]
      cocktail.pendingStartItemIds = [...event.payload.itemIds]
      cocktail.phase =
        event.payload.direction === "forward" ? "forward-sweep" : "backward-sweep"
      next.currentPass = event.payload.sweepIndex
      next.metrics.currentPass = event.payload.sweepIndex
      next.swappedInPass = false
      return true
    }

    case "sweep.completed": {
      const cocktail = ensureCocktailState(next)
      cocktail.activeI = null
      cocktail.comparingIndices = null
      cocktail.swappingIndices = null
      if (event.payload.direction === "forward") {
        cocktail.completedForwardSweeps += 1
        next.metrics.forwardSweeps = cocktail.completedForwardSweeps
      } else {
        cocktail.completedBackwardSweeps += 1
        next.metrics.backwardSweeps = cocktail.completedBackwardSweeps
      }
      cocktail.completedSweeps =
        cocktail.completedForwardSweeps + cocktail.completedBackwardSweeps
      next.metrics.completedSweeps = cocktail.completedSweeps
      next.completedPasses = cocktail.completedSweeps
      next.metrics.completedPasses = cocktail.completedSweeps
      next.metrics.passes = cocktail.completedSweeps

      if (event.payload.terminationReason) {
        cocktail.terminationReason = event.payload.terminationReason
      }

      cocktail.sweepHistory.push({
        sweepIndex: event.payload.sweepIndex,
        cycleIndex: event.payload.cycleIndex,
        direction: event.payload.direction,
        leftAtStart: event.payload.leftAtStart,
        rightAtStart: event.payload.rightAtStart,
        leftAfter: event.payload.leftAfter,
        rightAfter: event.payload.rightAfter,
        beforeValues: [...cocktail.pendingStartValues],
        afterValues: [...event.payload.values],
        beforeItemIds: [...cocktail.pendingStartItemIds],
        afterItemIds: [...event.payload.itemIds],
        comparisons: event.payload.comparisons,
        swaps: event.payload.swaps,
        writes: event.payload.writes,
        terminatedEarly: event.payload.terminatedEarly,
        stepIndex: event.stepIndex,
      })

      next.passMatrixRows.push({
        passNumber: event.payload.sweepIndex,
        stepIndex: event.stepIndex,
        values: [...event.payload.values],
        swapped: event.payload.swaps > 0,
        sortedFromIndex: Math.min(next.items.length, event.payload.rightAfter + 1),
        sortedPrefixLength: event.payload.leftAfter,
        comparisonsInPass: event.payload.comparisons,
        label:
          event.payload.direction === "forward"
            ? `Fwd #${event.payload.sweepIndex}`
            : `Bwd #${event.payload.sweepIndex}`,
      })
      return true
    }

    case "boundary.moved": {
      const cocktail = ensureCocktailState(next)
      if (event.payload.boundary === "right") {
        cocktail.right = event.payload.nextValue
      } else {
        cocktail.left = event.payload.nextValue
      }
      cocktail.boundaryMovements += 1
      next.metrics.boundaryMovements = cocktail.boundaryMovements
      cocktail.lastSettledBoundaryIndex = event.payload.settledIndex
      const n = next.items.length
      cocktail.settledPrefixCount = cocktail.left
      cocktail.settledSuffixCount = Math.max(0, n - 1 - cocktail.right)
      cocktail.phase = "boundary-update"
      next.sortedPrefixLength = Math.max(next.sortedPrefixLength, cocktail.left)
      next.sortedFromIndex = Math.min(next.sortedFromIndex, cocktail.right + 1)
      return true
    }

    case "direction.changed": {
      const cocktail = ensureCocktailState(next)
      cocktail.direction = event.payload.toDirection
      cocktail.directionReversals += 1
      next.metrics.directionReversals = cocktail.directionReversals
      cocktail.phase = "reversing"
      return true
    }

    case "cycle.completed": {
      const cocktail = ensureCocktailState(next)
      cocktail.completedCycles = event.payload.cycleIndex
      next.metrics.completedCycles = cocktail.completedCycles
      if (event.payload.converged && !cocktail.terminationReason) {
        cocktail.terminationReason = "boundaries-converged"
      }
      return true
    }

    default:
      return false
  }
}

export function syncCocktailSharedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
) {
  const cocktail = next.cocktailState
  if (!cocktail) return

  switch (event.type) {
    case "pointer.move":
      if (event.payload.name === "i") {
        cocktail.activeI = event.payload.index
      }
      break

    case "element.compare":
      cocktail.comparingIndices = [event.payload.leftIndex, event.payload.rightIndex]
      cocktail.swappingIndices = null
      cocktail.currentSweepComparisons += 1
      cocktail.phase = "comparing"
      break

    case "element.swap": {
      const { leftIndex, rightIndex } = event.payload
      cocktail.swappingIndices = [leftIndex, rightIndex]
      cocktail.comparingIndices = null
      cocktail.swappedInSweep = true
      cocktail.currentSweepSwaps += 1
      cocktail.currentSweepWrites += 2
      cocktail.phase = "swapping"
      next.swappedInPass = true

      // After state-reducer swapped items: item now at rightIndex moved forward (+1),
      // item now at leftIndex moved backward (-1).
      const movedRightItem = next.items[rightIndex]
      const movedLeftItem = next.items[leftIndex]
      if (movedRightItem && cocktail.movementByItemId[movedRightItem.id]) {
        cocktail.movementByItemId[movedRightItem.id]!.forwardMoves += 1
        cocktail.movementByItemId[movedRightItem.id]!.totalDistanceMoved += 1
      }
      if (movedLeftItem && cocktail.movementByItemId[movedLeftItem.id]) {
        cocktail.movementByItemId[movedLeftItem.id]!.backwardMoves += 1
        cocktail.movementByItemId[movedLeftItem.id]!.totalDistanceMoved += 1
      }
      break
    }

    case "execution.early_exit":
      cocktail.terminationReason =
        cocktail.direction === "backward" ? "no-swaps-backward" : "no-swaps-forward"
      cocktail.phase = "early-exit"
      cocktail.comparingIndices = null
      cocktail.swappingIndices = null
      break

    case "execution.completed": {
      const n = next.items.length
      if (!cocktail.terminationReason) {
        cocktail.terminationReason = n <= 1 ? "trivial-input" : "boundaries-converged"
      }
      cocktail.phase = "completed"
      cocktail.activeI = null
      cocktail.comparingIndices = null
      cocktail.swappingIndices = null
      cocktail.lastSettledBoundaryIndex = null
      cocktail.settledPrefixCount = n
      cocktail.settledSuffixCount = n
      next.completedIndices = next.items.map((_, idx) => idx)
      next.sortedPrefixLength = n
      next.sortedFromIndex = 0
      next.metrics.settledElements = n
      break
    }
  }
}
