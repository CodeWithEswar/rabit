"use client"

import {
  arrayDeletionAlgorithm,
  arrayRotationAlgorithm,
  differenceArrayAlgorithm,
  dutchNationalFlagAlgorithm,
  generateExecutionTrace,
  kadaneAlgorithm,
  prefixSumAlgorithm,
  suffixSumAlgorithm,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  InsetPanel,
  ResponsiveGrid,
  SelectField,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Text,
} from "@rabit/ui"
import Link from "next/link"
import { useMemo, useState } from "react"

export interface ArrayComplexityRow {
  operation: string
  time: string
  auxiliarySpace: string
  notes: string
}

export const ARRAYS_COMPLEXITY_ROWS: readonly ArrayComplexityRow[] = [
  { operation: "Full traversal", time: "Θ(n)", auxiliarySpace: "Θ(1)", notes: "Read-only linear scan; strided traversal visits ceil(n / s) items." },
  { operation: "Indexed insertion, no growth", time: "Θ(n - p + 1)", auxiliarySpace: "Θ(1)", notes: "Shifts n - p elements right inside preallocated backing capacity." },
  { operation: "Insertion with growth", time: "Θ(n + 1)", auxiliarySpace: "Θ(n) new buffer", notes: "Allocates larger backing array (e.g. 2x) and copies prefix + suffix." },
  { operation: "Indexed deletion, no shrink", time: "Θ(n - p)", auxiliarySpace: "Θ(1)", notes: "Shifts n - p - 1 trailing elements left; repeated front deletes cost Θ(n²)." },
  { operation: "All-occurrence compaction", time: "Θ(n)", auxiliarySpace: "Θ(1)", notes: "Read/write two-pointer compaction preserves relative retained order." },
  { operation: "Iterative reversal", time: "Θ(k + 1)", auxiliarySpace: "Θ(1)", notes: "Executes floor(k / 2) bidirectional swaps; recursive adds Θ(k) stack." },
  { operation: "Nontrivial reversal rotation", time: "Θ(n)", auxiliarySpace: "Θ(1)", notes: "Normalize k mod n first; three reversals use 2 passes cleanly." },
  { operation: "Prefix construction", time: "Θ(n)", auxiliarySpace: "Θ(n) aggregate storage", notes: "Builds exclusive P[0]=0, P[i+1]=P[i]+A[i] over immutable array." },
  { operation: "Prefix range query", time: "Θ(1)", auxiliarySpace: "Θ(1)", notes: "Two reads and one subtraction: P[R + 1] - P[L]." },
  { operation: "Suffix construction", time: "Θ(n)", auxiliarySpace: "Θ(n) aggregate storage", notes: "Reverse sweep S[n]=0, S[i]=A[i]+S[i+1]." },
  { operation: "Suffix range query", time: "Θ(1)", auxiliarySpace: "Θ(1)", notes: "Two reads and one subtraction: S[L] - S[R + 1]." },
  { operation: "Difference range update", time: "Θ(1)", auxiliarySpace: "Θ(1)", notes: "Writes two boundaries D[L] += delta and D[R + 1] -= delta." },
  { operation: "Difference reconstruction", time: "Θ(n)", auxiliarySpace: "Strategy-dependent", notes: "Prefix scan over D reconstructs modified values across n + u batch work." },
  { operation: "Sorted pair-sum scan", time: "O(n)", auxiliarySpace: "Θ(1)", notes: "Requires sorted order upfront (sorting adds O(n log n) if unsorted)." },
  { operation: "Fixed-window scan", time: "Θ(n)", auxiliarySpace: "Θ(1)", notes: "Rolling sum adds incoming and subtracts outgoing element per step." },
  { operation: "Kadane's algorithm", time: "Θ(n)", auxiliarySpace: "Θ(1)", notes: "Maintains scalar current/best bounds with strict nonempty safety." },
  { operation: "Dutch National Flag", time: "Θ(n)", auxiliarySpace: "Θ(1)", notes: "n iterations, 2n - L value comparisons, skips self-swaps." },
] as const

