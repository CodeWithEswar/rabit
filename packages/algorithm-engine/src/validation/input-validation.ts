import { z } from "zod"
import type { InputPresetId } from "../core/contracts"
import { generateInterpolationDistribution } from "../algorithms/searching/interpolation-search/distributions"
import { buildValidHeapArray } from "../structures/heap/heap-state"
import { DEFAULT_EXECUTION_LIMITS } from "./execution-limits"

export const INPUT_PRESET_DEFINITIONS: readonly {
  id: InputPresetId
  label: string
  description: string
}[] = [
  { id: "random", label: "Random", description: "Seeded pseudo-random values." },
  {
    id: "ascending",
    label: "Ascending",
    description: "Monotonically increasing sequence.",
  },
  {
    id: "descending",
    label: "Descending",
    description: "Strictly decreasing sequence.",
  },
  {
    id: "nearly-sorted",
    label: "Nearly sorted",
    description: "Sorted baseline with deterministic local inversions.",
  },
  {
    id: "almost-sorted",
    label: "Almost sorted",
    description: "Sorted sequence with a single local adjacent inversion.",
  },
  {
    id: "single-misplaced",
    label: "Single misplaced element",
    description: "Sorted prefix followed by a smaller element requiring deep insertion.",
  },
  {
    id: "stability-demo",
    label: "Stability demonstration",
    description: "Repeated duplicate keys preserving original relative order.",
  },
  {
    id: "balanced-8",
    label: "Balanced split — 8 elements",
    description: "Classic 8-element guided divide-and-conquer split [38, 27, 43, 3, 9, 82, 10, 15].",
  },
  {
    id: "uneven-7",
    label: "Uneven split — 7 elements",
    description: "Odd-length 7-element input splitting asymmetrically into lengths 3 and 4.",
  },
  {
    id: "duplicate-stability",
    label: "Duplicate stability",
    description: "Duplicate values [4, 2, 4, 2] demonstrating left-first tie selection.",
  },
  {
    id: "interleaved-halves",
    label: "Interleaved sorted halves",
    description: "Alternating odd/even halves forcing every buffer comparison.",
  },
  {
    id: "ordered-halves",
    label: "Already ordered halves",
    description: "Sorted halves illustrating buffer exhaustion without adaptive merge skipping.",
  },
  {
    id: "all-equal",
    label: "All equal",
    description: "Repeated identical values checking stable element keys.",
  },
  {
    id: "few-unique",
    label: "Few unique",
    description: "Bounded set of duplicate values across the array.",
  },
  {
    id: "alternating",
    label: "Alternating high & low",
    description: "Interleaved maximum and minimum extremes stressing boundary swaps.",
  },
  {
    id: "balanced-partition",
    label: "Balanced partition example",
    description: "Classic 8-element array [42, 17, 68, 9, 35, 81, 23, 56] with median-friendly pivot.",
  },
  {
    id: "unbalanced-partition",
    label: "Highly unbalanced example",
    description: "Strictly increasing sequence causing degenerate pivots under last-element selection.",
  },
  {
    id: "valid-max-heap",
    label: "Already valid max heap",
    description: "Deterministic Floyd-verified max heap where every parent is >= its children.",
  },
  {
    id: "valid-min-heap",
    label: "Already valid min heap",
    description: "Deterministic Floyd-verified min heap where every parent is <= its children.",
  },
  {
    id: "incomplete-level",
    label: "Incomplete final level",
    description: "Odd-sized non-power-of-two array leaving a partial last tree level and one-child node.",
  },
  {
    id: "small-range",
    label: "Small range [4,2,2,8,3,3,1]",
    description: "Canonical compact-range integer keys with duplicates.",
  },
  {
    id: "high-duplicates",
    label: "High duplicate frequency",
    description: "Narrow value alphabet repeating keys heavily to highlight histogram peaks.",
  },
  {
    id: "sparse-range",
    label: "Sparse numeric range",
    description: "Wide gaps between keys showing zero-frequency slots inside count[0..k-1].",
  },
  {
    id: "mixed-signed",
    label: "Mixed signed integers",
    description: "Negative, zero, and positive integers testing offset mapping value - min.",
  },
  {
    id: "negative",
    label: "Negative values",
    description: "All negative integers testing zero-baseline scaling.",
  },
  {
    id: "mixed",
    label: "Mixed +/-",
    description: "Balanced negative, zero, and positive elements.",
  },
  {
    id: "classic-radix",
    label: "Classic Radix [170, 45, 75, 90, 802, 24, 2, 66]",
    description: "Canonical CLRS 8-element multi-digit dataset demonstrating 3 LSD passes in Base 10.",
  },
  {
    id: "mixed-digits",
    label: "Mixed digit lengths",
    description: "1-digit through 4-digit keys illustrating zero-padding alignment.",
  },
  {
    id: "all-zeros",
    label: "All zeros [0, 0, 0, 0]",
    description: "Degenerate zero-key input verifying d = 0 pass early termination.",
  },
  {
    id: "power-of-base",
    label: "Powers of base",
    description: "Exact powers 1, 10, 100, 1000, 16, 256 testing digit boundary thresholds.",
  },
  {
    id: "binary-demo",
    label: "Binary bit-width demo",
    description: "Compact 0..63 integers ideal for inspecting Base-2 6-bit LSD passes.",
  },
  {
    id: "hex-demo",
    label: "Hexadecimal byte/word demo",
    description: "Values spanning hex nibbles (0..65535) showcasing 0-F base-16 buckets.",
  },
  {
    id: "classic-bucket",
    label: "Classic Bucket [42, 12, 78, 35, 91, 24, 63, 17]",
    description: "Guided 8-element integer walkthrough partitioning cleanly across 5 buckets.",
  },
  {
    id: "uniform",
    label: "Uniform distribution",
    description: "Evenly spread values filling buckets near average occupancy n / k.",
  },
  {
    id: "clustered",
    label: "Clustered distribution",
    description: "Majority of integers concentrated inside a narrow band, stressing one dense bucket.",
  },
  {
    id: "skewed",
    label: "Highly skewed",
    description: "Right-skewed cluster near the lower bound with distant upper outliers.",
  },
  {
    id: "bimodal",
    label: "Bimodal distribution",
    description: "Two separated integer clusters at lower and upper extremes leaving empty middle buckets.",
  },
  {
    id: "single-bucket",
    label: "Single-bucket worst case",
    description: "Reverse-ordered run demonstrating Theta(n^2) local work when k = 1.",
  },
  {
    id: "shell-guided",
    label: "Guided Shell [8, 3, 7, 1, 5, 6, 4, 2]",
    description: "Guided 8-element walkthrough showcasing gap passes [4, 2, 1] and diminishing shift strides.",
  },
  {
    id: "single-inversion",
    label: "Single inversion",
    description: "Sorted sequence with one swapped pair showing adaptive near-linear behavior.",
  },
  {
    id: "cocktail-guided",
    label: "Guided Cocktail [5, 1, 4, 2, 8]",
    description: "Guided 5-element array demonstrating forward sweep, backward sweep, and early termination.",
  },
  {
    id: "smallest-last",
    label: "Smallest-last turtle [2..8, 1]",
    description: "Minimum item stranded at end showing single-backward-sweep jump vs repeated Bubble passes.",
  },
  {
    id: "largest-first",
    label: "Largest-first rabbit [8, 1..7]",
    description: "Maximum item at index 0 carried directly to the right boundary in one forward sweep.",
  },
  {
    id: "comb-guided",
    label: "Guided Comb [8, 3, 7, 1, 5, 6, 4, 2, 12, 9, 11, 10]",
    description: "12-element Comb Sort showcase tracing gap reductions 9 -> 6 -> 4 -> 3 -> 2 -> 1.",
  },
  {
    id: "comb-instability",
    label: "Comb instability [2, 2, 1]",
    description: "Counterexample [2A, 2B, 1] showing nonadjacent exchange inverting equal keys.",
  },
  {
    id: "classic-sorted",
    label: "Classic sorted array",
    description: "Sorted collection [3, 8, 12, 19, 24, 31, 37, 42, 56, 68] with target 37.",
  },
  {
    id: "classic-jump",
    label: "Classic sorted array (16)",
    description: "16-element sorted collection [2..90] with automatic jump size 4 and target 31.",
  },
  {
    id: "uniform-arithmetic",
    label: "Uniform arithmetic progression",
    description: "Evenly spaced progression a[i] = start + i * step solving in 1 interpolation probe.",
  },
  {
    id: "seeded-uniform",
    label: "Seeded approximately uniform",
    description: "Seeded near-linear sorted array illustrating 2–3 adaptive probes.",
  },
  {
    id: "skewed-tail",
    label: "Strongly skewed (O(n) tail)",
    description: "Extreme trailing outlier [1..9, 1000] degrading interpolation toward linear steps.",
  },
  {
    id: "quadratic-growth",
    label: "Quadratic growth",
    description: "Non-linear spacing a[i] = start + scale * i^2.",
  },
  {
    id: "exponential-growth",
    label: "Exponential growth",
    description: "Bounded geometric spacing a[i] = start + scale * (2^i - 1).",
  },
  {
    id: "clustered-values",
    label: "Clustered values",
    description: "Seeded value clusters separated by wide empty gaps.",
  },
  {
    id: "large-gaps",
    label: "Large gaps",
    description: "Widely separated numeric steps testing over/under-estimation jumps.",
  },
  {
    id: "duplicate-heavy",
    label: "Duplicate-heavy array",
    description: "Sorted sequence with repeated target runs verifying first-occurrence narrowing.",
  },
  {
    id: "target-at-endpoint",
    label: "Target at block endpoint",
    description: "Sorted sequence where target sits directly at a block endpoint to test strict < condition.",
  },
  {
    id: "duplicates-across-blocks",
    label: "Duplicates across blocks",
    description: "Sorted array [1, 2, 4, 4, 4, 4, 7, 9] with target 4 returning earliest block match index 2.",
  },
  {
    id: "partial-final-block",
    label: "Partial final block",
    description: "10-element sorted array [1..10] partitioned with jump size 3 creating final block [9, 10).",
  },
  {
    id: "target-absent-between",
    label: "Absent (between elements)",
    description: "Target falls strictly between sorted elements to test insertion points and miss termination.",
  },
  {
    id: "target-below-min",
    label: "Target below minimum",
    description: "Target smaller than array[0] yielding insertion position 0 and right-half eliminations.",
  },
  {
    id: "target-above-max",
    label: "Target above maximum",
    description: "Target larger than array[n - 1] yielding insertion position n.",
  },
  {
    id: "sorted-random",
    label: "Seeded sorted random",
    description: "Reproducible PRNG array sorted non-decreasingly for Binary Search exploration.",
  },
  {
    id: "classic-unsorted",
    label: "Classic unsorted",
    description: "Unsorted collection [18, 7, 42, 23, 9, 31, 16] searching for target 23.",
  },
  {
    id: "target-beginning",
    label: "Target at beginning",
    description: "Target placed at index 0 verifying O(1) best-case first-occurrence scan.",
  },
  {
    id: "target-near-beginning",
    label: "Target near beginning",
    description: "Sorted progression with target at index 2 illustrating position-sensitive speedup.",
  },
  {
    id: "target-at-bound",
    label: "Target at expansion bound",
    description: "Target positioned at power-of-two index 4 so expansion stops exactly on a matching value.",
  },
  {
    id: "target-between-bounds",
    label: "Target between expansion bounds",
    description: "Target inside candidate interval [5, 8] between bounds 4 and 8.",
  },
  {
    id: "target-middle",
    label: "Target in middle",
    description: "Target positioned near the midpoint of the collection.",
  },
  {
    id: "target-end",
    label: "Target at end",
    description: "Target positioned at index n - 1 requiring n comparisons.",
  },
  {
    id: "target-absent",
    label: "Target absent",
    description: "Target missing from the array, exhausting all n elements and returning -1.",
  },
  {
    id: "multiple-occurrences",
    label: "Multiple occurrences",
    description: "Collection [12, 5, 8, 5, 21, 5, 9] with target 5 demonstrating first, last, and all modes.",
  },
  {
    id: "negative-values",
    label: "Negative values",
    description: "Signed negative and zero integers [-4, 0, -7, 12, -19, 3] with target -7.",
  },
  {
    id: "already-sorted",
    label: "Already sorted",
    description: "Ascending sequence demonstrating that Linear Search ignores sort order.",
  },
  {
    id: "reverse-sorted",
    label: "Reverse sorted",
    description: "Descending sequence verifying sequential left-to-right scanning.",
  },
  {
    id: "empty-array",
    label: "Empty array []",
    description: "Empty input executing zero comparisons and immediately returning -1 or [].",
  },
  {
    id: "single-element",
    label: "Single element",
    description: "Singleton [42] verifying trivial range size 1 and zero local comparisons.",
  },
  {
    id: "empty-input",
    label: "Empty array []",
    description: "Zero-element input verifying immediate exit before bucket allocation.",
  },
  {
    id: "classic-hash",
    label: "Classic hash keys",
    description: "Unsorted keys [24, 15, 7, 31, 42, 18, 9] mapped into modulo buckets.",
  },
  {
    id: "collision-cluster",
    label: "Collision cluster",
    description: "Keys [7, 14, 21, 28, 10, 17, 3] colliding onto bucket 0 to demonstrate resolution.",
  },
  {
    id: "high-load-factor",
    label: "High load factor (α ≥ 1)",
    description: "Dense unsorted collection forcing multi-entry chains / linear probing offsets.",
  },
  {
    id: "duplicate-keys",
    label: "Duplicate keys",
    description: "Repeated keys [12, 7, 19, 7, 25, 12] verifying earliest original index preservation.",
  },
  {
    id: "traversal-basic",
    label: "Basic [12, 7, 25, 9, 18, 4]",
    description: "Six-element classic sequence [12, 7, 25, 9, 18, 4] for forward, reverse, and strided traversal.",
  },
  {
    id: "duplicates-array",
    label: "Duplicates [4, 2, 4, 7, 4, 9]",
    description: "Six-element sequence with repeated value 4 at indices 0, 2, 4.",
  },
  {
    id: "insertion-basic",
    label: "Basic [10, 20, 30, 40, 50] (Cap 8)",
    description: "Five logical elements inside capacity 8 ready for middle insertion of 35 at index 2.",
  },
  {
    id: "fixed-full",
    label: "Full [10, 20, 30, 40] (Cap 4)",
    description: "Full backing array demonstrating fixed-capacity overflow vs. dynamic doubling.",
  },
  {
    id: "dynamic-full",
    label: "Dynamic Full [10, 20, 30, 40] (Cap 4)",
    description: "Full dynamic array triggering 4 -> 8 allocation, relocation, and insertion.",
  },
  {
    id: "empty-zero-cap",
    label: "Zero capacity [] (Cap 0)",
    description: "Zero-capacity empty array expanding to 1 slot in dynamic mode or failing in fixed mode.",
  },
  {
    id: "deletion-basic",
    label: "Basic [10, 20, 30, 40, 50] (Cap 8)",
    description: "Five logical elements inside capacity 8 for indexed left-shift deletion.",
  },
  {
    id: "deletion-duplicates",
    label: "Duplicates [4, 7, 4, 9, 4, 2] (Cap 8)",
    description: "Duplicate values demonstrating first-occurrence vs. all-occurrences compaction.",
  },
  {
    id: "deletion-all-matching",
    label: "All matching [5, 5, 5, 5] (Cap 8)",
    description: "Uniform sequence testing full compaction clearing down to length 0.",
  },
  {
    id: "deletion-no-matching",
    label: "No matching [10, 20, 30, 40] (Target 99)",
    description: "Absent target verifying non-mutating linear scan and zero shrinking.",
  },
  {
    id: "deletion-shrink-threshold",
    label: "Shrink threshold [10..50] (Cap 16)",
    description: "Five elements in capacity 16 where removing one crosses 4n <= C (4/16 = 25%).",
  },
  {
    id: "reversal-even",
    label: "Even length [10, 20, 30, 40, 50, 60]",
    description: "Even-length array demonstrating 3 symmetric swaps and crossed pointers.",
  },
  {
    id: "reversal-odd",
    label: "Odd length [10, 20, 30, 40, 50, 60, 70]",
    description: "Odd-length array where pointers meet at fixed center element 40.",
  },
  {
    id: "reversal-partial",
    label: "Partial range [10, 20, 30, 40, 50, 60, 70, 80]",
    description: "Eight-element array for reversing subrange [2..5] while preserving boundaries.",
  },
  {
    id: "reversal-all-equal",
    label: "All equal [5, 5, 5, 5]",
    description: "All equal values verifying pointers and swaps reverse IDs without early skip.",
  },
  {
    id: "reversal-palindrome",
    label: "Palindrome [1, 2, 3, 2, 1]",
    description: "Palindromic sequence verifying same values still swap identities into reversed indices.",
  },
  {
    id: "rotation-left-3",
    label: "Left 3 [1..8]",
    description: "Classic 8-element left rotation by 3 positions (GCD(8,3)=1, 7 swaps in reversal).",
  },
  {
    id: "rotation-right-3",
    label: "Right 3 [1..8]",
    description: "Classic 8-element right rotation by 3 positions demonstrating reversed phase order.",
  },
  {
    id: "rotation-multiple-cycles",
    label: "Multiple cycles [1..6] Left 2",
    description: "Six-element left rotation by 2 decomposing into GCD(6,2) = 2 cycles of length 3.",
  },
  {
    id: "rotation-coprime",
    label: "Coprime [1..7] Left 3",
    description: "Seven-element array with coprime distance 3 forming 1 Hamiltonian cycle of length 7.",
  },
  {
    id: "rotation-four-cycles",
    label: "Four cycles [1..12] Left 4",
    description: "Twelve-element rotation by 4 forming GCD(12,4) = 4 cycles of length 3.",
  },
  {
    id: "rotation-large-distance",
    label: "Large distance [1..5] Left 17",
    description: "Large distance 17 normalizing to k = 17 mod 5 = 2.",
  },
  {
    id: "rotation-negative-distance",
    label: "Negative distance [1..5] Left -2",
    description: "Signed negative distance -2 normalizing to positive left rotation k = 3.",
  },
  {
    id: "rotation-duplicates",
    label: "Duplicates [4, 7, 4, 7] Left 1",
    description: "Duplicate values verifying identical final element-ID rotation order.",
  },
  {
    id: "rotation-all-equal",
    label: "All equal [5, 5, 5, 5] Right 1",
    description: "Uniform values verifying element IDs rotate faithfully without skipping writes.",
  },
  {
    id: "rotation-noop",
    label: "No-op [1, 2, 3, 4] Left 8",
    description: "Distance divisible by length normalizing to k = 0 with 0 element operations.",
  },
  {
    id: "prefix-basic",
    label: "Classic [3, 1, 4, 2, 5, 6, 2]",
    description: "7 positive integers answering O(1) range queries and cumulative construction.",
  },
  {
    id: "prefix-signed",
    label: "Signed [4, -2, 3, -5, 6]",
    description: "Positive and negative values causing non-monotonic cumulative prefix sums.",
  },
  {
    id: "prefix-all-negative",
    label: "All negative [-2, -4, -1, -3]",
    description: "Strictly negative integers testing signed prefix subtraction and decreasing sums.",
  },
  {
    id: "prefix-all-zero",
    label: "All zero [0, 0, 0, 0]",
    description: "Zero elements yielding n(n+1)/2 = 10 matching subarrays for target K = 0.",
  },
  {
    id: "prefix-duplicates",
    label: "Duplicates [2, 1, 2, 3, 2, 2]",
    description: "Frequency prefix counting occurrences of target 2 across range [1, 4].",
  },
  {
    id: "prefix-repeated",
    label: "Repeated prefixes [1, -1, 1, -1]",
    description: "Recurring cumulative sum 0 proving why frequency maps (not sets) are required.",
  },
  {
    id: "prefix-subarray-target",
    label: "Subarray K=3 [1, 2, 1, 2, 1]",
    description: "Classic Subarray Sum Equals K benchmark with 4 matching intervals.",
  },
  {
    id: "prefix-matrix-classic",
    label: "3×3 Matrix [[1..3],[4..6],[7..9]]",
    description: "Canonical 3×3 matrix building a 4×4 padded prefix sum table.",
  },
  {
    id: "prefix-matrix-row",
    label: "Single row matrix [[3, 1, 4, 2]]",
    description: "1×4 edge-case matrix verifying 1D-equivalent padded prefix construction.",
  },
  {
    id: "prefix-matrix-col",
    label: "Single column matrix [[3],[1],[4],[2]]",
    description: "4×1 edge-case matrix verifying column-only padded prefix accumulation.",
  },
  {
    id: "prefix-matrix-signed",
    label: "Signed matrix [[2,-1,3],[-4,5,-2],[1,2,-3]]",
    description: "3×3 signed integer matrix checking negative inclusion-exclusion sums.",
  },
  {
    id: "suffix-basic",
    label: "Suffix Basic [3,1,4,2,5,6,2] · Query [2,5]",
    description: "Canonical padded suffix [23,20,19,15,13,8,2,0] with range query S[2] - S[6] = 17.",
  },
  {
    id: "suffix-classic",
    label: "Suffix Classic [3,1,4,2,5]",
    description: "Canonical 5-element reverse accumulation fixture S = [15,12,11,7,5,0].",
  },
  {
    id: "suffix-signed",
    label: "Suffix Signed [4,-2,3,-5,6]",
    description: "Non-monotonic signed reverse accumulation verifying negative cancellation.",
  },
  {
    id: "suffix-all-negative",
    label: "Suffix All Negative [-2,-4,-1,-3]",
    description: "All-negative reverse suffix accumulation.",
  },
  {
    id: "suffix-all-zero",
    label: "Suffix All Zero [0,0,0,0]",
    description: "All-zero equilibrium and partition verification.",
  },
  {
    id: "suffix-duplicates",
    label: "Suffix Duplicates [2,1,2,3,2,2] · Target 2",
    description: "Frequency suffix count array [4,3,3,2,2,1,0] with query [1,4] = 2.",
  },
  {
    id: "suffix-equilibrium",
    label: "Equilibrium [1,7,3,6,5,6]",
    description: "Canonical equilibrium pivot at index 3 (left sum 11 == right sum 11).",
  },
  {
    id: "suffix-multiple-equilibrium",
    label: "Multiple Equilibria [0,0,0]",
    description: "Every index [0,1,2] balances left and right sums.",
  },
  {
    id: "suffix-equal-partition",
    label: "Equal Partition [1,2,3,3,3]",
    description: "Disjoint split boundary k = 3 where Left [1,2,3] == Right [3,3] = 6.",
  },
  {
    id: "suffix-min-difference",
    label: "Minimum Difference [3,1,4,2,5]",
    description: "Contiguous split minimizing |P[k] - S[k]| at boundary k = 3 (difference 1).",
  },
  {
    id: "suffix-product",
    label: "Product Except Self [1,2,3,4]",
    description: "Canonical bidirectional exclusive products [24,12,8,6] without division.",
  },
  {
    id: "suffix-product-zero",
    label: "Product One Zero [1,2,0,4]",
    description: "Single zero produces [0,0,8,0] cleanly without division-by-zero errors.",
  },
  {
    id: "suffix-product-two-zeroes",
    label: "Product Two Zeroes [0,2,0,4]",
    description: "Two zeroes zero out every Product Except Self slot [0,0,0,0].",
  },
  {
    id: "suffix-singleton",
    label: "Singleton [42]",
    description: "Single element: equilibrium [0], product [1], no valid 2-part partition.",
  },
  {
    id: "suffix-empty",
    label: "Empty []",
    description: "Empty input: padded suffix [0], inclusive/exclusive [], product [].",
  },
  {
    id: "diff-basic",
    label: "Diff Basic [2,4,6,8,10,12] · [1,3] +5",
    description: "Padded D=[2,2,2,2,2,2,-12] updated by +5 on [1,3] -> [2,9,11,13,10,12].",
  },
  {
    id: "diff-constant",
    label: "Diff Constant [5,5,5,5,5] · [1,3] -2",
    description: "Constant baseline [5,5,5,5,5] with negative update -2 over [1,3].",
  },
  {
    id: "diff-signed",
    label: "Diff Signed [4,-2,3,-5,6]",
    description: "Signed sequence producing mixed negative/positive adjacent differences.",
  },
  {
    id: "diff-decreasing",
    label: "Diff Decreasing [10,8,6,4,2]",
    description: "Strictly decreasing sequence yielding -2 interior differences.",
  },
  {
    id: "diff-zero",
    label: "Diff Zero [0,0,0,0,0,0]",
    description: "Zero baseline ready for overlapping batch range additions.",
  },
  {
    id: "diff-overlapping",
    label: "Overlapping [1,3]+5, [2,5]+2, [0,2]-1",
    description: "Three overlapping updates collapsing to D=[-1,5,2,1,-5,0,-2] and [-1,4,6,7,2,2].",
  },
  {
    id: "diff-cancellation",
    label: "Opposite Cancellation [1,3]+7 & [1,3]-7",
    description: "Additive inverse updates restoring exact original difference array.",
  },
  {
    id: "diff-point",
    label: "Point Update [2,2]+10 on [2,4,6,8]",
    description: "Degenerate point update using uniform L = R range-add kernel.",
  },
  {
    id: "diff-full-range",
    label: "Full Array [0,2]+4 on [1,2,3]",
    description: "Full-array addition updating D[0] and closing sentinel D[n].",
  },
  {
    id: "diff-coverage",
    label: "Coverage Length 7 · [1,3],[2,5],[4,6]",
    description: "Interval coverage [0,1,2,2,2,2,1] with peak overlap 2 at indices [2,3,4,5].",
  },
  {
    id: "diff-singleton",
    label: "Diff Singleton [42] · [0,0]+8",
    description: "Single-element padded D=[42,-42] updated by +8 to [50].",
  },
  {
    id: "diff-empty",
    label: "Diff Empty []",
    description: "Empty input with standard [] and padded [0].",
  },
  {
    id: "diff-matrix-classic",
    label: "2D Matrix 3×3 · Rect (0,1)..(1,2)+5",
    description: "Classic 3×3 matrix with 4-corner +5 rectangle update.",
  },
  {
    id: "diff-matrix-zero",
    label: "2D Matrix 4×4 Zero · 2 Rects",
    description: "4×4 zero matrix with overlapping +3 and +2 rectangles.",
  },
  {
    id: "diff-matrix-signed",
    label: "2D Signed Matrix · Rect -4",
    description: "Signed 3×3 matrix with negative rectangle update.",
  },
  {
    id: "diff-matrix-row",
    label: "2D Single-Row 1×4",
    description: "Single-row matrix in 2×5 padded difference representation.",
  },
  {
    id: "diff-matrix-col",
    label: "2D Single-Column 4×1",
    description: "Single-column matrix in 5×2 padded difference representation.",
  },
  {
    id: "diff-matrix-singleton",
    label: "2D Singleton [[7]] · Rect -3",
    description: "1×1 matrix updated by -3 via [[4,-4],[-4,4]].",
  },
  {
    id: "tp-pair-classic",
    label: "Pair Sum Match ([1,2,4,6,9,11,14], T=13)",
    description: "Sorted pair sum converging cleanly onto indices [1, 5].",
  },
  {
    id: "tp-pair-movement",
    label: "Left & Right Shrink (T=18)",
    description: "Exercises both left and right shrinkage steps on sorted numbers.",
  },
  {
    id: "tp-pair-missing",
    label: "No Matching Pair (T=19)",
    description: "Exhausts sorted window until left === right without match.",
  },
  {
    id: "tp-pair-duplicate",
    label: "Duplicate Pair Matches (T=6)",
    description: "Sorted duplicates discovering all unique pairs summing to 6.",
  },
  {
    id: "tp-triplet-classic",
    label: "3Sum Standard ([-4,-1,-1,0,1,2])",
    description: "Classic 3Sum with duplicate anchor and inner pointer deduplication.",
  },
  {
    id: "tp-triplet-zeroes",
    label: "3Sum All Zeroes ([0,0,0,0])",
    description: "Edge case producing one unique triplet [0,0,0].",
  },
  {
    id: "tp-reversal",
    label: "In-Place Reversal ([3,6,9,12,15])",
    description: "Opposite-direction in-place swaps reusing reverseRangeKernel.",
  },
  {
    id: "tp-palindrome",
    label: "Unicode Alphanumeric Palindrome",
    description: "Normalizes punctuation and case for palindrome verification.",
  },
  {
    id: "tp-dedup",
    label: "Remove Duplicates ([0,0,1,1,1,2,2,3,3,4])",
    description: "Compacts sorted runs in-place down to unique prefix length k = 5.",
  },
  {
    id: "tp-remove-element",
    label: "Remove Value 2 ([0,1,2,2,3,0,4,2])",
    description: "Same-direction write compaction filtering out target value 2.",
  },
  {
    id: "tp-move-zeroes",
    label: "Move Zeroes ([0,1,0,3,12])",
    description: "Preserves non-zero ordering and packs zeroes at the tail.",
  },
  {
    id: "tp-merge",
    label: "Merge Sorted ([1,3,5,7] + [2,4,6,8])",
    description: "Merges two ascending arrays via forward buffer or backward in-place writes.",
  },
  {
    id: "tp-intersection",
    label: "Sorted Intersection ([1,2,2,4,6] & [2,2,3,6])",
    description: "Dual-pointer sorted array intersection emitting common elements.",
  },
  {
    id: "tp-squares",
    label: "Sorted Squares ([-7,-3,2,3,11])",
    description: "Squares signed ascending array choosing larger magnitude from ends.",
  },
  {
    id: "tp-container",
    label: "Container With Most Water ([1,8,6,2,5,4,8,3,7])",
    description: "Classic 9-bar height profile achieving peak rectangular area = 49.",
  },
  {
    id: "tp-rain-water",
    label: "Trapping Rain Water ([0,1,0,2,1,0,1,3,2,1,2,1])",
    description: "Classic elevation terrain accumulating 6 units of trapped rainwater.",
  },
  {
    id: "tp-cycle",
    label: "Floyd Cycle (Entry Index 2)",
    description: "6-node successor chain entering a cycle of length 4 at index 2.",
  },
  {
    id: "tp-acyclic",
    label: "Acyclic Chain ([1,2,3,-1])",
    description: "Linear pointer chain terminating at null (-1) with no cycle.",
  },
  {
    id: "tp-self-loop",
    label: "Self Loop ([0])",
    description: "Immediate cycle at entry 0 with cycle length 1.",
  },
  {
    id: "tp-empty",
    label: "Empty Input ([])",
    description: "Boundary case verifying safe O(1) zero-step termination.",
  },
  {
    id: "tp-singleton",
    label: "Singleton ([42])",
    description: "Boundary case for single-element termination.",
  },
  {
    id: "sw-fixed-classic",
    label: "Max Sum ([2,1,5,1,3,2], K=3)",
    description: "Classic fixed-window rolling sum achieving max 9 at [2, 5).",
  },
  {
    id: "sw-fixed-negative",
    label: "Negative Fixed Sum ([-8,-3,-6,-2,-5], K=2)",
    description: "All-negative window sums probing minimum-loss fixed window.",
  },
  {
    id: "sw-min-fixed",
    label: "Minimum Fixed Sum ([2,1,5,1,3,2], K=3)",
    description: "Minimum rolling sum 6 at [3, 6).",
  },
  {
    id: "sw-max-average",
    label: "Maximum Average ([1,12,-5,-6,50,3], K=4)",
    description: "Maximizes fixed sum (51) with single final division -> 12.75.",
  },
  {
    id: "sw-first-negative",
    label: "First Negative ([12,-1,-7,8,-15,30,16,28], K=3)",
    description: "Bounded queue tracking negative element indices per complete window.",
  },
  {
    id: "sw-distinct-count",
    label: "Distinct Count ([1,2,1,3,4,2,3], K=4)",
    description: "Live frequency-map distinct count [3, 4, 4, 3].",
  },
  {
    id: "sw-consecutive-ones",
    label: "Max Consecutive Ones (K=2)",
    description: "Longest binary window with at most 2 zero flips -> 6.",
  },
  {
    id: "sw-unique-substring",
    label: "Unique Substring ('abcabcbb')",
    description: "Variable contraction finding earliest unique window 'abc'.",
  },
  {
    id: "sw-unique-abba",
    label: "Last-Seen Guard ('abba')",
    description: "Prevents backward left jump via left = max(left, prev + 1).",
  },
  {
    id: "sw-at-most-k",
    label: "At Most K Distinct ('eceba', K=2)",
    description: "Contracts whenever live distinct kinds exceed 2 -> 'ece'.",
  },
  {
    id: "sw-exactly-k",
    label: "Exactly K Distinct ('aabacbebebe', K=3)",
    description: "Evaluates strictly when distinct count equals K -> 'cbebebe'.",
  },
  {
    id: "sw-min-subarray",
    label: "Minimum Subarray Sum ([2,3,1,2,4,3], T=7)",
    description: "Shortest non-negative range summing >= 7 -> length 2 [4, 6).",
  },
  {
    id: "sw-permutation",
    label: "Permutation in String ('eidbaooo' / 'ab')",
    description: "Matches contiguous permutation multiplicity window [3, 5).",
  },
  {
    id: "sw-anagrams",
    label: "Find All Anagrams ('cbaebabacd' / 'abc')",
    description: "Emits every anagram start index [0, 6].",
  },
  {
    id: "sw-min-window",
    label: "Minimum Window ('ADOBECODEBANC' / 'ABC')",
    description: "Minimum substring covering all multiplicities -> 'BANC'.",
  },
  {
    id: "sw-char-replacement",
    label: "Character Replacement ('AABABBA', K=1)",
    description: "Longest repeating window with budget 1 -> 4.",
  },
  {
    id: "sw-sliding-max",
    label: "Sliding Window Max ([1,3,-1,-3,5,3,6,7], K=3)",
    description: "Decreasing monotonic circular deque extrema -> [3,3,5,5,6,7].",
  },
  {
    id: "sw-sliding-min",
    label: "Sliding Window Min ([1,3,-1,-3,5,3,6,7], K=3)",
    description: "Increasing monotonic circular deque extrema -> [-1,-3,-3,-3,3,3].",
  },
  {
    id: "kadane-classic",
    label: "Classic Maximum ([-2,1,-3,4,-1,2,1,-5,4])",
    description: "Max sum 6 at [3, 7) with 2 restarts and 6 extensions.",
  },
  {
    id: "kadane-all-negative",
    label: "All Negative ([-8,-3,-6,-2,-5,-4])",
    description: "Selects least-negative singleton -2 at [3, 4).",
  },
  {
    id: "kadane-all-positive",
    label: "All Positive ([1,2,3,4,5])",
    description: "Entire array [0, 5) sum 15 with 0 restarts.",
  },
  {
    id: "kadane-mixed",
    label: "Mixed Signal ([5,-2,3,-1,2,-6,4])",
    description: "Retains profitable prefix across mild dips.",
  },
  {
    id: "kadane-equal-ties",
    label: "Equal Sum Ties ([1,-1,1])",
    description: "Canonical earliest-range policy selects [0, 1) (sum 1).",
  },
  {
    id: "kadane-zero-prefix",
    label: "Zero Prefix ([0,2])",
    description: "Extends on tied transition sum -> [0, 2) sum 2.",
  },
  {
    id: "kadane-all-zero",
    label: "All Zeroes ([0,0,0])",
    description: "Nonempty picks [0, 1); allow-empty selects [0, 0).",
  },
  {
    id: "kadane-singleton",
    label: "Singleton ([-7])",
    description: "Base case n=1 with zero comparisons and additions.",
  },
  {
    id: "kadane-empty",
    label: "Empty Array ([])",
    description: "Nonempty returns null; allow-empty returns 0 at [0, 0).",
  },
  {
    id: "kadane-minimum",
    label: "Minimum Subarray ([3,-4,2,-3,-1,7,-5])",
    description: "Minimum subarray sum -6 at [1, 5).",
  },
  {
    id: "kadane-circular-classic",
    label: "Circular Wrap ([5,-3,5])",
    description: "Wrapping complement 10 over segments [2, 3), [0, 1).",
  },
  {
    id: "kadane-circular-complement",
    label: "Circular Complement ([8,-1,-3,8])",
    description: "Complement 16 from excluding [1, 3) (-4) from total 12.",
  },
  {
    id: "kadane-circular-ties",
    label: "Circular Ties ([3,-2,2,-3])",
    description: "Selects linear [0, 1) when complement ties linear maximum.",
  },
  {
    id: "kadane-circular-negative",
    label: "Circular All Negative ([-3,-2,-5])",
    description: "Rejects empty complement -> linear -2 at [1, 2).",
  },
  {
    id: "kadane-circular-singleton",
    label: "Circular Singleton ([7])",
    description: "Single element circular input -> 7 at [0, 1), wraps = false.",
  },
  {
    id: "kadane-max-size",
    label: "Deterministic 32-Element Wave",
    description: "32-element signed wave preset.",
  },
  {
    id: "dnf-classic",
    label: "Classic 0/1/2 ([2,0,2,1,1,0])",
    description: "Mixed 0/1/2 trace demonstrating all three pointer moves and self-swap skips.",
  },
  {
    id: "dnf-mixed",
    label: "Mixed Distribution ([2,1,0,2,0,1,2,0])",
    description: "Interleaved 8-element 0/1/2 array.",
  },
  {
    id: "dnf-sorted",
    label: "Already Sorted ([0,0,1,1,2,2])",
    description: "Pre-sorted 0/1/2 input.",
  },
  {
    id: "dnf-reverse",
    label: "Reverse Order ([2,2,1,1,0,0])",
    description: "Reverse-ordered 0/1/2 array.",
  },
  {
    id: "dnf-all-zero",
    label: "All Below Pivot ([0,0,0,0])",
    description: "All elements belong to the less region.",
  },
  {
    id: "dnf-all-one",
    label: "All Equal to Pivot ([1,1,1,1])",
    description: "All elements belong to the equal region.",
  },
  {
    id: "dnf-all-two",
    label: "All Above Pivot ([2,2,2,2])",
    description: "All elements belong to the greater region.",
  },
  {
    id: "dnf-missing-equal",
    label: "Missing Pivot Category ([2,0,2,0])",
    description: "Zero elements equal the pivot.",
  },
  {
    id: "dnf-mid-counterexample",
    label: "Mid Counterexample ([1,2,0])",
    description: "Demonstrates why mid stays unchanged after swapping with high.",
  },
  {
    id: "dnf-instability",
    label: "Instability Demo ([2a,2b,0])",
    description: "Demonstrates non-stable tie reversal among duplicate 2s.",
  },
  {
    id: "dnf-generalized-signed",
    label: "Signed Partition ([-3,5,0,-1,5,8,-7], p=0)",
    description: "Generalized 3-way partition around signed pivot 0.",
  },
  {
    id: "dnf-duplicate-heavy",
    label: "Duplicate-Heavy ([5,5,2,5,8,5,1,5], p=5)",
    description: "Groups duplicate pivot keys together cleanly.",
  },
  {
    id: "dnf-empty",
    label: "Empty Array ([])",
    description: "Terminates immediately with 0 swaps.",
  },
  {
    id: "dnf-singleton-greater",
    label: "Singleton Greater ([2])",
    description: "Skips self-swap when mid === high.",
  },
  {
    id: "dnf-max-size",
    label: "Deterministic 24-Element 0/1/2",
    description: "24-element 0/1/2 preset.",
  },
  {
    id: "linked-list-basic",
    label: "Basic [10, 20, 30, 40, 50]",
    description: "Five-node linear chain N1 -> N2 -> N3 -> N4 -> N5 -> null.",
  },
  {
    id: "linked-list-doubly",
    label: "Doubly Linked [12, 7, 25, 9, 18, 4]",
    description: "Six-node doubly linked list supporting forward and backward reference traversal.",
  },
  {
    id: "linked-list-circular",
    label: "Circular [10, 20, 30, 40]",
    description: "Four-node circular list where tail.next returns directly to head N1.",
  },
  {
    id: "linked-list-duplicates",
    label: "Duplicates [7, 3, 7, 9, 7]",
    description: "Distinct node identities N1, N3, N5 holding identical value 7.",
  },
  {
    id: "linked-list-signed",
    label: "Signed [4, -2, 8, -5, 0]",
    description: "Mixed positive, negative, and zero integer node values.",
  },
  {
    id: "linked-list-singleton",
    label: "Singleton [42]",
    description: "Single-node list N1 where head === tail (or self-loop when circular).",
  },
  {
    id: "linked-list-insert-head",
    label: "Insert Head [10, 20, 30, 40] <- 5",
    description: "Prepend 5 at head -> [5, 10, 20, 30, 40].",
  },
  {
    id: "linked-list-insert-tail",
    label: "Insert Tail [10, 20, 30, 40] <- 50",
    description: "Append 50 at tail -> [10, 20, 30, 40, 50].",
  },
  {
    id: "linked-list-insert-index",
    label: "Insert Index 2 [10, 20, 30, 40] <- 25",
    description: "Insert 25 at index 2 -> [10, 20, 25, 30, 40].",
  },
  {
    id: "linked-list-insert-empty",
    label: "Insert Empty [] @ 0 <- 42",
    description: "Insert 42 into empty list -> [42].",
  },
  {
    id: "linked-list-insert-after-value",
    label: "Insert After Value 7 [7, 3, 7, 9] <- 8",
    description: "Splice 8 after first 7 -> [7, 8, 3, 7, 9].",
  },
  {
    id: "linked-list-insert-sorted",
    label: "Sorted Insert [10, 20, 20, 30] <- 20",
    description: "Insert 20 stably after existing equal values.",
  },
  {
    id: "linked-list-delete-head",
    label: "Delete Head [10, 20, 30, 40]",
    description: "Unlink head 10 -> [20, 30, 40].",
  },
  {
    id: "linked-list-delete-tail",
    label: "Delete Tail [10, 20, 30, 40]",
    description: "Unlink tail 40 -> [10, 20, 30].",
  },
  {
    id: "linked-list-delete-index",
    label: "Delete Index 2 [10, 20, 30, 40]",
    description: "Unlink index 2 (30) -> [10, 20, 40].",
  },
  {
    id: "linked-list-delete-first",
    label: "Delete First 7 [7, 3, 7, 9, 7]",
    description: "Unlink first 7 -> [3, 7, 9, 7].",
  },
  {
    id: "linked-list-delete-all",
    label: "Delete All 7s [7, 3, 7, 9, 7]",
    description: "Single-pass removal of every 7 -> [3, 9].",
  },
  {
    id: "linked-list-delete-all-empty",
    label: "Delete All 5s [5, 5, 5]",
    description: "All nodes match and release -> [].",
  },
  {
    id: "linked-list-delete-singleton",
    label: "Singleton Delete [42]",
    description: "Delete sole node -> [].",
  },
  {
    id: "linked-list-delete-missing",
    label: "Missing Target 99 [10, 20, 30]",
    description: "Preserve original topology when target is absent.",
  },
  {
    id: "linked-list-reverse-classic",
    label: "Reverse [10, 20, 30, 40]",
    description: "Classic 4-node reversal -> [40, 30, 20, 10].",
  },
  {
    id: "linked-list-reverse-empty",
    label: "Reverse Empty []",
    description: "No-op on empty list -> [].",
  },
  {
    id: "linked-list-reverse-singleton",
    label: "Reverse Singleton [42]",
    description: "Singleton reversal preserves [42].",
  },
  {
    id: "linked-list-reverse-duplicates",
    label: "Reverse Duplicates [7, 3, 7, 9]",
    description: "Reverses pointer order while preserving NodeIds -> [9, 7, 3, 7].",
  },
  {
    id: "linked-list-reverse-sublist",
    label: "Reverse Sublist [1, 5) on [10..60]",
    description: "Reverse half-open range [1, 5) -> [10, 50, 40, 30, 20, 60].",
  },
  {
    id: "linked-list-reverse-sublist-full",
    label: "Reverse Sublist [0, 4) full range",
    description: "Full range [0, 4) -> [40, 30, 20, 10].",
  },
  {
    id: "linked-list-reverse-sublist-noop",
    label: "Reverse Sublist [2, 2) empty range",
    description: "Empty interval [2, 2) leaves list unchanged.",
  },
  {
    id: "linked-list-middle-odd",
    label: "Middle Odd [10, 20, 30, 40, 50]",
    description: "Five nodes returning N3 (30 @ index 2).",
  },
  {
    id: "linked-list-middle-even",
    label: "Middle Even [10, 20, 30, 40, 50, 60]",
    description: "Six nodes contrasting first middle (30 @ 2) and second middle (40 @ 3).",
  },
  {
    id: "linked-list-middle-empty",
    label: "Middle Empty []",
    description: "Empty list returning null.",
  },
  {
    id: "linked-list-middle-singleton",
    label: "Middle Singleton [42]",
    description: "Single node returning N1 (42 @ index 0).",
  },
  {
    id: "linked-list-middle-duplicates",
    label: "Middle Duplicates [7, 7, 7, 7]",
    description: "Verifies exact NodeId middle (N2 first / N3 second) despite identical values.",
  },
  {
    id: "linked-list-cycle-lasso",
    label: "Lasso [10..50], entry 2 (μ=2, λ=3)",
    description: "Meet N4 (t=3), entry N3, prefix μ=2, cycle length λ=3.",
  },
  {
    id: "linked-list-cycle-head",
    label: "Head Loop [10, 20, 30, 40], entry 0",
    description: "Loop closing at head N1 (μ=0, λ=4, t=4).",
  },
  {
    id: "linked-list-cycle-self-loop",
    label: "Singleton Self-Loop [42], entry 0",
    description: "Self-loop N1.next = N1 (μ=0, λ=1, t=1).",
  },
  {
    id: "linked-list-cycle-linear",
    label: "Linear Acyclic [10, 20, 30, 40]",
    description: "Linear list terminating at null (hasCycle=false).",
  },
  {
    id: "linked-list-cycle-long-prefix",
    label: "Long Prefix [1..6], entry 5 (μ=5, λ=1)",
    description: "5-node noncyclic prefix closing onto N6 self-loop.",
  },
  {
    id: "linked-list-cycle-short-prefix",
    label: "Short Prefix [5, 10, 15, 20, 25, 30], entry 1",
    description: "1-node prefix into a 5-node cycle.",
  },
  {
    id: "linked-list-cycle-duplicates",
    label: "Duplicates [7, 7, 7, 7] Identity Check",
    description: "All values equal — tests NodeId identity equality vs value equality.",
  },
  {
    id: "linked-list-merge-classic",
    label: "Classic Interleaving A[1,3,5] + B[2,4,6]",
    description: "Balanced interleaved merge across disjoint nondecreasing singly lists.",
  },
  {
    id: "linked-list-merge-equal",
    label: "Stability Tie A[2,4,4] + B[2,4,5]",
    description: "Equal values verify A-before-B stability using <= comparison.",
  },
  {
    id: "linked-list-merge-disjoint-ranges",
    label: "Disjoint Ranges A[1,2,3] + B[10,20,30]",
    description: "Prefix exhaustion attaches remaining B tail in Θ(1) without rewriting links inside B.",
  },
  {
    id: "linked-list-merge-empty-left",
    label: "Empty Left A[] + B[5,10,15]",
    description: "Left exhaustion attaches List B immediately with zero comparisons.",
  },
  {
    id: "linked-list-merge-both-empty",
    label: "Both Empty A[] + B[]",
    description: "Empty inputs cleanly produce an empty merged root.",
  },
  {
    id: "linked-list-merge-signed",
    label: "Signed A[-10,-2,5] + B[-8,0,12]",
    description: "Mixed negative, zero, and positive integers under stable merge ordering.",
  },
  {
    id: "linked-list-nth-classic",
    label: "Classic [10,20,30,40,50], N=2",
    description: "Removes interior node N4 (40) via predecessor N3 in one pass.",
  },
  {
    id: "linked-list-nth-head",
    label: "Head Removal [10,20,30,40], N=4",
    description: "Edge case N === L reaches fast === null and removes head N1 without predecessor.",
  },
  {
    id: "linked-list-nth-tail",
    label: "Tail Removal [10,20,30,40], N=1",
    description: "Removes final node N4 and updates TAIL to predecessor N3.",
  },
  {
    id: "linked-list-nth-singleton",
    label: "Singleton [42], N=1",
    description: "Removes sole node leaving an empty list (head = null, tail = null).",
  },
  {
    id: "linked-list-nth-duplicates",
    label: "Duplicate Values [7,7,7,7], N=2",
    description: "Identifies exact positional node N3 by fixed gap rather than scalar value.",
  },
  {
    id: "linked-list-nth-signed",
    label: "Signed [-20,-5,0,15,30], N=3",
    description: "Removes 0 at positional index 2 regardless of signed magnitudes.",
  },
  {
    id: "linked-list-intersection-classic",
    label: "Unequal Y-Shape A[4,1] + B[5,6,1] -> C[8,9]",
    description: "Classic unequal-prefix Y-intersection colliding at C1 (value 8).",
  },
  {
    id: "linked-list-intersection-disjoint",
    label: "Disjoint Same-Values A[1,2] + B[1,2]",
    description: "Equal scalar values at distinct addresses cleanly return null.",
  },
  {
    id: "linked-list-intersection-shared-head",
    label: "Shared Head [] + [] -> C[7,8]",
    description: "Identical head references collide immediately with 0 iterations.",
  },
  {
    id: "linked-list-intersection-one-empty-prefix",
    label: "Asymmetric A[1,2] + B[] -> C[3,4]",
    description: "List B begins directly at shared node C1.",
  },
  {
    id: "linked-list-intersection-equal-values",
    label: "Identity Trap A[7,7] + B[7,7,7] -> C[7]",
    description: "Uniform 7s prove NodeId identity equality instead of value comparison.",
  },
  {
    id: "linked-list-intersection-empty",
    label: "Both Empty [] + [] -> null",
    description: "Empty inputs immediately verify a === b === null.",
  },
]

