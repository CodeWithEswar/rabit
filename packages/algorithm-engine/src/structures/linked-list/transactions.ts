import { cloneLinkedListState, createLinkedListState } from "./factory"
import { validateLinkedListState } from "./invariants"
import type {
  LinkedListKind,
  LinkedListState,
  LinkedListValidationResult,
  NodeId,
} from "./types"

export interface LinkedListTransactionContext {
  initialList: LinkedListState
  initialOrderedNodeIds: NodeId[]
  initialValidation: LinkedListValidationResult
  workingList: LinkedListState
}

/**
 * Begins an isolated transactional execution snapshot over a cloned working list.
 * Validation failures reject upfront without allocating or mutating committed input.
 */
export function beginLinkedListTransaction(options: {
  values: readonly number[]
  kind: LinkedListKind
  seed?: number
  idPrefix?: string
}): LinkedListTransactionContext {
  const { state, orderedNodeIds } = createLinkedListState({
    values: options.values,
    kind: options.kind,
    seed: options.seed,
    idPrefix: options.idPrefix,
  })
  const initialValidation = validateLinkedListState(state)
  return {
    initialList: cloneLinkedListState(state),
    initialOrderedNodeIds: [...orderedNodeIds],
    initialValidation,
    workingList: cloneLinkedListState(state),
  }
}

export function finalizeLinkedListTransaction(
  tx: LinkedListTransactionContext,
): LinkedListValidationResult {
  return validateLinkedListState(tx.workingList)
}

export interface AppliedTransactionRecord {
  committedVersion: number
  nextValues: number[]
  applied: boolean
  reason?: string
}

/**
 * Guard used by workspaces and tests to ensure "Apply Result" commits strictly
 * once against the matching input version and rejects stale or repeated clicks.
 */
export function applyLinkedListMutationOnce(options: {
  currentInputVersion: number
  traceInputVersion: number
  alreadyAppliedVersion: number | null
  resultStatus:
    | "inserted"
    | "deleted"
    | "reversed"
    | "removed"
    | "merged"
    | "empty"
    | "not-found"
    | "noop"
    | "rejected"
  finalValues: readonly number[]
}): AppliedTransactionRecord {
  if (options.currentInputVersion !== options.traceInputVersion) {
    return {
      committedVersion: options.currentInputVersion,
      nextValues: [...options.finalValues],
      applied: false,
      reason: "Stale trace: committed list input changed after trace generation.",
    }
  }
  if (options.alreadyAppliedVersion === options.traceInputVersion) {
    return {
      committedVersion: options.currentInputVersion,
      nextValues: [...options.finalValues],
      applied: false,
      reason: "Result already applied for this trace version.",
    }
  }
  if (options.resultStatus === "rejected") {
    return {
      committedVersion: options.currentInputVersion,
      nextValues: [...options.finalValues],
      applied: false,
      reason: "Rejected mutation did not modify the committed list.",
    }
  }
  return {
    committedVersion: options.currentInputVersion + 1,
    nextValues: [...options.finalValues],
    applied: true,
  }
}