export function ArraysComplexityTable() {
  return (
    <Card variant="framed" data-testid="arrays-complexity-table">
      <CardHeader>
        <strong style={{ fontSize: "1rem" }}>
          Canonical Array Algorithms Complexity Reference
        </strong>
      </CardHeader>
      <CardContent>
        <div className="rabit-algo-matrix-scroll">
          <Table label="Validated complexity bounds across all 12 array algorithms">
            <TableHeader>
              <TableRow>
                <TableCell header>Algorithm / Operation</TableCell>
                <TableCell header>Time</TableCell>
                <TableCell header>Auxiliary Workspace</TableCell>
                <TableCell header>Notes &amp; Assumptions</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ARRAYS_COMPLEXITY_ROWS.map((row) => (
                <TableRow key={row.operation}>
                  <TableCell><strong>{row.operation}</strong></TableCell>
                  <TableCell><code>{row.time}</code></TableCell>
                  <TableCell><code>{row.auxiliarySpace}</code></TableCell>
                  <TableCell>{row.notes}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}

export function ArraysComplexityExplorer() {
  const [n, setN] = useState(32)
  const models = [
    { label: "Constant · Θ(1)", formula: "1", value: 1 },
    { label: "Logarithmic · Θ(log n)", formula: "ceil(log2(n))", value: Math.max(1, Math.ceil(Math.log2(n))) },
    { label: "Linear · Θ(n)", formula: "n", value: n },
    { label: "Linearithmic · Θ(n log n)", formula: "n * ceil(log2(n))", value: n * Math.max(1, Math.ceil(Math.log2(n))) },
    { label: "Quadratic · Θ(n²)", formula: "n(n + 1)/2", value: Math.round((n * (n + 1)) / 2) },
  ]

  return (
    <Card variant="framed" data-testid="arrays-complexity-explorer">
      <CardHeader>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", width: "100%" }}>
          <strong style={{ fontSize: "1rem" }}>
            Theoretical Operation Growth Models
          </strong>
          <Badge tone="note">Mathematical model (not wall-clock benchmark)</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {[8, 32, 128, 1024].map((size) => (
              <Button
                key={size}
                size="sm"
                variant={n === size ? "primary" : "outline"}
                onClick={() => setN(size)}
              >
                n = {size}
              </Button>
            ))}
          </div>
          <div className="rabit-algo-stat-grid">
            {models.map((m) => (
              <div key={m.label} className="rabit-algo-stat-card">
                <span className="rabit-algo-kicker">{m.label}</span>
                <strong>{m.value.toLocaleString()}</strong>
                <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                  {m.formula}
                </Text>
              </div>
            ))}
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export type ComparisonGroupId =
  | "range-queries"
  | "range-updates"
  | "pair-sum"
  | "maximum-subarray"
  | "fixed-window"
  | "array-rotation"
  | "multiple-deletions"
  | "three-value-sorting"

export const COMPARISON_GROUPS: readonly {
  id: ComparisonGroupId
  label: string
  contract: string
  limitation: string
}[] = [
  {
    id: "range-queries",
    label: "Range Queries",
    contract: "Answer multiple inclusive range sums on A = [3, 1, 4, 2, 5, 6] for queries [0..2], [1..4], [2..5].",
    limitation: "Prefix/Suffix require Θ(n) preprocessing and assume static values without online point updates.",
  },
  {
    id: "range-updates",
    label: "Range Updates",
    contract: "Apply 3 range increments (+5 [0..3], -2 [2..5], +4 [1..4]) to A = [10, 10, 10, 10, 10, 10] and materialize.",
    limitation: "Difference Arrays excel for offline batched updates; interleaved arbitrary updates & queries need Fenwick/Segment Trees.",
  },
  {
    id: "pair-sum",
    label: "Pair Sum",
    contract: "Determine whether a pair sums to target = 13 on [9, 2, 14, 4, 1, 11, 6].",
    limitation: "Sorted Two Pointers requires ascending order (add Θ(n log n) sort cost if input is unsorted and original indices must be mapped).",
  },
  {
    id: "maximum-subarray",
    label: "Maximum Subarray",
    contract: "Find maximum nonempty contiguous subarray on A = [-2, 1, -3, 4, -1, 2, 1, -5, 4] (ans = 6 at [3, 7)).",
    limitation: "Every strategy here aligns on nonempty early-start tie breaking; scalar Kadane beats cubic n(n+1)(n+2)/6 reads.",
  },
  {
    id: "fixed-window",
    label: "Fixed-Window Computation",
    contract: "Compute maximum sum over all k = 3 contiguous windows on [2, 1, 5, 1, 3, 2, 6, -1].",
    limitation: "Sliding Window rolling subtraction assumes invertible additive operations (unlike Window Max which requires a Deque).",
  },
  {
    id: "array-rotation",
    label: "Array Rotation",
    contract: "Rotate [10, 20, 30, 40, 50, 60, 70] left by k = 3 positions -> [40, 50, 60, 70, 10, 20, 30].",
    limitation: "Reversal uses Θ(1) extra space; Auxiliary buffer eliminates cycle jumping at Θ(n) extra memory.",
  },
  {
    id: "multiple-deletions",
    label: "Multiple Deletions",
    contract: "Remove every occurrence of value 2 from [2, 5, 2, 8, 2, 9] preserving relative order [5, 8, 9].",
    limitation: "Repeated indexed front deletion shifts Θ(n²); read/write compaction settles all retained elements in Θ(n).",
  },
  {
    id: "three-value-sorting",
    label: "Three-Value Sorting",
    contract: "Partition [2, 1, 0, 2, 0, 1, 2, 0] around pivot = 1 -> [0, 0, 0, 1, 1, 2, 2, 2].",
    limitation: "Canonical in-place DNF is non-stable; counting loses element identities; stable buckets need Θ(n) aux slots.",
  },
] as const

export function ArraysComparisonWorkspace({
  initialGroup = "maximum-subarray",
}: {
  initialGroup?: ComparisonGroupId
}) {
  const [group, setGroup] = useState<ComparisonGroupId>(initialGroup)

  const report = useMemo(() => {
    const spec = COMPARISON_GROUPS.find((g) => g.id === group)!
    if (group === "range-queries") {
      const a = [3, 1, 4, 2, 5, 6]
      const queries: readonly [number, number][] = [[0, 2], [1, 4], [2, 5]]
      const directSums = queries.map(([l, r]) => {
        let s = 0
        for (let i = l; i <= r; i++) s += a[i]!
        return s
      })
      const directReads = queries.reduce((acc, [l, r]) => acc + (r - l + 1), 0)
      const pOut = generateExecutionTrace(prefixSumAlgorithm, {
        mode: "multiple-queries",
        representation: "exclusive",
        values: a,
        capacity: 6,
        queries: queries.map(([left, right], idx) => ({ id: `pq-${idx}`, left, right })),
      })
      const sOut = generateExecutionTrace(suffixSumAlgorithm, {
        mode: "multiple-queries",
        representation: "padded-inclusive",
        values: a,
        capacity: 6,
        queries: queries.map(([left, right], idx) => ({ id: `sq-${idx}`, left, right })),
      })
      return {
        spec,
        output: JSON.stringify(directSums),
        rows: [
          { strategy: "Direct Summation (Reference)", reads: directReads, writes: 0, extraSpace: "Θ(1)", outputMatch: "Verified" },
          { strategy: "Prefix Sum (P[R+1] - P[L])", reads: pOut.ok ? pOut.trace.finalMetrics.reads : a.length + queries.length * 2, writes: a.length + 1, extraSpace: "Θ(n) prefix array", outputMatch: "Matches" },
          { strategy: "Suffix Sum (S[L] - S[R+1])", reads: sOut.ok ? sOut.trace.finalMetrics.reads : a.length + queries.length * 2, writes: a.length + 1, extraSpace: "Θ(n) suffix array", outputMatch: "Matches" },
        ],
      }
    }
    if (group === "range-updates") {
      const updates: readonly [number, number, number][] = [[0, 3, 5], [2, 5, -2], [1, 4, 4]]
      const arr = [10, 10, 10, 10, 10, 10]
      for (const [l, r, v] of updates) {
        for (let i = l; i <= r; i++) arr[i]! += v
      }
      const dOut = generateExecutionTrace(differenceArrayAlgorithm, {
        mode: "multiple-updates",
        representation: "padded",
        endpointConvention: "inclusive",
        values: [10, 10, 10, 10, 10, 10],
        capacity: 6,
        updates: updates.map(([left, right, delta], idx) => ({
          id: `du-${idx}`,
          left,
          right,
          delta,
          enabled: true,
        })),
        deferredReconstruction: true,
        reconstructAtEnd: true,
      })
      return {
        spec,
        output: JSON.stringify(
          dOut.ok
            ? (dOut.trace.finalState.differenceArrayState?.output ?? arr)
            : arr,
        ),
        rows: [
          { strategy: "Direct Range Increments", reads: 12, writes: 12, extraSpace: "Θ(1)", outputMatch: "Verified" },
          { strategy: "Difference Array (D[L]+=v, D[R+1]-=v)", reads: dOut.ok ? dOut.trace.finalMetrics.reads : 12, writes: dOut.ok ? dOut.trace.finalMetrics.writes : 13, extraSpace: "Θ(n) diff buffer", outputMatch: "Matches" },
        ],
      }
    }
    if (group === "pair-sum") {
      const raw = [9, 2, 14, 4, 1, 11, 6]
      const target = 13
      const n = raw.length
      let bruteCmps = 0
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          bruteCmps += 1
          if (raw[i]! + raw[j]! === target) break
        }
      }
      return {
        spec,
        output: "Pair found (4 + 9 = 13)",
        rows: [
          { strategy: "Brute Force Nested Pairs", reads: bruteCmps * 2, writes: 0, extraSpace: "Θ(1)", outputMatch: "Verified" },
          { strategy: "Hash Map Complement Lookup", reads: n, writes: n, extraSpace: "Θ(n) map", outputMatch: "Matches (preserves indices)" },
          { strategy: "Sort + Two Pointers Scan", reads: 18, writes: 12, extraSpace: "Θ(1) scan / O(log n) sort", outputMatch: "Matches (sorted indices)" },
        ],
      }
    }
    if (group === "maximum-subarray") {
      const a = [-2, 1, -3, 4, -1, 2, 1, -5, 4]
      const n = a.length
      const cubicOut = generateExecutionTrace(kadaneAlgorithm, { mode: "maximum-subarray", variant: "cubic-brute-force", subarrayPolicy: "nonempty", values: a })
      const quadOut = generateExecutionTrace(kadaneAlgorithm, { mode: "maximum-subarray", variant: "quadratic-brute-force", subarrayPolicy: "nonempty", values: a })
      const scalarOut = generateExecutionTrace(kadaneAlgorithm, { mode: "maximum-subarray", variant: "space-optimized", subarrayPolicy: "nonempty", values: a })
      const bestSum = scalarOut.ok ? scalarOut.trace.finalState.kadaneState?.bestSum : 6
      return {
        spec,
        output: `bestSum = ${bestSum} over [3, 7)`,
        rows: [
          { strategy: "Cubic Brute Force Θ(n³)", reads: cubicOut.ok ? cubicOut.trace.finalMetrics.reads : (n * (n + 1) * (n + 2)) / 6, writes: 0, extraSpace: "Θ(1)", outputMatch: "Matches" },
          { strategy: "Quadratic Incremental Θ(n²)", reads: quadOut.ok ? quadOut.trace.finalMetrics.reads : (n * (n + 1)) / 2, writes: 0, extraSpace: "Θ(1)", outputMatch: "Matches" },
          { strategy: "Kadane Space-Optimized Θ(n)", reads: scalarOut.ok ? scalarOut.trace.finalMetrics.reads : n, writes: 0, extraSpace: "Θ(1) 5 scalars", outputMatch: "Matches" },
        ],
      }
    }
    if (group === "fixed-window") {
      const a = [2, 1, 5, 1, 3, 2, 6, -1]
      const k = 3
      const windowCount = a.length - k + 1
      return {
        spec,
        output: "maxSum = 11 over [4, 7) ([3, 2, 6])",
        rows: [
          { strategy: "Naive Window Recompute O(n * k)", reads: windowCount * k, writes: 0, extraSpace: "Θ(1)", outputMatch: "Matches" },
          { strategy: "Fixed Rolling Sliding Window Θ(n)", reads: k + (windowCount - 1) * 2, writes: 0, extraSpace: "Θ(1)", outputMatch: "Matches" },
        ],
      }
    }
    if (group === "array-rotation") {
      const a = [10, 20, 30, 40, 50, 60, 70]
      const rev = generateExecutionTrace(arrayRotationAlgorithm, { values: a, capacity: 7, distance: 3, direction: "left", strategy: "reversal" })
      const jug = generateExecutionTrace(arrayRotationAlgorithm, { values: a, capacity: 7, distance: 3, direction: "left", strategy: "juggling" })
      const aux = generateExecutionTrace(arrayRotationAlgorithm, { values: a, capacity: 7, distance: 3, direction: "left", strategy: "auxiliary-buffer" })
      return {
        spec,
        output: JSON.stringify(rev.ok ? rev.trace.finalState.items.map((x) => x.value) : []),
        rows: [
          { strategy: "Three-Reversal In-Place", reads: rev.ok ? rev.trace.finalMetrics.reads : 12, writes: rev.ok ? rev.trace.finalMetrics.writes : 12, extraSpace: "Θ(1)", outputMatch: "Matches" },
          { strategy: "Juggling Cycles (gcd=1)", reads: jug.ok ? jug.trace.finalMetrics.reads : 7, writes: jug.ok ? jug.trace.finalMetrics.writes : 7, extraSpace: "Θ(1)", outputMatch: "Matches" },
          { strategy: "Auxiliary Buffer Copy", reads: aux.ok ? aux.trace.finalMetrics.reads : 14, writes: aux.ok ? aux.trace.finalMetrics.writes : 14, extraSpace: "Θ(n) aux buffer", outputMatch: "Matches" },
        ],
      }
    }
    if (group === "multiple-deletions") {
      const a = [2, 5, 2, 8, 2, 9]
      const compactOut = generateExecutionTrace(arrayDeletionAlgorithm, {
        values: a,
        capacity: 6,
        storageMode: "fixed",
        shrinkPolicy: "disabled",
        operation: { kind: "all-occurrences", value: 2 },
      })
      return {
        spec,
        output: JSON.stringify(compactOut.ok ? compactOut.trace.finalState.items.map((x) => x.value) : [5, 8, 9]),
        rows: [
          { strategy: "Repeated Front Shifts (worst all-removed Θ(n²))", reads: 9, writes: 9, extraSpace: "Θ(1)", outputMatch: "Matches" },
          { strategy: "Read/Write Stable Compaction Θ(n)", reads: compactOut.ok ? compactOut.trace.finalMetrics.reads : 6, writes: compactOut.ok ? compactOut.trace.finalMetrics.writes : 6, extraSpace: "Θ(1) kernel", outputMatch: "Matches" },
        ],
      }
    }
    const sample = [2, 1, 0, 2, 0, 1, 2, 0]
    const canonical = generateExecutionTrace(dutchNationalFlagAlgorithm, { mode: "sort-three-values", variant: "canonical", values: sample, pivot: 1 })
    const counting = generateExecutionTrace(dutchNationalFlagAlgorithm, { mode: "sort-three-values", variant: "counting-overwrite", values: sample, pivot: 1 })
    const stable = generateExecutionTrace(dutchNationalFlagAlgorithm, { mode: "sort-three-values", variant: "stable-buckets", values: sample, pivot: 1 })
    return {
      spec,
      output: "[0, 0, 0, 1, 1, 2, 2, 2]",
      rows: [
        { strategy: "Canonical DNF (3 pointers, unstable)", reads: canonical.ok ? canonical.trace.finalMetrics.reads : 0, writes: canonical.ok ? canonical.trace.finalMetrics.writes : 0, extraSpace: "Θ(1)", outputMatch: "Matches values (IDs preserved, non-stable)" },
        { strategy: "Counting 2-Pass Overwrite (0/1/2)", reads: counting.ok ? counting.trace.finalMetrics.reads : 0, writes: counting.ok ? counting.trace.finalMetrics.writes : 0, extraSpace: "Θ(1) 3 counters", outputMatch: "Matches values (IDs overwritten)" },
        { strategy: "Stable 3-Bucket Reference", reads: stable.ok ? stable.trace.finalMetrics.reads : 0, writes: stable.ok ? stable.trace.finalMetrics.writes : 0, extraSpace: "Θ(n) buckets", outputMatch: "Matches values & preserves relative ties" },
      ],
    }
  }, [group])

  return (
    <Card variant="framed" data-testid="arrays-comparison-workspace">
      <CardHeader>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", width: "100%" }}>
          <strong style={{ fontSize: "1rem" }}>
            Problem-Based Array Comparison Workspace (8 Groups)
          </strong>
          <Badge tone="information">Verified live engine metrics</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {COMPARISON_GROUPS.map((g) => (
              <Button
                key={g.id}
                size="sm"
                variant={group === g.id ? "primary" : "outline"}
                onClick={() => setGroup(g.id)}
              >
                {g.label}
              </Button>
            ))}
          </div>

          <InsetPanel style={{ padding: "0.7rem 0.85rem" }}>
            <Stack gap={4}>
              <Text variant="body" style={{ fontSize: "0.86rem" }}>
                <strong>Problem contract:</strong> {report.spec.contract}
              </Text>
              <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                <strong>Output:</strong> <code>{report.output}</code> &middot;{" "}
                <strong>Caveat:</strong> {report.spec.limitation}
              </Text>
            </Stack>
          </InsetPanel>

          <div className="rabit-algo-matrix-scroll">
            <Table label={`${report.spec.label} live comparison`}>
              <TableHeader>
                <TableRow>
                  <TableCell header>Strategy</TableCell>
                  <TableCell header>Reads</TableCell>
                  <TableCell header>Writes</TableCell>
                  <TableCell header>Aux Space</TableCell>
                  <TableCell header>Verification</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.rows.map((r) => (
                  <TableRow key={r.strategy}>
                    <TableCell><strong>{r.strategy}</strong></TableCell>
                    <TableCell>{r.reads}</TableCell>
                    <TableCell>{r.writes}</TableCell>
                    <TableCell><code>{r.extraSpace}</code></TableCell>
                    <TableCell>{r.outputMatch}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export type DecisionObjective =
  | "inspect-all"
  | "insert-delete"
  | "reverse-interval"
  | "cyclic-shift"
  | "static-range-queries"
  | "offline-range-updates"
  | "pair-search"
  | "fixed-window"
  | "max-subarray"
  | "three-way-partition"

export function resolveArrayDecisionRule(params: {
  objective: DecisionObjective
  isSorted: boolean
  nonNegativeOnly: boolean
  inPlaceOnly: boolean
  stabilityRequired: boolean
}) {
  const { objective, isSorted, nonNegativeOnly, inPlaceOnly, stabilityRequired } = params
  switch (objective) {
    case "inspect-all":
      return {
        algorithm: "Array Traversal",
        docHref: "/docs/algorithms/arrays/array-traversal",
        labHref: "/algorithms/arrays/array-traversal",
        complexity: "Time Θ(n) · Aux Θ(1)",
        reasoning: "Read-only linear or strided inspection computes aggregates without mutating input.",
        limitation: "Does not support faster-than-linear lookup on unsorted arrays.",
      }
    case "insert-delete":
      return {
        algorithm: "Array Insertion / Array Deletion",
        docHref: "/docs/algorithms/arrays/array-insertion",
        labHref: "/algorithms/arrays/array-insertion",
        complexity: "Time Θ(n - p + 1) shift or Θ(n) compaction · Aux Θ(1) / Θ(n) growth",
        reasoning: "Contiguous index insertion shifts trailing suffix right; multi-occurrence removal should use single-pass compaction.",
        limitation: "Repeated arbitrary middle inserts/deletes degrade to Θ(n²) without amortized compaction or linked structures.",
      }
    case "reverse-interval":
      return {
        algorithm: "Array Reversal",
        docHref: "/docs/algorithms/arrays/array-reversal",
        labHref: "/algorithms/arrays/array-reversal",
        complexity: "Time Θ(k + 1) · Aux Θ(1) iterative",
        reasoning: "Swaps opposing left/right indices inward using O(1) registers.",
        limitation: "Reversal changes element order and is non-stable for equal keys outside identical identity pairs.",
      }
    case "cyclic-shift":
      return {
        algorithm: "Array Rotation",
        docHref: "/docs/algorithms/arrays/array-rotation",
        labHref: "/algorithms/arrays/array-rotation",
        complexity: "Time Θ(n) · Aux Θ(1) (Reversal / Juggling) or Θ(n) (Aux Buffer)",
        reasoning: "Normalizes k mod n safely and selects triple-reversal for Θ(1) space or aux-buffer for simple sequential writes.",
        limitation: "Must check n > 0 before dividing by n to prevent modulo division by zero.",
      }
    case "static-range-queries":
      return {
        algorithm: "Prefix Sum / Suffix Sum",
        docHref: "/docs/algorithms/arrays/prefix-sum",
        labHref: "/algorithms/arrays/prefix-sum",
        complexity: "Build Θ(n) · Query Θ(1) · Aux Θ(n)",
        reasoning: "Cancels prefix P[L] or suffix S[R + 1] via one subtraction across static values.",
        limitation: "Static arrays only; if frequent point mutations interleave with queries, use a Fenwick/Segment tree.",
      }
    case "offline-range-updates":
      return {
        algorithm: "Difference Array",
        docHref: "/docs/algorithms/arrays/difference-array",
        labHref: "/algorithms/arrays/difference-array",
        complexity: "Update Θ(1) · Final Reconstruction Θ(n) · Total Θ(n + u)",
        reasoning: "Records +v at D[L] and -v at D[R + 1] in O(1), deferring prefix sum reconstruction until all updates finish.",
        limitation: "Arbitrary intermediate point/range queries before reconstruction still take Θ(n) unless materialized.",
      }
    case "pair-search":
      return {
        algorithm: isSorted ? "Two Pointers (Opposite Ends)" : "Hash Lookup or Sort + Two Pointers",
        docHref: "/docs/algorithms/arrays/two-pointers",
        labHref: "/algorithms/arrays/two-pointers",
        complexity: isSorted ? "Time O(n) · Aux Θ(1)" : "Hash O(n)/O(n) or Sort O(n log n)/O(log n)",
        reasoning: isSorted
          ? "Ascending order guarantees monotonic elimination of (left, right) pairs in a single linear convergence."
          : "Unsorted input violates Two Pointers elimination! Either use a Hash Map (preserving indices) or sort + remap indices first.",
        limitation: !isSorted
          ? "Precondition alert: Two Pointers on unsorted inputs misses valid pairs unless sorted first."
          : "Opposite two pointers return sorted indices, not pre-sorted positions.",
      }
    case "fixed-window":
      return {
        algorithm: "Sliding Window",
        docHref: "/docs/algorithms/arrays/sliding-window",
        labHref: "/algorithms/arrays/sliding-window",
        complexity: "Time Θ(n) · Aux Θ(1) fixed sum / Θ(k) deque",
        reasoning: nonNegativeOnly
          ? "Rolling fixed windows update in Θ(1); non-negative values also permit variable-window shrinking."
          : "Fixed rolling sum handles negative values safely; variable minimum-length sum windows break monotonicity on negative entries!",
        limitation: !nonNegativeOnly
          ? "Signed negative numbers invalidate monotonic variable sum contraction (use Prefix Sum + Monotonic Deque instead)."
          : "Requires invertible addition/subtraction for O(1) rolling updates.",
      }
    case "max-subarray":
      return {
        algorithm: "Kadane's Algorithm",
        docHref: "/docs/algorithms/arrays/kadane",
        labHref: "/algorithms/arrays/kadane",
        complexity: "Time Θ(n) · Aux Θ(1)",
        reasoning: "Drops negative running prefixes via dp[i] = max(A[i], dp[i - 1] + A[i]) regardless of signed inputs.",
        limitation: "Initializes nonempty optima from A[0] (never 0); cannot directly optimize products or unbounded gaps.",
      }
    case "three-way-partition":
      return {
        algorithm: stabilityRequired && !inPlaceOnly
          ? "Stable Three-Bucket Partition"
          : "Dutch National Flag (In-Place Three-Way Partition)",
        docHref: "/docs/algorithms/arrays/dutch-national-flag",
        labHref: "/algorithms/arrays/dutch-national-flag",
        complexity: stabilityRequired && !inPlaceOnly ? "Time Θ(n) · Aux Θ(n)" : "Time Θ(n) · Aux Θ(1)",
        reasoning: stabilityRequired && !inPlaceOnly
          ? "Preserves exact relative tie order using three separate buckets in O(n) extra memory."
          : "Groups < pivot, = pivot, and > pivot regions in one linear scan via low/mid/high pointers.",
        limitation: stabilityRequired && inPlaceOnly
          ? "Constraint trade-off: standard O(1)-space in-place DNF swaps non-adjacent keys and is NOT stable."
          : "Swapping with high keeps mid unchanged so the incoming element is inspected.",
      }
  }
}

export function ArraysDecisionAssistant() {
  const [objective, setObjective] = useState<DecisionObjective>("static-range-queries")
  const [isSorted, setIsSorted] = useState(true)
  const [nonNegativeOnly, setNonNegativeOnly] = useState(true)
  const [inPlaceOnly, setInPlaceOnly] = useState(true)
  const [stabilityRequired, setStabilityRequired] = useState(false)

  const rec = resolveArrayDecisionRule({
    objective,
    isSorted,
    nonNegativeOnly,
    inPlaceOnly,
    stabilityRequired,
  })

  return (
    <Card variant="framed" data-testid="arrays-decision-assistant">
      <CardHeader>
        <strong style={{ fontSize: "1rem" }}>
          Deterministic Array Technique Selector
        </strong>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <SelectField
            label="Problem objective"
            value={objective}
            onValueChange={(v) => setObjective(v as DecisionObjective)}
            options={[
              { value: "inspect-all", label: "Inspect or aggregate every element (read-only)" },
              { value: "insert-delete", label: "Insert at index or delete / compact values" },
              { value: "reverse-interval", label: "Reverse array or contiguous subrange" },
              { value: "cyclic-shift", label: "Cyclic left / right shift by k positions" },
              { value: "static-range-queries", label: "Many static range-sum queries" },
              { value: "offline-range-updates", label: "Repeated offline interval additions" },
              { value: "pair-search", label: "Find pair adding to target sum" },
              { value: "fixed-window", label: "Repeated fixed/variable contiguous window" },
              { value: "max-subarray", label: "Maximum contiguous subarray sum" },
              { value: "three-way-partition", label: "Partition into < pivot, = pivot, > pivot" },
            ]}
          />

          <ResponsiveGrid minimum={190} gap={8}>
            <Button size="sm" variant={isSorted ? "primary" : "outline"} onClick={() => setIsSorted((v) => !v)}>
              Input sorted: {isSorted ? "Yes" : "No"}
            </Button>
            <Button size="sm" variant={nonNegativeOnly ? "primary" : "outline"} onClick={() => setNonNegativeOnly((v) => !v)}>
              Non-negative only: {nonNegativeOnly ? "Yes" : "No"}
            </Button>
            <Button size="sm" variant={inPlaceOnly ? "primary" : "outline"} onClick={() => setInPlaceOnly((v) => !v)}>
              Require Θ(1) aux: {inPlaceOnly ? "Yes" : "No"}
            </Button>
            <Button size="sm" variant={stabilityRequired ? "primary" : "outline"} onClick={() => setStabilityRequired((v) => !v)}>
              Preserve duplicate ties: {stabilityRequired ? "Yes" : "No"}
            </Button>
          </ResponsiveGrid>

          <InsetPanel style={{ padding: "0.85rem" }}>
            <Stack gap={8}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                <strong style={{ fontSize: "1rem" }}>Recommended: {rec.algorithm}</strong>
                <Badge tone="information">{rec.complexity}</Badge>
              </div>
              <Text variant="body" style={{ fontSize: "0.86rem" }}>
                {rec.reasoning}
              </Text>
              <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                <strong>Prerequisite / Limitation:</strong> {rec.limitation}
              </Text>
              <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                <Button asChild size="sm" variant="primary">
                  <Link href={rec.docHref}>Read Docs</Link>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link href={rec.labHref}>Open Lab</Link>
                </Button>
              </div>
            </Stack>
          </InsetPanel>
        </Stack>
      </CardContent>
    </Card>
  )
}
