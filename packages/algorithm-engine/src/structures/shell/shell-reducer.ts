import type { UniversalVisualizationState } from "../../core/contracts"
import type { ExecutionEvent } from "../../core/events"
import { isIndicesSorted } from "../../algorithms/sorting/shell-sort/gap-groups"
import {
  generateGapSequence,
  normalizeGapStrategy,
} from "../../algorithms/sorting/shell-sort/gap-sequences"
import type {
  GapSequenceStrategy,
  ShellSortState,
} from "./shell-state"

export function createInitialShellState(
  values: readonly number[],
  strategy: GapSequenceStrategy = "shell",
  customGaps?: readonly number[],
): ShellSortState {
  const gapSequence = generateGapSequence(values.length, strategy, customGaps)
  return {
    strategy,
    gapSequence,
    completedGaps: [],
    currentGap: gapSequence[0] ?? null,
    currentGapIndex: gapSequence.length > 0 ? 0 : -1,
    totalGapPasses: gapSequence.length,
    outerI: null,
    scanJ: null,
    compareLeftIndex: null,
    compareRightIndex: null,
    activeGroup: null,
    groups: [],
    heldKey: null,
    holeIndex: null,
    insertionIndex: null,
    shiftFrom: null,
    shiftTo: null,
    completedGapPasses: 0,
    completedInsertions: 0,
    currentGapComparisons: 0,
    currentGapShifts: 0,
    currentGapWrites: 0,
    currentGapInsertions: 0,
    currentGapShiftDistance: 0,
    totalShiftDistance: 0,
    maxShiftDistance: 0,
    passHistory: [],
    phase: gapSequence.length > 0 ? "sequence-ready" : "idle",
    gapSortedVerified: values.length <= 1,
  }
}

export function cloneShellState(
  shellState: ShellSortState | null,
): ShellSortState | null {
  if (!shellState) return null
  return {
    ...shellState,
    gapSequence: [...shellState.gapSequence],
    completedGaps: [...shellState.completedGaps],
    groups: shellState.groups.map((g) => ({
      ...g,
      indices: [...g.indices],
    })),
    heldKey: shellState.heldKey ? { ...shellState.heldKey } : null,
    passHistory: shellState.passHistory.map((row) => ({
      ...row,
      values: [...row.values],
      itemIds: [...row.itemIds],
    })),
  }
}

function ensureShellState(next: UniversalVisualizationState): ShellSortState {
  if (next.shellState) return next.shellState
  const strategy = normalizeGapStrategy(next.variant)
  const created = createInitialShellState(
    next.items.map((item) => item.value),
    strategy,
  )
  next.shellState = created
  return created
}

function refreshGroupSortedStatus(
  next: UniversalVisualizationState,
  shell: ShellSortState,
) {
  const values = next.slots.map(
    (slot, idx) => slot?.value ?? shell.heldKey?.value ?? next.items[idx]!.value,
  )
  shell.groups = shell.groups.map((group) => ({
    ...group,
    sorted: isIndicesSorted(values, group.indices),
  }))
}