export function createSeededRng(seed: number): () => number {
  let state = (Math.floor(seed) >>> 0) || 0x6d2b79f5
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface ArrayInputValidationOptions {
  minLength?: number
  maxLength?: number
  minValue?: number
  maxValue?: number
  integerOnly?: boolean
}

export type ParseArrayInputResult =
  | { ok: true; values: number[] }
  | { ok: false; error: string }

/**
 * Parses comma- or whitespace-separated numbers strictly without silently
 * truncating malformed tokens, NaN, Infinity, or out-of-range inputs.
 */
export function parseNumericArrayText(
  rawText: string,
  options: ArrayInputValidationOptions = {},
): ParseArrayInputResult {
  const minLength = options.minLength ?? DEFAULT_EXECUTION_LIMITS.minArrayLength
  const maxLength = options.maxLength ?? DEFAULT_EXECUTION_LIMITS.maxArrayLength
  const minValue = options.minValue ?? -999
  const maxValue = options.maxValue ?? 999
  const integerOnly = options.integerOnly ?? false

  const trimmed = rawText.trim()
  if (!trimmed) {
    if (minLength === 0) {
      return { ok: true, values: [] }
    }
    return {
      ok: false,
      error: `Enter between ${minLength} and ${maxLength} numbers.`,
    }
  }

  const tokens = trimmed
    .split(/[\s,]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0)

  if (tokens.length < minLength) {
    return {
      ok: false,
      error: `Provide at least ${minLength} elements (received ${tokens.length}).`,
    }
  }
  if (tokens.length > maxLength) {
    return {
      ok: false,
      error: `Input exceeds maximum capacity of ${maxLength} elements (received ${tokens.length}).`,
    }
  }

  const parsed: number[] = []
  const numberPattern = /^[+-]?(?:\d+\.?\d*|\.\d+)$/

  for (let idx = 0; idx < tokens.length; idx++) {
    const token = tokens[idx]!
    if (!numberPattern.test(token)) {
      return {
        ok: false,
        error: `Invalid number "${token}" at position ${idx + 1}.`,
      }
    }
    const value = Number(token)
    if (!Number.isFinite(value) || Number.isNaN(value)) {
      return {
        ok: false,
        error: `Unsupported non-finite value "${token}" at position ${idx + 1}.`,
      }
    }
    if (integerOnly && !Number.isInteger(value)) {
      return {
        ok: false,
        error: `Value "${token}" at position ${idx + 1} must be an integer.`,
      }
    }
    if (value < minValue || value > maxValue) {
      return {
        ok: false,
        error: `Value ${value} at position ${idx + 1} must stay within [${minValue}, ${maxValue}].`,
      }
    }
    parsed.push(Object.is(value, -0) ? 0 : value)
  }

  return { ok: true, values: parsed }
}

export function createNumericArraySchema(
  options: ArrayInputValidationOptions = {},
) {
  const minLength = options.minLength ?? DEFAULT_EXECUTION_LIMITS.minArrayLength
  const maxLength = options.maxLength ?? DEFAULT_EXECUTION_LIMITS.maxArrayLength
  const minValue = options.minValue ?? -999
  const maxValue = options.maxValue ?? 999
  const integerOnly = options.integerOnly ?? false

  return z.object({
    values: z
      .array(
        z
          .number()
          .refine((val) => Number.isFinite(val), "Values must be finite.")
          .refine(
            (val) => !integerOnly || Number.isInteger(val),
            "Values must be integers.",
          )
          .min(minValue, `Values must be >= ${minValue}.`)
          .max(maxValue, `Values must be <= ${maxValue}.`),
      )
      .min(minLength, `Array must contain at least ${minLength} elements.`)
      .max(maxLength, `Array must contain at most ${maxLength} elements.`),
  })
}

export function generatePresetArray(params: {
  preset: InputPresetId
  length: number
  minValue: number
  maxValue: number
  seed: number
}): number[] {
  const safeLength = Math.max(
    DEFAULT_EXECUTION_LIMITS.minArrayLength,
    Math.min(DEFAULT_EXECUTION_LIMITS.maxArrayLength, Math.floor(params.length)),
  )
  const low = Math.floor(Math.min(params.minValue, params.maxValue))
  const high = Math.floor(Math.max(params.minValue, params.maxValue))
  const rng = createSeededRng(params.seed)
  const randInt = (a: number, b: number) =>
    a + Math.floor(rng() * Math.max(1, b - a + 1))

  switch (params.preset) {
    case "ascending": {
      const span = Math.max(1, high - low)
      return Array.from({ length: safeLength }, (_, i) =>
        Math.round(low + (span * i) / Math.max(1, safeLength - 1)),
      )
    }
    case "descending": {
      const span = Math.max(1, high - low)
      return Array.from({ length: safeLength }, (_, i) =>
        Math.round(high - (span * i) / Math.max(1, safeLength - 1)),
      )
    }
    case "nearly-sorted": {
      const span = Math.max(1, high - low)
      const arr = Array.from({ length: safeLength }, (_, i) =>
        Math.round(low + (span * i) / Math.max(1, safeLength - 1)),
      )
      const swaps = Math.max(1, Math.floor(safeLength / 5))
      for (let s = 0; s < swaps; s++) {
        const i = randInt(0, safeLength - 2)
        const tmp = arr[i]!
        arr[i] = arr[i + 1]!
        arr[i + 1] = tmp
      }
      return arr
    }
    case "almost-sorted": {
      const span = Math.max(1, high - low)
      const arr = Array.from({ length: safeLength }, (_, i) =>
        Math.round(low + (span * i) / Math.max(1, safeLength - 1)),
      )
      if (safeLength >= 2) {
        const idx = Math.floor(safeLength / 2) - 1
        const safeIdx = Math.max(0, Math.min(safeLength - 2, idx))
        const tmp = arr[safeIdx]!
        arr[safeIdx] = arr[safeIdx + 1]!
        arr[safeIdx + 1] = tmp
      }
      return arr
    }
    case "single-misplaced": {
      const span = Math.max(2, high - low)
      const arr = Array.from({ length: safeLength }, (_, i) =>
        Math.round(low + (span * i) / Math.max(1, safeLength - 1)),
      )
      if (safeLength >= 3) {
        const smallest = arr[0]!
        arr[safeLength - 1] = Math.max(low, smallest - 1)
      }
      return arr
    }
    case "stability-demo": {
      const pairCount = Math.max(1, Math.floor(safeLength / 2))
      const base = [4, 2, 6, 3, 5, 1]
      return Array.from({ length: safeLength }, (_, idx) => {
        const val = base[idx % Math.min(pairCount, 2) === 0 ? 0 : 1]!
        if (idx < 4) return [4, 2, 4, 2][idx]!
        return low + (val % Math.max(2, high - low + 1))
      })
    }
    case "balanced-8":
      return [38, 27, 43, 3, 9, 82, 10, 15].slice(0, safeLength === 0 ? 0 : Math.min(8, Math.max(8, safeLength))).length >= safeLength
        ? [38, 27, 43, 3, 9, 82, 10, 15].slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => [38, 27, 43, 3, 9, 82, 10, 15][i % 8]!)
    case "uneven-7": {
      const base7 = [7, 3, 9, 1, 5, 2, 8]
      return safeLength <= 7
        ? base7.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => base7[i % 7]!)
    }
    case "duplicate-stability": {
      const dup4 = [4, 2, 4, 2]
      return Array.from({ length: safeLength }, (_, i) => dup4[i % 4]!)
    }
    case "interleaved-halves": {
      const len = safeLength
      const half = Math.floor(len / 2)
      const out: number[] = []
      for (let i = 0; i < half; i++) out.push(low + i * 2)
      for (let j = 0; j < len - half; j++) out.push(low + j * 2 + 1)
      return out
    }
    case "ordered-halves": {
      const span = Math.max(1, high - low)
      return Array.from({ length: safeLength }, (_, i) =>
        Math.round(low + (span * i) / Math.max(1, safeLength - 1)),
      )
    }
    case "all-equal": {
      const mid = Math.round((low + high) / 2)
      return Array.from({ length: safeLength }, () => mid)
    }
    case "few-unique": {
      const palette = [
        low,
        Math.round(low + (high - low) * 0.33),
        Math.round(low + (high - low) * 0.66),
        high,
      ]
      return Array.from(
        { length: safeLength },
        () => palette[randInt(0, palette.length - 1)]!,
      )
    }
    case "alternating": {
      const out: number[] = []
      let loVal = low
      let hiVal = high
      const step = Math.max(1, Math.floor((high - low) / Math.max(1, safeLength)))
      for (let i = 0; i < safeLength; i++) {
        if (i % 2 === 0) {
          out.push(hiVal)
          hiVal = Math.max(low, hiVal - step)
        } else {
          out.push(loVal)
          loVal = Math.min(high, loVal + step)
        }
      }
      return out
    }
    case "balanced-partition": {
      const guided = [42, 17, 68, 9, 35, 81, 23, 56]
      return safeLength <= guided.length
        ? guided.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => guided[i % guided.length]!)
    }
    case "unbalanced-partition": {
      const span = Math.max(1, high - low)
      return Array.from({ length: safeLength }, (_, i) =>
        Math.round(low + (span * i) / Math.max(1, safeLength - 1)),
      )
    }
    case "valid-max-heap": {
      const raw = Array.from({ length: safeLength }, () => randInt(low, high))
      return buildValidHeapArray(raw, "max")
    }
    case "valid-min-heap": {
      const raw = Array.from({ length: safeLength }, () => randInt(low, high))
      return buildValidHeapArray(raw, "min")
    }
    case "incomplete-level": {
      const base = [42, 17, 68, 9, 35, 81, 23, 5, 19, 54, 12, 73]
      const targetLen = safeLength % 2 === 0 && safeLength >= 4 ? safeLength : Math.max(0, safeLength)
      return targetLen <= base.length
        ? base.slice(0, targetLen)
        : Array.from({ length: targetLen }, (_, i) => base[i % base.length]!)
    }
    case "small-range": {
      const base = [4, 2, 2, 8, 3, 3, 1, 5, 2, 7, 4, 6]
      return safeLength <= base.length
        ? base.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => base[i % base.length]!)
    }
    case "high-duplicates": {
      const palette = [1, 2, 3, 4]
      return Array.from({ length: safeLength }, () => palette[randInt(0, palette.length - 1)]!)
    }
    case "sparse-range": {
      const sparse = [2, 24, 5, 41, 2, 18, 41, 9]
      return safeLength <= sparse.length
        ? sparse.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => sparse[i % sparse.length]!)
    }
    case "mixed-signed": {
      const sample = [-3, 2, -1, 0, -3, 4, -2, 1, 0, -4, 3, -1]
      return safeLength <= sample.length
        ? sample.slice(0, safeLength)
        : Array.from({ length: safeLength }, () => randInt(-6, 6))
    }
    case "negative": {
      const negHigh = Math.min(-1, high < 0 ? high : -5)
      const negLow = Math.min(negHigh - 10, low < 0 ? low : -95)
      return Array.from({ length: safeLength }, () => randInt(negLow, negHigh))
    }
    case "mixed": {
      const absBound = Math.max(10, Math.min(99, Math.max(Math.abs(low), Math.abs(high))))
      return Array.from({ length: safeLength }, (_, idx) => {
        if (idx === Math.floor(safeLength / 2)) return 0
        return idx % 2 === 0
          ? -randInt(5, absBound)
          : randInt(5, absBound)
      })
    }
    case "classic-radix": {
      const base = [170, 45, 75, 90, 802, 24, 2, 66, 315, 7, 940, 128]
      return safeLength <= base.length
        ? base.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => base[i % base.length]!)
    }
    case "mixed-digits": {
      const base = [4, 2089, 53, 910, 7, 1405, 88, 302, 19, 6420]
      return safeLength <= base.length
        ? base.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => base[i % base.length]!)
    }
    case "all-zeros":
      return Array.from({ length: safeLength }, () => 0)
    case "power-of-base": {
      const base = [1000, 1, 100, 10, 256, 16, 64, 4, 8, 512]
      return safeLength <= base.length
        ? base.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => base[i % base.length]!)
    }
    case "binary-demo": {
      const base = [42, 7, 19, 0, 63, 28, 11, 35, 50, 4]
      return safeLength <= base.length
        ? base.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => base[i % base.length]!)
    }
    case "hex-demo": {
      const base = [43981, 255, 4096, 2748, 15, 65261, 51966, 170]
      return safeLength <= base.length
        ? base.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => base[i % base.length]!)
    }
    case "classic-bucket": {
      const base = [42, 12, 78, 35, 91, 24, 63, 17, 54, 8, 69, 31]
      return safeLength <= base.length
        ? base.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => base[i % base.length]!)
    }
    case "uniform": {
      const span = Math.max(1, high - low + 1)
      return Array.from({ length: safeLength }, (_, idx) => {
        const baseVal = low + Math.floor(((idx + 0.5) * span) / Math.max(1, safeLength))
        return Math.min(high, Math.max(low, baseVal))
      }).sort(() => rng() - 0.5)
    }
    case "clustered": {
      const mid = Math.floor((low + high) / 2)
      const clusterRadius = Math.max(2, Math.floor((high - low) / 10))
      return Array.from({ length: safeLength }, (_, idx) => {
        if (idx === 0) return low
        if (idx === safeLength - 1) return high
        return randInt(Math.max(low, mid - clusterRadius), Math.min(high, mid + clusterRadius))
      })
    }
    case "skewed": {
      const lowerEnd = Math.min(high, low + Math.max(4, Math.floor((high - low) * 0.18)))
      return Array.from({ length: safeLength }, (_, idx) =>
        idx === safeLength - 1 ? high : randInt(low, lowerEnd),
      )
    }
    case "bimodal": {
      const q1 = Math.min(high, low + Math.max(2, Math.floor((high - low) * 0.15)))
      const q3 = Math.max(low, high - Math.max(2, Math.floor((high - low) * 0.15)))
      return Array.from({ length: safeLength }, (_, idx) =>
        idx % 2 === 0 ? randInt(low, q1) : randInt(q3, high),
      )
    }
    case "single-bucket":
      return Array.from({ length: safeLength }, (_, idx) => high - idx)
    case "shell-guided": {
      const guided = [8, 3, 7, 1, 5, 6, 4, 2, 11, 9, 12, 10]
      return safeLength <= guided.length
        ? guided.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => guided[i % guided.length]!)
    }
    case "single-inversion": {
      const arr = Array.from({ length: safeLength }, (_, i) => i + 1)
      if (safeLength >= 4) {
        const idx = Math.floor(safeLength / 2) - 1
        const tmp = arr[idx]!
        arr[idx] = arr[idx + 1]!
        arr[idx + 1] = tmp
      } else if (safeLength === 2) {
        return [2, 1]
      }
      return arr
    }
    case "cocktail-guided": {
      const guided = [5, 1, 4, 2, 8, 6, 3, 7]
      return safeLength <= guided.length
        ? guided.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => guided[i % guided.length]!)
    }
    case "smallest-last": {
      const out = Array.from({ length: safeLength }, (_, i) => i + 2)
      if (safeLength > 0) out[safeLength - 1] = 1
      return out
    }
    case "largest-first": {
      const out = Array.from({ length: safeLength }, (_, i) => i)
      if (safeLength > 0) out[0] = safeLength
      return out
    }
    case "comb-guided": {
      const guided = [8, 3, 7, 1, 5, 6, 4, 2, 12, 9, 11, 10]
      return safeLength <= guided.length
        ? guided.slice(0, safeLength)
        : Array.from({ length: safeLength }, (_, i) => guided[i % guided.length]!)
    }
    case "comb-instability":
      return [2, 2, 1]
    case "classic-sorted":
      return [3, 8, 12, 19, 24, 31, 37, 42, 56, 68]
    case "classic-jump":
      return [2, 5, 8, 12, 19, 24, 31, 37, 42, 48, 53, 59, 64, 72, 81, 90]
    case "uniform-arithmetic":
      return generateInterpolationDistribution("uniform-arithmetic", { size: safeLength })
    case "seeded-uniform":
      return generateInterpolationDistribution("seeded-uniform", { size: safeLength, seed: params.seed })
    case "skewed-tail":
      return generateInterpolationDistribution("skewed-tail", { size: safeLength })
    case "quadratic-growth":
      return generateInterpolationDistribution("quadratic-growth", { size: safeLength })
    case "exponential-growth":
      return generateInterpolationDistribution("exponential-growth", { size: safeLength })
    case "clustered-values":
      return generateInterpolationDistribution("clustered-values", { size: safeLength, seed: params.seed })
    case "large-gaps":
      return generateInterpolationDistribution("large-gaps", { size: safeLength })
    case "duplicate-heavy":
      return generateInterpolationDistribution("duplicate-heavy", { size: safeLength })
    case "target-at-endpoint":
      return [2, 5, 8, 12, 19, 24, 31, 37, 42, 48, 53, 59, 64, 72, 81, 90]
    case "duplicates-across-blocks":
      return [1, 2, 4, 4, 4, 4, 7, 9]
    case "partial-final-block":
      return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    case "target-absent-between":
      return [2, 4, 4, 4, 7, 9, 12]
    case "target-below-min":
      return [3, 8, 12, 19, 24, 31, 37]
    case "target-above-max":
      return [3, 7, 12]
    case "sorted-random":
      return Array.from({ length: safeLength }, () => randInt(low, high)).sort(
        (a, b) => a - b,
      )
    case "classic-unsorted":
      return [18, 7, 42, 23, 9, 31, 16]
    case "target-beginning":
      return [23, 18, 7, 42, 9, 31, 16]
    case "target-near-beginning":
      return Array.from({ length: safeLength }, (_, i) => (i + 1) * 10)
    case "target-at-bound":
      return Array.from({ length: Math.max(5, safeLength) }, (_, i) => (i + 1) * 10)
    case "target-between-bounds":
      return Array.from({ length: Math.max(9, safeLength) }, (_, i) => (i + 1) * 10)
    case "target-middle":
      return [14, 9, 31, 23, 8, 42, 5]
    case "target-end":
      return [18, 7, 42, 9, 31, 16, 23]
    case "target-absent":
      return [4, 8, 12, 16, 20, 24]
    case "multiple-occurrences":
      return [12, 5, 8, 5, 21, 5, 9]
    case "negative-values":
      return [-4, 0, -7, 12, -19, 3]
    case "already-sorted":
      return [3, 7, 11, 15, 19, 23, 27]
    case "reverse-sorted":
      return [27, 23, 19, 15, 11, 7, 3]
    case "empty-array":
      return []
    case "single-element":
      return [Math.min(high, Math.max(low, 42))]
    case "empty-input":
      return []
    case "classic-hash":
      return [24, 15, 7, 31, 42, 18, 9]
    case "collision-cluster":
      return [7, 14, 21, 28, 10, 17, 3]
    case "high-load-factor":
      return [11, 22, 33, 4, 15, 26, 37, 8, 19, 30]
    case "duplicate-keys":
      return [12, 7, 19, 7, 25, 12]
    case "traversal-basic":
      return [12, 7, 25, 9, 18, 4]
    case "duplicates-array":
      return [4, 2, 4, 7, 4, 9]
    case "insertion-basic":
      return [10, 20, 30, 40, 50]
    case "fixed-full":
    case "dynamic-full":
      return [10, 20, 30, 40]
    case "empty-zero-cap":
      return []
    case "deletion-basic":
    case "deletion-shrink-threshold":
      return [10, 20, 30, 40, 50]
    case "deletion-duplicates":
      return [4, 7, 4, 9, 4, 2]
    case "deletion-all-matching":
      return [5, 5, 5, 5]
    case "deletion-no-matching":
      return [10, 20, 30, 40]
    case "reversal-even":
      return [10, 20, 30, 40, 50, 60]
    case "reversal-odd":
      return [10, 20, 30, 40, 50, 60, 70]
    case "reversal-partial":
      return [10, 20, 30, 40, 50, 60, 70, 80]
    case "reversal-all-equal":
      return [5, 5, 5, 5]
    case "reversal-palindrome":
      return [1, 2, 3, 2, 1]
    case "rotation-left-3":
    case "rotation-right-3":
      return [1, 2, 3, 4, 5, 6, 7, 8]
    case "rotation-multiple-cycles":
      return [1, 2, 3, 4, 5, 6]
    case "rotation-coprime":
      return [1, 2, 3, 4, 5, 6, 7]
    case "rotation-four-cycles":
      return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
    case "rotation-large-distance":
    case "rotation-negative-distance":
      return [1, 2, 3, 4, 5]
    case "rotation-duplicates":
      return [4, 7, 4, 7]
    case "rotation-all-equal":
      return [5, 5, 5, 5]
    case "rotation-noop":
      return [1, 2, 3, 4]
    case "prefix-basic":
      return [3, 1, 4, 2, 5, 6, 2]
    case "prefix-signed":
      return [4, -2, 3, -5, 6]
    case "prefix-all-negative":
      return [-2, -4, -1, -3]
    case "prefix-all-zero":
      return [0, 0, 0, 0]
    case "prefix-duplicates":
      return [2, 1, 2, 3, 2, 2]
    case "prefix-repeated":
      return [1, -1, 1, -1]
    case "prefix-subarray-target":
      return [1, 2, 1, 2, 1]
    case "prefix-matrix-classic":
      return [1, 2, 3, 4, 5, 6, 7, 8, 9]
    case "prefix-matrix-row":
      return [3, 1, 4, 2]
    case "prefix-matrix-col":
      return [3, 1, 4, 2]
    case "prefix-matrix-signed":
      return [2, -1, 3, -4, 5, -2, 1, 2, -3]
    case "suffix-basic":
      return [3, 1, 4, 2, 5, 6, 2]
    case "suffix-classic":
    case "suffix-min-difference":
      return [3, 1, 4, 2, 5]
    case "suffix-signed":
      return [4, -2, 3, -5, 6]
    case "suffix-all-negative":
      return [-2, -4, -1, -3]
    case "suffix-all-zero":
      return [0, 0, 0, 0]
    case "suffix-duplicates":
      return [2, 1, 2, 3, 2, 2]
    case "suffix-equilibrium":
      return [1, 7, 3, 6, 5, 6]
    case "suffix-multiple-equilibrium":
      return [0, 0, 0]
    case "suffix-equal-partition":
      return [1, 2, 3, 3, 3]
    case "suffix-product":
      return [1, 2, 3, 4]
    case "suffix-product-zero":
      return [1, 2, 0, 4]
    case "suffix-product-two-zeroes":
      return [0, 2, 0, 4]
    case "suffix-singleton":
      return [42]
    case "suffix-empty":
      return []
    case "diff-basic":
      return [2, 4, 6, 8, 10, 12]
    case "diff-constant":
      return [5, 5, 5, 5, 5]
    case "diff-signed":
      return [4, -2, 3, -5, 6]
    case "diff-decreasing":
      return [10, 8, 6, 4, 2]
    case "diff-zero":
    case "diff-overlapping":
      return [0, 0, 0, 0, 0, 0]
    case "diff-cancellation":
      return [1, 2, 3, 4]
    case "diff-point":
      return [2, 4, 6, 8]
    case "diff-full-range":
      return [1, 2, 3]
    case "diff-coverage":
      return [0, 0, 0, 0, 0, 0, 0]
    case "diff-singleton":
      return [42]
    case "diff-empty":
      return []
    case "diff-matrix-classic":
      return [1, 2, 3, 4, 5, 6, 7, 8, 9]
    case "diff-matrix-zero":
      return Array.from({ length: 16 }, () => 0)
    case "diff-matrix-signed":
      return [2, -1, 3, -4, 5, -2, 1, 2, -3]
    case "diff-matrix-row":
    case "diff-matrix-col":
      return [3, 1, 4, 2]
    case "diff-matrix-singleton":
      return [7]
    case "tp-pair-classic":
      return [1, 2, 4, 6, 9, 11, 14]
    case "tp-pair-movement":
      return [2, 5, 7, 11, 15, 20]
    case "tp-pair-missing":
      return [2, 5, 7, 11, 15]
    case "tp-pair-duplicate":
      return [1, 2, 2, 3, 4, 4, 5]
    case "tp-triplet-classic":
      return [-4, -1, -1, 0, 1, 2]
    case "tp-triplet-zeroes":
      return [0, 0, 0, 0]
    case "tp-reversal":
      return [3, 6, 9, 12, 15]
    case "tp-palindrome":
      return [1, 2, 3, 2, 1]
    case "tp-dedup":
      return [0, 0, 1, 1, 1, 2, 2, 3, 3, 4]
    case "tp-remove-element":
      return [0, 1, 2, 2, 3, 0, 4, 2]
    case "tp-move-zeroes":
      return [0, 1, 0, 3, 12]
    case "tp-merge":
      return [1, 3, 5, 7]
    case "tp-intersection":
      return [1, 2, 2, 4, 6]
    case "tp-squares":
      return [-7, -3, 2, 3, 11]
    case "tp-container":
      return [1, 8, 6, 2, 5, 4, 8, 3, 7]
    case "tp-rain-water":
      return [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]
    case "tp-cycle":
      return [1, 2, 3, 4, 5, 2]
    case "tp-acyclic":
      return [1, 2, 3, -1]
    case "tp-self-loop":
      return [0]
    case "tp-empty":
      return []
    case "tp-singleton":
      return [42]
    case "sw-fixed-classic":
    case "sw-min-fixed":
      return [2, 1, 5, 1, 3, 2]
    case "sw-fixed-negative":
      return [-8, -3, -6, -2, -5]
    case "sw-max-average":
      return [1, 12, -5, -6, 50, 3]
    case "sw-first-negative":
      return [12, -1, -7, 8, -15, 30, 16, 28]
    case "sw-distinct-count":
      return [1, 2, 1, 3, 4, 2, 3]
    case "sw-consecutive-ones":
      return [1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0]
    case "sw-min-subarray":
      return [2, 3, 1, 2, 4, 3]
    case "sw-sliding-max":
    case "sw-sliding-min":
      return [1, 3, -1, -3, 5, 3, 6, 7]
    case "kadane-classic":
      return [-2, 1, -3, 4, -1, 2, 1, -5, 4]
    case "kadane-all-negative":
      return [-8, -3, -6, -2, -5, -4]
    case "kadane-all-positive":
      return [1, 2, 3, 4, 5]
    case "kadane-mixed":
      return [5, -2, 3, -1, 2, -6, 4]
    case "kadane-equal-ties":
      return [1, -1, 1]
    case "kadane-zero-prefix":
      return [0, 2]
    case "kadane-all-zero":
      return [0, 0, 0]
    case "kadane-singleton":
      return [-7]
    case "kadane-empty":
      return []
    case "kadane-minimum":
      return [3, -4, 2, -3, -1, 7, -5]
    case "kadane-circular-classic":
      return [5, -3, 5]
    case "kadane-circular-complement":
      return [8, -1, -3, 8]
    case "kadane-circular-ties":
      return [3, -2, 2, -3]
    case "kadane-circular-negative":
      return [-3, -2, -5]
    case "kadane-circular-singleton":
      return [7]
    case "kadane-max-size":
      return [
        4, -6, 8, -2, 5, -9, 12, -3, 7, -4, 6, -11, 3, 9, -2, 4,
        -8, 5, 7, -1, -5, 10, -3, 2, -7, 6, 4, -5, 8, -4, 3, -2,
      ]
    case "dnf-classic":
      return [2, 0, 2, 1, 1, 0]
    case "dnf-mixed":
      return [2, 1, 0, 2, 0, 1, 2, 0]
    case "dnf-sorted":
      return [0, 0, 1, 1, 2, 2]
    case "dnf-reverse":
      return [2, 2, 1, 1, 0, 0]
    case "dnf-all-zero":
      return [0, 0, 0, 0]
    case "dnf-all-one":
      return [1, 1, 1, 1]
    case "dnf-all-two":
      return [2, 2, 2, 2]
    case "dnf-missing-equal":
      return [2, 0, 2, 0]
    case "dnf-mid-counterexample":
      return [1, 2, 0]
    case "dnf-instability":
      return [2, 2, 0]
    case "dnf-generalized-signed":
      return [-3, 5, 0, -1, 5, 8, -7]
    case "dnf-duplicate-heavy":
      return [5, 5, 2, 5, 8, 5, 1, 5]
    case "dnf-empty":
      return []
    case "dnf-singleton-greater":
      return [2]
    case "dnf-max-size":
      return [
        2, 1, 0, 2, 1, 1, 0, 2, 0, 1, 2, 0,
        1, 2, 0, 0, 2, 1, 2, 1, 0, 2, 0, 1,
      ]
    case "linked-list-basic":
      return [10, 20, 30, 40, 50]
    case "linked-list-doubly":
      return [12, 7, 25, 9, 18, 4]
    case "linked-list-circular":
      return [10, 20, 30, 40]
    case "linked-list-duplicates":
      return [7, 3, 7, 9, 7]
    case "linked-list-signed":
      return [4, -2, 8, -5, 0]
    case "linked-list-singleton":
    case "linked-list-delete-singleton":
    case "linked-list-reverse-singleton":
      return [42]
    case "linked-list-insert-head":
    case "linked-list-insert-tail":
    case "linked-list-insert-index":
    case "linked-list-delete-head":
    case "linked-list-delete-tail":
    case "linked-list-delete-index":
    case "linked-list-reverse-classic":
    case "linked-list-reverse-sublist-full":
    case "linked-list-reverse-sublist-noop":
      return [10, 20, 30, 40]
    case "linked-list-insert-empty":
    case "linked-list-reverse-empty":
      return []
    case "linked-list-insert-after-value":
    case "linked-list-reverse-duplicates":
      return [7, 3, 7, 9]
    case "linked-list-insert-sorted":
      return [10, 20, 20, 30]
    case "linked-list-delete-first":
    case "linked-list-delete-all":
      return [7, 3, 7, 9, 7]
    case "linked-list-delete-all-empty":
      return [5, 5, 5]
    case "linked-list-delete-missing":
      return [10, 20, 30]
    case "linked-list-reverse-sublist":
      return [10, 20, 30, 40, 50, 60]
    case "linked-list-middle-odd":
    case "linked-list-cycle-lasso":
      return [10, 20, 30, 40, 50]
    case "linked-list-middle-even":
      return [10, 20, 30, 40, 50, 60]
    case "linked-list-middle-empty":
      return []
    case "linked-list-middle-singleton":
    case "linked-list-cycle-self-loop":
      return [42]
    case "linked-list-middle-duplicates":
    case "linked-list-cycle-duplicates":
    case "linked-list-cycle-head":
    case "linked-list-cycle-linear":
      return [10, 20, 30, 40]
    case "linked-list-cycle-long-prefix":
      return [1, 2, 3, 4, 5, 6]
    case "linked-list-cycle-short-prefix":
      return [5, 10, 15, 20, 25, 30]
    case "linked-list-merge-classic":
      return [1, 3, 5]
    case "linked-list-merge-equal":
      return [2, 4, 4]
    case "linked-list-merge-disjoint-ranges":
      return [1, 2, 3]
    case "linked-list-merge-empty-left":
    case "linked-list-merge-both-empty":
    case "linked-list-intersection-shared-head":
    case "linked-list-intersection-empty":
      return []
    case "linked-list-merge-signed":
      return [-10, -2, 5]
    case "linked-list-nth-classic":
      return [10, 20, 30, 40, 50]
    case "linked-list-nth-head":
    case "linked-list-nth-tail":
      return [10, 20, 30, 40]
    case "linked-list-nth-singleton":
      return [42]
    case "linked-list-nth-duplicates":
      return [7, 7, 7, 7]
    case "linked-list-nth-signed":
      return [-20, -5, 0, 15, 30]
    case "linked-list-intersection-classic":
      return [4, 1, 8, 9]
    case "linked-list-intersection-disjoint":
    case "linked-list-intersection-one-empty-prefix":
      return [1, 2, 3, 4]
    case "linked-list-intersection-equal-values":
      return [7, 7, 7]
    case "random":
    default:
      return Array.from({ length: safeLength }, () => randInt(low, high))
  }
}
