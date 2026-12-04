import type {
  TwoPointerInvariantStatus,
  TwoPointerMode,
  TwoPointerPositions,
} from "../../../structures/arrays/two-pointers-state"

export function buildTwoPointersInvariant(params: {
  mode: TwoPointerMode
  pointers: Partial<TwoPointerPositions>
  holds?: boolean
  detail?: string
}): TwoPointerInvariantStatus {
  const { mode, pointers, holds = true, detail } = params
  switch (mode) {
    case "pair-sum":
    case "opposite-direction":
    case "triplet-sum":
      return {
        label: `All pairs outside [${pointers.left ?? "-"}..${pointers.right ?? "-"}] are already eliminated`,
        holds,
        detail:
          detail ??
          "Because input is ascending, moving left++ only increases sums and right-- only decreases sums, so excluded candidates cannot match.",
      }
    case "same-direction":
      return {
        label: `0 <= slow (${pointers.slow ?? 0}) <= fast (${pointers.fast ?? 0}) <= n`,
        holds,
        detail:
          detail ??
          "The slow pointer never overtakes fast; every element before fast has been inspected at most once.",
      }
    case "array-reversal":
      return {
        label: "Outer elements outside [left..right] occupy their mirrored final positions",
        holds,
        detail:
          detail ??
          "Every inward swap places A[left] and A[right] into symmetric final slots simultaneously.",
      }
    case "palindrome":
      return {
        label: "All outer mirrored pairs already compared match",
        holds,
        detail:
          detail ??
          "If outer normalized characters match up to [left, right], symmetry depends solely on the inner substring.",
      }
    case "remove-duplicates":
      return {
        label: `[0..${pointers.write ?? 0}] holds strictly increasing unique elements`,
        holds,
        detail:
          detail ??
          "Duplicate copies skipped by read do not alter the compacted unique sorted prefix.",
      }
    case "remove-element":
      return {
        label: `[0..${Math.max(0, (pointers.write ?? 0) - 1)}] contains no occurrences of target`,
        holds,
        detail:
          detail ??
          "Non-target values scanned by read are written contiguously into [0..write - 1].",
      }
    case "move-zeroes":
      return {
        label: `[0..${Math.max(0, (pointers.write ?? 0) - 1)}] non-zero in original order; [${pointers.write ?? 0}..${Math.max(0, (pointers.read ?? 0) - 1)}] zeroes`,
        holds,
        detail:
          detail ??
          "Non-zero elements retain their exact input order before trailing zero slots.",
      }
    case "merge-sorted":
      return {
        label: "Emitted merge region is sorted and preserves all merged counts",
        holds,
        detail:
          detail ??
          "Choosing the smaller (forward) or larger (backward) frontier maintains global ascending order.",
      }
    case "sorted-intersection":
      return {
        label: "Smaller frontier cannot match any unvisited element in the larger array",
        holds,
        detail:
          detail ??
          "Both arrays are sorted ascending, so advancing the smaller pointer safely discards impossible values.",
      }
    case "sorted-squares":
      return {
        label: "Unwritten squares belong only to candidates inside [left..right]",
        holds,
        detail:
          detail ??
          "On a signed sorted array, the maximum absolute value always sits at left or right.",
      }
    case "container-water":
      return {
        label: "Moving the shorter wall cannot miss an optimal pairing for that wall",
        holds,
        detail:
          detail ??
          "A shorter boundary limits current height; any narrower width with that same shorter bar yields strictly smaller area.",
      }
    case "trapping-rain-water":
      return {
        label: "Shorter side's outer max strictly bounds min(leftMax, rightMax) at that index",
        holds,
        detail:
          detail ??
          "Since the opposite wall is at least as tall, water at the shorter side depends only on its own running max.",
      }
    case "cycle-detection":
      return {
        label: "Relative gap decreases mod cycle length L by 1 per step",
        holds,
        detail:
          detail ??
          "Once both pointers enter a cycle of length L, hare closes the modular distance onto tortoise within <= L steps.",
      }
  }
}