export function reduceShellEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
): boolean {
  switch (event.type) {
    case "gap.sequence_generated": {
      const shell = ensureShellState(next)
      shell.strategy = event.payload.strategy
      shell.gapSequence = [...event.payload.gapSequence]
      shell.totalGapPasses = event.payload.gapSequence.length
      shell.currentGap = event.payload.gapSequence[0] ?? null
      shell.currentGapIndex = event.payload.gapSequence.length > 0 ? 0 : -1
      shell.completedGaps = []
      shell.passHistory = []
      shell.completedGapPasses = 0
      shell.completedInsertions = 0
      shell.totalShiftDistance = 0
      shell.maxShiftDistance = 0
      shell.phase =
        event.payload.gapSequence.length > 0 ? "sequence-ready" : "completed"
      next.totalPossiblePasses = event.payload.gapSequence.length
      return true
    }

    case "gap.pass_started": {
      const shell = ensureShellState(next)
      shell.currentGap = event.payload.gap
      shell.currentGapIndex = event.payload.gapIndex
      shell.totalGapPasses = event.payload.totalGapPasses
      shell.currentGapComparisons = 0
      shell.currentGapShifts = 0
      shell.currentGapWrites = 0
      shell.currentGapInsertions = 0
      shell.currentGapShiftDistance = 0
      shell.outerI = null
      shell.scanJ = null
      shell.activeGroup = null
      shell.compareLeftIndex = null
      shell.compareRightIndex = null
      shell.shiftFrom = null
      shell.shiftTo = null
      shell.gapSortedVerified = false
      shell.phase = "gap-pass"
      next.currentPass = event.payload.gapIndex + 1
      next.metrics.currentPass = event.payload.gapIndex + 1
      return true
    }

    case "gap.groups_initialized": {
      const shell = ensureShellState(next)
      shell.groups = event.payload.groups.map((g) => ({
        ...g,
        indices: [...g.indices],
      }))
      return true
    }

    case "insertion.started": {
      const shell = ensureShellState(next)
      shell.outerI = event.payload.i
      shell.scanJ = event.payload.i
      shell.activeGroup = event.payload.remainderGroup
      shell.compareLeftIndex = null
      shell.compareRightIndex = null
      shell.shiftFrom = null
      shell.shiftTo = null
      shell.insertionIndex = null
      shell.phase = "extracting-key"
      const groupIndices =
        shell.groups[event.payload.remainderGroup]?.indices ?? [event.payload.i]
      next.activeIndices = [...groupIndices]
      return true
    }

    case "hole.moved": {
      const shell = ensureShellState(next)
      shell.holeIndex = event.payload.toIndex
      shell.scanJ = event.payload.nextJ
      shell.phase = "shifting-gap"
      next.holeIndex = event.payload.toIndex
      next.activeIndices = [event.payload.toIndex]
      return true
    }

    case "insertion.completed": {
      const shell = ensureShellState(next)
      shell.completedInsertions = event.payload.completedInsertions
      shell.currentGapInsertions += 1
      shell.heldKey = null
      shell.holeIndex = null
      shell.insertionIndex = null
      shell.compareLeftIndex = null
      shell.compareRightIndex = null
      shell.shiftFrom = null
      shell.shiftTo = null
      shell.phase = "gap-pass"
      refreshGroupSortedStatus(next, shell)
      return true
    }

    case "gap.pass_completed": {
      const shell = ensureShellState(next)
      shell.completedGapPasses = event.payload.gapIndex + 1
      if (!shell.completedGaps.includes(event.payload.gap)) {
        shell.completedGaps.push(event.payload.gap)
      }
      shell.gapSortedVerified = event.payload.gapSortedVerified
      shell.outerI = null
      shell.scanJ = null
      shell.activeGroup = null
      shell.compareLeftIndex = null
      shell.compareRightIndex = null
      shell.shiftFrom = null
      shell.shiftTo = null
      shell.phase = "gap-pass-completed"
      shell.groups = shell.groups.map((g) => ({
        ...g,
        sorted: event.payload.gapSortedVerified ? true : g.sorted,
      }))
      shell.passHistory.push({
        gap: event.payload.gap,
        passIndex: event.payload.gapIndex,
        totalGapPasses: event.payload.totalGapPasses,
        comparisons: event.payload.comparisons,
        shifts: event.payload.shifts,
        writes: event.payload.writes,
        insertions: event.payload.insertions,
        totalShiftDistance: event.payload.totalShiftDistance,
        maxShiftDistance: event.payload.maxShiftDistance,
        values: [...event.payload.values],
        itemIds: [...event.payload.itemIds],
        gapSortedVerified: event.payload.gapSortedVerified,
        stepIndex: event.stepIndex,
      })
      next.completedPasses = shell.completedGapPasses
      next.metrics.completedPasses = shell.completedGapPasses
      next.metrics.completedGapPasses = shell.completedGapPasses
      next.metrics.passes = shell.completedGapPasses
      next.passMatrixRows.push({
        passNumber: event.payload.gapIndex + 1,
        stepIndex: event.stepIndex,
        values: [...event.payload.values],
        swapped: event.payload.shifts > 0,
        sortedFromIndex: event.payload.gap === 1 ? 0 : event.payload.values.length,
        sortedPrefixLength: event.payload.gap === 1 ? event.payload.values.length : 0,
        shiftsInPass: event.payload.shifts,
        comparisonsInPass: event.payload.comparisons,
        label: `h = ${event.payload.gap}`,
      })
      return true
    }

    case "gap.reduced": {
      const shell = ensureShellState(next)
      shell.currentGap = event.payload.nextGap
      if (event.payload.nextGap === null) {
        shell.phase = "completed"
      } else {
        shell.currentGapIndex = Math.min(
          shell.gapSequence.length - 1,
          shell.currentGapIndex + 1,
        )
        shell.phase = "gap-pass"
      }
      return true
    }

    default:
      return false
  }
}

