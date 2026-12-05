import type { InputPresetId } from "../../../core/contracts"
import type { IntersectionStrategy } from "../../../structures/linked-list/types"

export interface IntersectionPresetSpec {
  id: InputPresetId
  label: string
  description: string
  prefixA: number[]
  prefixB: number[]
  sharedSuffix: number[]
  strategy: IntersectionStrategy
}

export const INTERSECTION_CLASSIC_PREFIX_A = [4, 1]
export const INTERSECTION_CLASSIC_PREFIX_B = [5, 6, 1]
export const INTERSECTION_CLASSIC_SHARED = [8, 9]

export const INTERSECTION_SCENARIO_PRESETS: readonly IntersectionPresetSpec[] = [
  {
    id: "linked-list-intersection-classic",
    label: "Unequal Y-Shape A[4,1] + B[5,6,1] -> C[8,9]",
    description:
      "Classic unequal-prefix Y-intersection meeting at shared node C1 (value 8) after 8 switching iterations.",
    prefixA: [4, 1],
    prefixB: [5, 6, 1],
    sharedSuffix: [8, 9],
    strategy: "pointer-switching",
  },
  {
    id: "linked-list-intersection-disjoint",
    label: "Disjoint Same-Values A[1,2] + B[1,2] (No Shared Suffix)",
    description:
      "Identical values stored in distinct objects produce null (never matches by scalar value).",
    prefixA: [1, 2],
    prefixB: [1, 2],
    sharedSuffix: [],
    strategy: "pointer-switching",
  },
  {
    id: "linked-list-intersection-shared-head",
    label: "Shared Head [] + [] -> C[7,8]",
    description:
      "Both roots immediately point to shared node C1 -> returns C1 on initial comparison (0 iterations).",
    prefixA: [],
    prefixB: [],
    sharedSuffix: [7, 8],
    strategy: "pointer-switching",
  },
  {
    id: "linked-list-intersection-one-empty-prefix",
    label: "Asymmetric Head-in-Suffix A[1,2] + B[] -> C[3,4]",
    description:
      "List B starts directly inside the shared suffix C[3,4] joined by A's exclusive prefix.",
    prefixA: [1, 2],
    prefixB: [],
    sharedSuffix: [3, 4],
    strategy: "pointer-switching",
  },
  {
    id: "linked-list-intersection-equal-values",
    label: "Identity Trap A[7,7] + B[7,7,7] -> C[7]",
    description:
      "All values equal 7; pointer switching ignores A1/B1 and stops strictly at shared identity C1.",
    prefixA: [7, 7],
    prefixB: [7, 7, 7],
    sharedSuffix: [7],
    strategy: "pointer-switching",
  },
  {
    id: "linked-list-intersection-empty",
    label: "Both Empty [] + [] -> null",
    description: "Empty inputs immediately satisfy a === b === null and return null.",
    prefixA: [],
    prefixB: [],
    sharedSuffix: [],
    strategy: "pointer-switching",
  },
]

export function getIntersectionPreset(
  presetId?: InputPresetId | string,
): IntersectionPresetSpec | undefined {
  return INTERSECTION_SCENARIO_PRESETS.find((p) => p.id === presetId)
}
