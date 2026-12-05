import type { LinkedListMutationInvariantSpec } from "../linked-list-insertion/invariants"

export const LINKED_LIST_DELETION_INVARIANTS: readonly LinkedListMutationInvariantSpec[] =
  [
    {
      id: "ll-del-successor-save",
      title: "Save successor before detaching",
      summary: "Never release or clear links on target until next reference is saved.",
      clause: "succ = target.next precedes pred.next = succ and release(target).",
    },
    {
      id: "ll-del-survivor-identity",
      title: "Surviving identities & order intact",
      summary: "Deleted NodeIds are never reused and surviving nodes retain identities.",
      clause: "finalSize = originalSize - removedCount; no active link targets any released NodeId.",
    },
    {
      id: "ll-del-delete-all-prefix",
      title: "Single-pass delete-all invariant",
      summary: "Loop processes exact originalSize nodes regardless of consecutive head deletions.",
      clause: "After step t (1 <= t <= n0), processed prefix contains zero target values while surviving order matches original subsequence.",
    },
    {
      id: "ll-del-boundary",
      title: "Empty, singleton & circular wrap invariants",
      summary: "Removing the sole node clears both head and tail to null cleanly.",
      clause: "If finalSize === 0, head = tail = null; else circular boundary preserves tail.next = head.",
    },
  ]