export function syncShellSharedEvent(
  next: UniversalVisualizationState,
  event: ExecutionEvent,
) {
  const shell = next.shellState
  if (!shell) return

  switch (event.type) {
    case "pointer.move":
      if (event.payload.name === "j") {
        shell.scanJ = event.payload.index
      } else if (event.payload.name === "i") {
        shell.outerI = event.payload.index
      }
      break

    case "key.extracted":
      shell.heldKey = next.heldKey ? { ...next.heldKey } : null
      shell.holeIndex = event.payload.index
      shell.scanJ = event.payload.index
      shell.insertionIndex = null
      shell.shiftFrom = null
      shell.shiftTo = null
      shell.phase = "extracting-key"
      break

    case "element.compare":
      shell.compareLeftIndex = event.payload.leftIndex
      shell.compareRightIndex = event.payload.rightIndex
      shell.currentGapComparisons += 1
      shell.phase = "comparing-gap"
      break

    case "element.shift": {
      const dist = Math.abs(event.payload.toIndex - event.payload.fromIndex)
      shell.shiftFrom = event.payload.fromIndex
      shell.shiftTo = event.payload.toIndex
      shell.compareLeftIndex = null
      shell.compareRightIndex = null
      shell.currentGapShifts += 1
      shell.currentGapWrites += 1
      shell.currentGapShiftDistance += dist
      shell.totalShiftDistance += dist
      shell.maxShiftDistance = Math.max(shell.maxShiftDistance, dist)
      next.metrics.totalShiftDistance = shell.totalShiftDistance
      next.metrics.maxShiftDistance = shell.maxShiftDistance
      shell.phase = "shifting-gap"
      break
    }

    case "key.inserted":
      shell.heldKey = null
      shell.holeIndex = null
      shell.insertionIndex = event.payload.index
      shell.currentGapWrites += 1
      shell.shiftFrom = null
      shell.shiftTo = null
      shell.compareLeftIndex = null
      shell.compareRightIndex = null
      shell.phase = "inserting-key"
      break

    case "execution.completed":
      shell.phase = "completed"
      shell.heldKey = null
      shell.holeIndex = null
      shell.insertionIndex = null
      shell.outerI = null
      shell.scanJ = null
      shell.activeGroup = null
      shell.compareLeftIndex = null
      shell.compareRightIndex = null
      shell.shiftFrom = null
      shell.shiftTo = null
      shell.gapSortedVerified = true
      next.completedIndices = next.items.map((_, idx) => idx)
      next.sortedPrefixLength = next.items.length
      next.sortedFromIndex = 0
      next.metrics.settledElements = next.items.length
      break
  }
}
