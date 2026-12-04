import type { InputPresetId } from "../../../core/contracts"
import type { DNFInput } from "./schema"

export const DNF_CLASSIC_VALUES = [2, 0, 2, 1, 1, 0] as const

export interface DNFPresetSpec {
  id: InputPresetId
  label: string
  description: string
  input: Partial<DNFInput>
}

export const DNF_PRESET_SPECS: readonly DNFPresetSpec[] = [
  {
    id: "dnf-classic",
    label: "Classic 0/1/2 ([2,0,2,1,1,0])",
    description: "6 elements, L=2, E=2, G=2 -> 2 physical swaps, 2 skipped self-swaps -> [0,0,1,1,2,2].",
    input: {
      mode: "sort-three-values",
      variant: "canonical",
      values: [2, 0, 2, 1, 1, 0],
      pivot: 1,
    },
  },
  {
    id: "dnf-mixed",
    label: "Mixed Distribution ([2,1,0,2,0,1,2,0])",
    description: "Interleaved 0/1/2 trace demonstrating all three pointer moves.",
    input: {
      mode: "sort-three-values",
      variant: "canonical",
      values: [2, 1, 0, 2, 0, 1, 2, 0],
      pivot: 1,
    },
  },
  {
    id: "dnf-sorted",
    label: "Already Sorted ([0,0,1,1,2,2])",
    description: "Still executes 6 iterations and swaps distinct identical 2-identities.",
    input: {
      mode: "sort-three-values",
      variant: "canonical",
      values: [0, 0, 1, 1, 2, 2],
      pivot: 1,
    },
  },
  {
    id: "dnf-reverse",
    label: "Reverse Order ([2,2,1,1,0,0])",
    description: "Every 2 swaps to the back while high shrinks inward.",
    input: {
      mode: "sort-three-values",
      variant: "canonical",
      values: [2, 2, 1, 1, 0, 0],
      pivot: 1,
    },
  },
  {
    id: "dnf-all-zero",
    label: "All Below Pivot ([0,0,0,0])",
    description: "Only less-than branch runs -> 4 comparisons, 4 skipped self-swaps, 0 writes.",
    input: {
      mode: "sort-three-values",
      variant: "canonical",
      values: [0, 0, 0, 0],
      pivot: 1,
    },
  },
  {
    id: "dnf-all-one",
    label: "All Equal to Pivot ([1,1,1,1])",
    description: "Entire array stays in equal region [0, 4) -> 8 comparisons, 0 swaps.",
    input: {
      mode: "sort-three-values",
      variant: "canonical",
      values: [1, 1, 1, 1],
      pivot: 1,
    },
  },
  {
    id: "dnf-all-two",
    label: "All Above Pivot ([2,2,2,2])",
    description: "Greater branch executes 3 physical swaps + 1 final self-swap skip.",
    input: {
      mode: "sort-three-values",
      variant: "canonical",
      values: [2, 2, 2, 2],
      pivot: 1,
    },
  },
  {
    id: "dnf-missing-equal",
    label: "Missing Pivot Category ([2,0,2,0])",
    description: "Zero ones present; final equal region is empty [2, 2).",
    input: {
      mode: "sort-three-values",
      variant: "canonical",
      values: [2, 0, 2, 0],
      pivot: 1,
    },
  },
  {
    id: "dnf-mid-counterexample",
    label: "Mid Advancement Counterexample ([1,2,0])",
    description: "Classic counterexample showing why mid MUST NOT advance on A[mid] > pivot.",
    input: {
      mode: "sort-three-values",
      variant: "canonical",
      values: [1, 2, 0],
      pivot: 1,
    },
  },
  {
    id: "dnf-instability",
    label: "Instability Demo ([2a,2b,0])",
    description: "Distinct identities 2a and 2b swap relative order -> [0, 2b, 2a].",
    input: {
      mode: "sort-three-values",
      variant: "canonical",
      values: [2, 2, 0],
      pivot: 1,
    },
  },
  {
    id: "dnf-generalized-signed",
    label: "Signed Pivot ([-3,5,0,-1,5,8,-7], p=0)",
    description: "Partitions negative (<0), zero (=0), and positive (>0) values cleanly.",
    input: {
      mode: "partition-around-pivot",
      variant: "canonical",
      values: [-3, 5, 0, -1, 5, 8, -7],
      pivot: 0,
    },
  },
  {
    id: "dnf-duplicate-heavy",
    label: "Duplicate-Heavy ([5,5,2,5,8,5,1,5], p=5)",
    description: "Groups repeated pivot keys together cleanly in [2, 7).",
    input: {
      mode: "partition-around-pivot",
      variant: "canonical",
      values: [5, 5, 2, 5, 8, 5, 1, 5],
      pivot: 5,
    },
  },
  {
    id: "dnf-empty",
    label: "Empty Array ([])",
    description: "low=0, mid=0, high=-1; zero reads or swaps.",
    input: {
      mode: "sort-three-values",
      variant: "canonical",
      values: [],
      pivot: 1,
    },
  },
  {
    id: "dnf-singleton-greater",
    label: "Singleton Greater ([2])",
    description: "mid === high -> skips self-swap, decrements high=-1 cleanly.",
    input: {
      mode: "sort-three-values",
      variant: "canonical",
      values: [2],
      pivot: 1,
    },
  },
  {
    id: "dnf-max-size",
    label: "Deterministic 24-Element 0/1/2",
    description: "Larger 24-element 0/1/2 sequence for responsive scrolling checks.",
    input: {
      mode: "sort-three-values",
      variant: "canonical",
      values: [
        2, 1, 0, 2, 1, 1, 0, 2, 0, 1, 2, 0,
        1, 2, 0, 0, 2, 1, 2, 1, 0, 2, 0, 1,
      ],
      pivot: 1,
    },
  },
] as const

export function getDNFPresetInput(
  presetId: InputPresetId,
): Partial<DNFInput> | null {
  const match = DNF_PRESET_SPECS.find((p) => p.id === presetId)
  return match
    ? { ...match.input, values: match.input.values ? [...match.input.values] : undefined }
    : null
}
