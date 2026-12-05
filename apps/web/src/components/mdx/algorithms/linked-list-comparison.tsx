"use client"

import {
  cycleDetectionAlgorithm,
  findMiddleNodeAlgorithm,
  generateExecutionTrace,
  intersectionOfLinkedListsAlgorithm,
  linkedListDeletionAlgorithm,
  linkedListInsertionAlgorithm,
  linkedListReversalAlgorithm,
  linkedListTraversalAlgorithm,
  mergeSortedLinkedListsAlgorithm,
  removeNthNodeFromEndAlgorithm,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  InsetPanel,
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
import { useEffect, useMemo, useState } from "react"

export interface LinkedListComplexityRow {
  operation: string
  timeBest: string
  timeWorst: string
  auxiliarySpace: string
  notes: string
}

export const LINKED_LIST_COMPLEXITY_ROWS: readonly LinkedListComplexityRow[] = [
  { operation: "Forward / Backward Traversal", timeBest: "Θ(1) bounded", timeWorst: "Θ(n)", auxiliarySpace: "Θ(1)", notes: "0 reference writes; circular topologies require entry-stop guard; backward requires doubly links." },
  { operation: "Head Insertion / Deletion", timeBest: "Θ(1)", timeWorst: "Θ(1)", auxiliarySpace: "Θ(1)", notes: "Single predecessor rewrite at head (plus circular tail wrap update when applicable)." },
  { operation: "Tail Insertion", timeBest: "Θ(1) w/ tail", timeWorst: "Θ(n) w/o tail", auxiliarySpace: "Θ(1)", notes: "Maintained tail pointer enables O(1) append; head-only singly list must scan n-1 links." },
  { operation: "Tail Deletion", timeBest: "Θ(1) doubly", timeWorst: "Θ(n) singly", auxiliarySpace: "Θ(1)", notes: "Singly deletion must find predecessor of tail (scan n-2 steps); doubly uses tail.prev directly." },
  { operation: "Indexed / Value Insert or Delete", timeBest: "Θ(1) k=0", timeWorst: "Θ(n)", auxiliarySpace: "Θ(1)", notes: "Doubly indexed takes min(k, n-1-k) hops; mutation splice itself stays Θ(1) once located." },
  { operation: "All-Occurrence Deletion", timeBest: "Θ(n)", timeWorst: "Θ(n)", auxiliarySpace: "Θ(1)", notes: "Single-pass dummy sentinel handles consecutive head and interior matches cleanly." },
  { operation: "Iterative Reversal", timeBest: "Θ(n)", timeWorst: "Θ(n)", auxiliarySpace: "Θ(1)", notes: "3 scalar pointers (prev, cur, next); 0 node allocations and 0 releases." },
  { operation: "Recursive Singly Reversal", timeBest: "Θ(n)", timeWorst: "Θ(n)", auxiliarySpace: "Θ(n) call stack", notes: "Unwinds link flips from tail back to head using n stack frames." },
  { operation: "Sublist Reversal [start, end)", timeBest: "Θ(start + end)", timeWorst: "Θ(n)", auxiliarySpace: "Θ(1)", notes: "Reverses slice of length end - start and reconnects beforeStart and subTail cleanly." },
  { operation: "Find Middle Node", timeBest: "Θ(1) n<=1", timeWorst: "Θ(n)", auxiliarySpace: "Θ(1)", notes: "Fast (2x) + Slow (1x) finds middle in ~1.5n link reads across one sweep." },
  { operation: "Floyd Cycle Detection & Entry", timeBest: "Θ(μ + λ)", timeWorst: "Θ(μ + λ)", auxiliarySpace: "Θ(1)", notes: "Zero visited maps; Phase 2 aligns seeker@head & slow@meetingNode cleanly at entry." },
  { operation: "Visited NodeId Map Cycle Detection", timeBest: "Θ(μ + λ)", timeWorst: "Θ(μ + λ)", auxiliarySpace: "Θ(n) Set", notes: "Direct first-duplicate entry discovery at the cost of storing up to n NodeIds." },
  { operation: "Cycle Removal", timeBest: "Θ(μ + λ)", timeWorst: "Θ(μ + λ)", auxiliarySpace: "Θ(1)", notes: "Single closing write predecessor.next = null after walking ring from entry." },
  { operation: "Merge Sorted Lists (Iterative)", timeBest: "Θ(min(n, m))", timeWorst: "Θ(n + m)", auxiliarySpace: "Θ(1)", notes: "Rewires existing links cleanly preserving List A <= List B duplicate tie stability." },
  { operation: "Remove Nth Node from End", timeBest: "Θ(n)", timeWorst: "Θ(n)", auxiliarySpace: "Θ(1)", notes: "Dummy sentinel + N+1 fast advance locates target predecessor in one pass." },
  { operation: "Intersection (Pointer Switching)", timeBest: "Θ(p)", timeWorst: "Θ(n + m)", auxiliarySpace: "Θ(1)", notes: "Aligns unequal prefixes p, q by switching across null cleanly onto partner head." },
] as const

export function LinkedListComplexityTable() {
  return (
    <Card variant="framed" data-testid="linked-list-complexity-table">
      <CardHeader>
        <strong style={{ fontSize: "1rem" }}>
          Canonical Linked List Operations &amp; Algorithms Complexity Matrix
        </strong>
      </CardHeader>
      <CardContent>
        <div className="rabit-algo-matrix-scroll">
          <Table label="Validated complexity bounds across all 10 linked list algorithm families">
            <TableHeader>
              <TableRow>
                <TableCell header>Operation / Strategy</TableCell>
                <TableCell header>Best Time</TableCell>
                <TableCell header>Worst Time</TableCell>
                <TableCell header>Auxiliary Space</TableCell>
                <TableCell header>Assumptions &amp; Structural Notes</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {LINKED_LIST_COMPLEXITY_ROWS.map((row) => (
                <TableRow key={row.operation}>
                  <TableCell><strong>{row.operation}</strong></TableCell>
                  <TableCell><code>{row.timeBest}</code></TableCell>
                  <TableCell><code>{row.timeWorst}</code></TableCell>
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

export function LinkedListComplexityExplorer() {
  const [n, setN] = useState(16)
  const [mode, setMode] = useState<"traversal" | "reversal" | "middle" | "floyd">("floyd")

  const liveRun = useMemo(() => {
    const values = Array.from({ length: n }, (_, i) => (i + 1) * 10)
    if (mode === "traversal") {
      const out = generateExecutionTrace(linkedListTraversalAlgorithm, {
        values,
        kind: "singly",
        direction: "forward",
        operation: "visit",
      })
      return out.ok
        ? {
            label: "Linked List Traversal (forward visit)",
            theoreticalReads: `${n} link reads · ${n} value reads`,
            observedLinkReads: out.trace.finalMetrics.referenceReads,
            observedValueReads: out.trace.finalMetrics.valueReads,
            observedWrites: out.trace.finalMetrics.referenceWrites,
            steps: out.trace.events.length,
          }
        : null
    }
    if (mode === "reversal") {
      const out = generateExecutionTrace(linkedListReversalAlgorithm, {
        values,
        kind: "singly",
        mode: "iterative-singly",
      })
      return out.ok
        ? {
            label: "Iterative 3-Pointer Reversal",
            theoreticalReads: `~${n} next reads · ${n} link flips`,
            observedLinkReads: out.trace.finalMetrics.referenceReads,
            observedValueReads: out.trace.finalMetrics.valueReads,
            observedWrites: out.trace.finalMetrics.referenceWrites,
            steps: out.trace.events.length,
          }
        : null
    }
    if (mode === "middle") {
      const out = generateExecutionTrace(findMiddleNodeAlgorithm, {
        values,
        kind: "singly",
        policy: "second",
        strategy: "fast-slow",
      })
      return out.ok
        ? {
            label: "Find Middle Node (Fast 2x + Slow 1x)",
            theoreticalReads: `~${Math.round(1.5 * n)} link reads`,
            observedLinkReads: out.trace.finalMetrics.referenceReads,
            observedValueReads: out.trace.finalMetrics.valueReads,
            observedWrites: out.trace.finalMetrics.referenceWrites,
            steps: out.trace.events.length,
          }
        : null
    }
    const entry = Math.floor(n / 3)
    const out = generateExecutionTrace(cycleDetectionAlgorithm, {
      values,
      kind: "singly",
      cycleEnabled: true,
      cycleEntryIndex: entry,
      strategy: "floyd",
      analysisMode: "complete",
    })
    return out.ok
      ? {
          label: `Floyd Cycle Analysis (μ = ${entry}, λ = ${n - entry})`,
          theoreticalReads: `Θ(μ + λ) = Θ(${n}) link reads · 0 writes`,
          observedLinkReads: out.trace.finalMetrics.referenceReads,
          observedValueReads: out.trace.finalMetrics.valueReads,
          observedWrites: out.trace.finalMetrics.referenceWrites,
          steps: out.trace.events.length,
        }
      : null
  }, [mode, n])

  return (
    <Card variant="framed" data-testid="linked-list-complexity-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.5rem",
            flexWrap: "wrap",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "1rem" }}>
            Predicted Model vs. Observed Engine Metrics
          </strong>
          <Badge tone="information">Verified live kernel trace + theoretical model</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
            {[8, 16, 32, 64].map((size) => (
              <Button
                key={size}
                size="xs"
                variant={n === size ? "primary" : "outline"}
                onClick={() => setN(size)}
              >
                n = {size}
              </Button>
            ))}
          </div>

          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
            {(
              [
                { id: "traversal", label: "Traversal" },
                { id: "reversal", label: "Iterative Reversal" },
                { id: "middle", label: "Find Middle (Fast/Slow)" },
                { id: "floyd", label: "Floyd Cycle Detection" },
              ] as const
            ).map((opt) => (
              <Button
                key={opt.id}
                size="xs"
                variant={mode === opt.id ? "primary" : "ghost"}
                onClick={() => setMode(opt.id)}
              >
                {opt.label}
              </Button>
            ))}
          </div>

          {liveRun && (
            <div className="rabit-algo-stat-grid">
              <div className="rabit-algo-stat-card">
                <span className="rabit-algo-kicker">Theoretical bound</span>
                <strong style={{ fontSize: "0.88rem" }}>{liveRun.theoreticalReads}</strong>
              </div>
              <div className="rabit-algo-stat-card">
                <span className="rabit-algo-kicker">Observed link reads</span>
                <strong>{liveRun.observedLinkReads}</strong>
              </div>
              <div className="rabit-algo-stat-card">
                <span className="rabit-algo-kicker">Observed ref writes</span>
                <strong>{liveRun.observedWrites}</strong>
              </div>
              <div className="rabit-algo-stat-card">
                <span className="rabit-algo-kicker">Trace events</span>
                <strong>{liveRun.steps}</strong>
              </div>
            </div>
          )}

          <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
            Theoretical growth describes operation scaling in node count <code>n</code> cleanly; observed counts come directly from running <code>@rabit/algorithm-engine</code> on a size-<code>{n}</code> fixture.
          </Text>
        </Stack>
      </CardContent>
    </Card>
  )
}

export type LinkedListComparisonScenarioId =
  | "array-vs-list-mutation"
  | "singly-vs-doubly-tail-delete"
  | "iterative-vs-recursive-reversal"
  | "middle-two-pass-vs-fast-slow"
  | "floyd-vs-visited-map"
  | "merge-iterative-vs-recursive"
  | "remove-nth-two-pass-vs-one-pass"
  | "intersection-switching-vs-length-vs-hash"

interface ComparisonSide {
  label: string
  complexity: string
  space: string
  traceSteps: number
  primaryMetricLabel: string
  primaryMetricValue: number
  secondaryMetricLabel: string
  secondaryMetricValue: number
  summary: string
}

interface ComparisonScenarioSpec {
  id: LinkedListComparisonScenarioId
  label: string
  contract: string
  fairnessNote: string
}

export const LINKED_LIST_COMPARISON_SCENARIOS: readonly ComparisonScenarioSpec[] = [
  {
    id: "array-vs-list-mutation",
    label: "Head Insert: Array vs Linked List",
    contract: "Prepend 5 at index 0 onto [10, 20, 30, 40, 50].",
    fairnessNote: "Array prepend shifts all n elements right (Θ(n)); Linked List prepend updates head in Θ(1) leaving existing nodes untouched.",
  },
  {
    id: "singly-vs-doubly-tail-delete",
    label: "Tail Delete: Singly vs Doubly",
    contract: "Delete final node 50 from [10, 20, 30, 40, 50] with tail metadata.",
    fairnessNote: "Singly tail deletion scans from head to discover tail predecessor (Θ(n)); Doubly tail deletion reads tail.prev in Θ(1).",
  },
  {
    id: "iterative-vs-recursive-reversal",
    label: "Reversal: Iterative vs Recursive",
    contract: "Reverse linear [10, 20, 30, 40, 50] -> [50, 40, 30, 20, 10] preserving all NodeIds.",
    fairnessNote: "Iterative runs in Θ(1) extra space; Recursive produces identical links using Θ(n) call-stack frames.",
  },
  {
    id: "middle-two-pass-vs-fast-slow",
    label: "Middle Node: Two-Pass vs Fast-Slow",
    contract: "Locate upper-middle N4 (40) on [10, 20, 30, 40, 50, 60].",
    fairnessNote: "Both perform ~1.5n link reads and return N4 under second-middle policy; Fast-Slow traverses once vs Two-Pass length counting.",
  },
  {
    id: "floyd-vs-visited-map",
    label: "Cycle Detection: Floyd vs Visited Map",
    contract: "Locate cycle entry N3 (μ=2, λ=3) on lasso [10, 20, 30, 40, 50].",
    fairnessNote: "Visited Map identifies N3 on first revisit in Θ(n) extra space; Floyd finds entry via Phase 1 + Phase 2 in Θ(1) extra space.",
  },
  {
    id: "merge-iterative-vs-recursive",
    label: "Merge Sorted: Iterative vs Recursive",
    contract: "Merge A [1, 3, 3, 5] and B [1, 3, 4] preserving A <= B stability.",
    fairnessNote: "Both reuse existing nodes with 0 allocations; Iterative takes Θ(1) workspace vs Recursive's Θ(n + m) call frames.",
  },
  {
    id: "remove-nth-two-pass-vs-one-pass",
    label: "Remove Nth: Two-Pass vs Fixed-Gap",
    contract: "Remove N = 2 from end on [10, 20, 30, 40, 50] -> [10, 20, 30, 50].",
    fairnessNote: "Both release N4 with 0 leftover shifts; One-Pass keeps N+1 spacing via dummy sentinel without computing length first.",
  },
  {
    id: "intersection-switching-vs-length-vs-hash",
    label: "Intersection: Switching vs Length Align vs Hash",
    contract: "Find shared C1 on Y-lists A[4,1]+C[8,9] and B[5,6,1]+C[8,9].",
    fairnessNote: "Switching and Length Alignment use Θ(1) space; Hash Set uses Θ(m) NodeId storage to check B directly.",
  },
] as const

export function LinkedListComparisonWorkspace() {
  const [scenario, setScenario] = useState<LinkedListComparisonScenarioId>("floyd-vs-visited-map")
  const [progressRatio, setProgressRatio] = useState(1)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setProgressRatio((prev) => {
        if (prev >= 1) {
          setPlaying(false)
          return 1
        }
        return Math.min(1, Number((prev + 0.125).toFixed(3)))
      })
    }, 320)
    return () => window.clearInterval(timer)
  }, [playing])

  const comparison = useMemo<{
    left: ComparisonSide
    right: ComparisonSide
  }>(() => {
    const run = (algo: Parameters<typeof generateExecutionTrace>[0], input: Record<string, unknown>, variant?: string) =>
      generateExecutionTrace(algo, input, variant ? { variant } : undefined)

    if (scenario === "array-vs-list-mutation") {
      const ins = run(linkedListInsertionAlgorithm, {
        values: [10, 20, 30, 40, 50],
        kind: "singly",
        mode: "head",
        insertValue: 5,
      })
      const trav = run(linkedListTraversalAlgorithm, {
        values: [10, 20, 30, 40, 50],
        kind: "singly",
        direction: "forward",
        operation: "visit",
      })
      const m1 = ins.ok ? ins.trace.finalMetrics : null
      const m2 = trav.ok ? trav.trace.finalMetrics : null
      return {
        left: {
          label: "Singly Linked List (Head Insert)",
          complexity: "Time Θ(1)",
          space: "Θ(1) aux + 1 node alloc",
          traceSteps: ins.ok ? ins.trace.events.length : 0,
          primaryMetricLabel: "Link reads",
          primaryMetricValue: m1?.referenceReads ?? 0,
          secondaryMetricLabel: "Ref writes",
          secondaryMetricValue: m1?.referenceWrites ?? 1,
          summary: "Updates head = newNode immediately without touching trailing N1..N5.",
        },
        right: {
          label: "Contiguous Scan Baseline (Shift Equivalence)",
          complexity: "Time Θ(n)",
          space: "Θ(1) aux (n element shifts)",
          traceSteps: trav.ok ? trav.trace.events.length : 0,
          primaryMetricLabel: "Elements visited/shifted",
          primaryMetricValue: m2?.visitedElements ?? 5,
          secondaryMetricLabel: "Shifts needed in array",
          secondaryMetricValue: 5,
          summary: "Contiguous buffers must shift all 5 existing slots right before writing index 0.",
        },
      }
    }

    if (scenario === "singly-vs-doubly-tail-delete") {
      const singly = run(linkedListDeletionAlgorithm, {
        values: [10, 20, 30, 40, 50],
        kind: "singly",
        mode: "tail",
      })
      const doubly = run(linkedListDeletionAlgorithm, {
        values: [10, 20, 30, 40, 50],
        kind: "doubly",
        mode: "tail",
      })
      return {
        left: {
          label: "Singly Tail Deletion",
          complexity: "Time Θ(n)",
          space: "Θ(1)",
          traceSteps: singly.ok ? singly.trace.events.length : 0,
          primaryMetricLabel: "Link reads",
          primaryMetricValue: singly.ok ? singly.trace.finalMetrics.referenceReads : 0,
          secondaryMetricLabel: "Node lookups",
          secondaryMetricValue: singly.ok ? singly.trace.finalMetrics.nodeLookups : 0,
          summary: "Walks N1 → N2 → N3 → N4 from head to locate tail predecessor N4.",
        },
        right: {
          label: "Doubly Tail Deletion",
          complexity: "Time Θ(1)",
          space: "Θ(1)",
          traceSteps: doubly.ok ? doubly.trace.events.length : 0,
          primaryMetricLabel: "Link reads",
          primaryMetricValue: doubly.ok ? doubly.trace.finalMetrics.referenceReads : 0,
          secondaryMetricLabel: "Node lookups",
          secondaryMetricValue: doubly.ok ? doubly.trace.finalMetrics.nodeLookups : 0,
          summary: "Reads tail.prev = N4 directly and clears N4.next = null in constant time.",
        },
      }
    }

    if (scenario === "iterative-vs-recursive-reversal") {
      const iter = run(linkedListReversalAlgorithm, {
        values: [10, 20, 30, 40, 50],
        kind: "singly",
        mode: "iterative-singly",
      })
      const rec = run(linkedListReversalAlgorithm, {
        values: [10, 20, 30, 40, 50],
        kind: "singly",
        mode: "recursive-singly",
      }, "recursive-singly")
      return {
        left: {
          label: "Iterative 3-Pointer Reversal",
          complexity: "Time Θ(n)",
          space: "Θ(1) auxiliary",
          traceSteps: iter.ok ? iter.trace.events.length : 0,
          primaryMetricLabel: "Ref writes",
          primaryMetricValue: iter.ok ? iter.trace.finalMetrics.referenceWrites : 0,
          secondaryMetricLabel: "Allocations",
          secondaryMetricValue: iter.ok ? iter.trace.finalMetrics.nodeAllocations : 0,
          summary: "Uses prev, cur, next scalars only — safe for unbounded chain sizes.",
        },
        right: {
          label: "Recursive Call-Stack Reversal",
          complexity: "Time Θ(n)",
          space: "Θ(n) call stack frames",
          traceSteps: rec.ok ? rec.trace.events.length : 0,
          primaryMetricLabel: "Ref writes",
          primaryMetricValue: rec.ok ? rec.trace.finalMetrics.referenceWrites : 0,
          secondaryMetricLabel: "Call frames depth",
          secondaryMetricValue: 5,
          summary: "Unwinds link flips from tail back toward head holding n active frames.",
        },
      }
    }

    if (scenario === "middle-two-pass-vs-fast-slow") {
      const twoPass = run(findMiddleNodeAlgorithm, {
        values: [10, 20, 30, 40, 50, 60],
        kind: "singly",
        policy: "second",
        strategy: "two-pass",
      }, "two-pass")
      const fastSlow = run(findMiddleNodeAlgorithm, {
        values: [10, 20, 30, 40, 50, 60],
        kind: "singly",
        policy: "second",
        strategy: "fast-slow",
      }, "fast-slow")
      return {
        left: {
          label: "Two-Pass Length Counting",
          complexity: "Time Θ(n)",
          space: "Θ(1)",
          traceSteps: twoPass.ok ? twoPass.trace.events.length : 0,
          primaryMetricLabel: "Link reads",
          primaryMetricValue: twoPass.ok ? twoPass.trace.finalMetrics.referenceReads : 0,
          secondaryMetricLabel: "Passes",
          secondaryMetricValue: 2,
          summary: "Pass 1 measures n = 6; Pass 2 walks floor(6/2) = 3 links to N4 (40).",
        },
        right: {
          label: "One-Pass Fast (2x) & Slow (1x)",
          complexity: "Time Θ(n)",
          space: "Θ(1)",
          traceSteps: fastSlow.ok ? fastSlow.trace.events.length : 0,
          primaryMetricLabel: "Link reads",
          primaryMetricValue: fastSlow.ok ? fastSlow.trace.finalMetrics.referenceReads : 0,
          secondaryMetricLabel: "Passes",
          secondaryMetricValue: 1,
          summary: "Advances slow +1 and fast +2 concurrently, settling N4 in a single sweep.",
        },
      }
    }

    if (scenario === "floyd-vs-visited-map") {
      const floyd = run(cycleDetectionAlgorithm, {
        values: [10, 20, 30, 40, 50],
        kind: "singly",
        cycleEnabled: true,
        cycleEntryIndex: 2,
        strategy: "floyd",
        analysisMode: "complete",
      }, "floyd")
      const visited = run(cycleDetectionAlgorithm, {
        values: [10, 20, 30, 40, 50],
        kind: "singly",
        cycleEnabled: true,
        cycleEntryIndex: 2,
        strategy: "visited-set",
        analysisMode: "complete",
      }, "visited-set")
      return {
        left: {
          label: "Floyd's Tortoise & Hare",
          complexity: "Time Θ(μ + λ)",
          space: "Θ(1) extra pointers",
          traceSteps: floyd.ok ? floyd.trace.events.length : 0,
          primaryMetricLabel: "Link reads",
          primaryMetricValue: floyd.ok ? floyd.trace.finalMetrics.referenceReads : 0,
          secondaryMetricLabel: "Aux nodes stored",
          secondaryMetricValue: 0,
          summary: "Phase 1 meets at N4; Phase 2 converges seeker@head & slow@N4 cleanly at entry N3.",
        },
        right: {
          label: "Visited NodeId Set",
          complexity: "Time Θ(μ + λ)",
          space: "Θ(μ + λ) Hash Set",
          traceSteps: visited.ok ? visited.trace.events.length : 0,
          primaryMetricLabel: "Link reads",
          primaryMetricValue: visited.ok ? visited.trace.finalMetrics.referenceReads : 0,
          secondaryMetricLabel: "Aux NodeIds stored",
          secondaryMetricValue: 5,
          summary: "Records each NodeId once; detects N3 immediately upon N5.next revisit.",
        },
      }
    }

    if (scenario === "merge-iterative-vs-recursive") {
      const iter = run(mergeSortedLinkedListsAlgorithm, {
        valuesA: [1, 3, 3, 5],
        valuesB: [1, 3, 4],
        strategy: "iterative",
      }, "iterative")
      const rec = run(mergeSortedLinkedListsAlgorithm, {
        valuesA: [1, 3, 3, 5],
        valuesB: [1, 3, 4],
        strategy: "recursive",
      }, "recursive")
      return {
        left: {
          label: "Iterative Dummy Sentinel Merge",
          complexity: "Time Θ(n + m)",
          space: "Θ(1) auxiliary",
          traceSteps: iter.ok ? iter.trace.events.length : 0,
          primaryMetricLabel: "Value comparisons",
          primaryMetricValue: iter.ok ? iter.trace.finalMetrics.comparisons : 0,
          secondaryMetricLabel: "Node allocations",
          secondaryMetricValue: iter.ok ? iter.trace.finalMetrics.nodeAllocations : 0,
          summary: "Rewires existing chains with 0 extra heap nodes and constant workspace.",
        },
        right: {
          label: "Recursive Merge",
          complexity: "Time Θ(n + m)",
          space: "Θ(n + m) call stack",
          traceSteps: rec.ok ? rec.trace.events.length : 0,
          primaryMetricLabel: "Value comparisons",
          primaryMetricValue: rec.ok ? rec.trace.finalMetrics.comparisons : 0,
          secondaryMetricLabel: "Call frames depth",
          secondaryMetricValue: 7,
          summary: "Identical comparisons and stability, trading recursive call frames for conciseness.",
        },
      }
    }

    if (scenario === "remove-nth-two-pass-vs-one-pass") {
      const twoPass = run(removeNthNodeFromEndAlgorithm, {
        values: [10, 20, 30, 40, 50],
        requestedN: 2,
        strategy: "two-pass",
      }, "two-pass")
      const onePass = run(removeNthNodeFromEndAlgorithm, {
        values: [10, 20, 30, 40, 50],
        requestedN: 2,
        strategy: "one-pass",
      }, "one-pass")
      return {
        left: {
          label: "Two-Pass Length Count (L - N)",
          complexity: "Time Θ(L)",
          space: "Θ(1)",
          traceSteps: twoPass.ok ? twoPass.trace.events.length : 0,
          primaryMetricLabel: "Link reads",
          primaryMetricValue: twoPass.ok ? twoPass.trace.finalMetrics.referenceReads : 0,
          secondaryMetricLabel: "Releases",
          secondaryMetricValue: twoPass.ok ? twoPass.trace.finalMetrics.nodeReleases : 0,
          summary: "Measures L = 5 in pass 1, then steps 3 hops to predecessor N3.",
        },
        right: {
          label: "One-Pass Fixed-Gap (N + 1)",
          complexity: "Time Θ(L)",
          space: "Θ(1)",
          traceSteps: onePass.ok ? onePass.trace.events.length : 0,
          primaryMetricLabel: "Link reads",
          primaryMetricValue: onePass.ok ? onePass.trace.finalMetrics.referenceReads : 0,
          secondaryMetricLabel: "Releases",
          secondaryMetricValue: onePass.ok ? onePass.trace.finalMetrics.nodeReleases : 0,
          summary: "Maintains N + 1 distance from dummy sentinel so slow lands squarely at N3.",
        },
      }
    }

    // intersection-switching-vs-length-vs-hash
    const sw = run(intersectionOfLinkedListsAlgorithm, {
      prefixA: [4, 1],
      prefixB: [5, 6, 1],
      sharedSuffix: [8, 9],
      strategy: "pointer-switching",
    }, "pointer-switching")
    const lenAlign = run(intersectionOfLinkedListsAlgorithm, {
      prefixA: [4, 1],
      prefixB: [5, 6, 1],
      sharedSuffix: [8, 9],
      strategy: "length-alignment",
    }, "length-alignment")
    return {
      left: {
        label: "Pointer Switching",
        complexity: "Time Θ(L_A + L_B)",
        space: "Θ(1)",
        traceSteps: sw.ok ? sw.trace.events.length : 0,
        primaryMetricLabel: "Link reads",
        primaryMetricValue: sw.ok ? sw.trace.finalMetrics.referenceReads : 0,
        secondaryMetricLabel: "Pointer switches",
        secondaryMetricValue: 2,
        summary: "Walks A + null + B alongside B + null + A so shared suffix C1 aligns automatically.",
      },
      right: {
        label: "Length Alignment (vs Hash Set Θ(n))",
        complexity: "Time Θ(L_A + L_B)",
        space: "Θ(1) (Hash uses Θ(m))",
        traceSteps: lenAlign.ok ? lenAlign.trace.events.length : 0,
        primaryMetricLabel: "Link reads",
        primaryMetricValue: lenAlign.ok ? lenAlign.trace.finalMetrics.referenceReads : 0,
        secondaryMetricLabel: "Pre-advance steps",
        secondaryMetricValue: 1,
        summary: "Measures lengths (4 vs 5), advances B +1 step, and locks both cursors in stride.",
      },
    }
  }, [scenario])

  const activeSpec = LINKED_LIST_COMPARISON_SCENARIOS.find((s) => s.id === scenario)!

  return (
    <Card variant="framed" data-testid="linked-list-comparison-workspace">
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "1rem" }}>
            Fair Side-by-Side Comparison Workspace
          </strong>
          <Badge tone="information">Independent traces · Synchronized playback</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
            {LINKED_LIST_COMPARISON_SCENARIOS.map((item) => (
              <Button
                key={item.id}
                size="xs"
                variant={scenario === item.id ? "primary" : "outline"}
                onClick={() => {
                  setScenario(item.id)
                  setPlaying(false)
                  setProgressRatio(1)
                }}
              >
                {item.label}
              </Button>
            ))}
          </div>

          <InsetPanel style={{ padding: "0.75rem" }}>
            <Stack gap={4}>
              <Text variant="small" style={{ margin: 0 }}>
                <strong>Shared Contract:</strong> {activeSpec.contract}
              </Text>
              <Text variant="caption" style={{ margin: 0, color: "var(--text-secondary)" }}>
                <strong>Fairness guarantee:</strong> {activeSpec.fairnessNote}
              </Text>
            </Stack>
          </InsetPanel>

          <div
            style={{
              display: "flex",
              gap: "0.45rem",
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <Button
              size="xs"
              variant="outline"
              onClick={() => {
                setPlaying(false)
                setProgressRatio(0)
              }}
            >
              Reset both (0%)
            </Button>
            <Button
              size="xs"
              variant="outline"
              onClick={() => {
                setPlaying(false)
                setProgressRatio((p) => Math.min(1, Number((p + 0.25).toFixed(2))))
              }}
            >
              Step +25%
            </Button>
            <Button
              size="xs"
              variant="primary"
              onClick={() => {
                if (progressRatio >= 1) setProgressRatio(0)
                setPlaying((v) => !v)
              }}
            >
              {playing ? "Pause synced" : "Play synced"}
            </Button>
            <Badge tone="note">Sync progress: {Math.round(progressRatio * 100)}%</Badge>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "0.75rem",
            }}
          >
            {[comparison.left, comparison.right].map((side) => {
              const shownSteps = Math.round(side.traceSteps * progressRatio)
              const shownPrimary = Math.round(side.primaryMetricValue * progressRatio)
              return (
                <Card key={side.label} variant="framed">
                  <CardContent style={{ padding: "0.9rem" }}>
                    <Stack gap={8}>
                      <strong style={{ fontSize: "0.96rem" }}>{side.label}</strong>
                      <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                        <Badge tone="note">{side.complexity}</Badge>
                        <Badge tone="note">{side.space}</Badge>
                      </div>
                      <div className="rabit-algo-stat-grid">
                        <div className="rabit-algo-stat-card">
                          <span className="rabit-algo-kicker">Steps completed</span>
                          <strong>
                            {shownSteps} / {side.traceSteps}
                          </strong>
                        </div>
                        <div className="rabit-algo-stat-card">
                          <span className="rabit-algo-kicker">{side.primaryMetricLabel}</span>
                          <strong>{shownPrimary}</strong>
                        </div>
                        <div className="rabit-algo-stat-card">
                          <span className="rabit-algo-kicker">{side.secondaryMetricLabel}</span>
                          <strong>{side.secondaryMetricValue}</strong>
                        </div>
                      </div>
                      <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                        {side.summary}
                      </Text>
                    </Stack>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export type LinkedListWorkload =
  | "random-access"
  | "head-queue-stack"
  | "known-node-splice-lru"
  | "round-robin-cycle"
  | "both-ends-deque"

export interface LinkedListDecisionResult {
  recommendation: string
  complexitySummary: string
  reasoning: string
  caution: string
  docHref: string
}

export function resolveLinkedListDecisionRule(options: {
  workload: LinkedListWorkload
  needBackward: boolean
  tightMemoryBudget: boolean
  cacheCritical: boolean
}): LinkedListDecisionResult {
  const { workload, needBackward, tightMemoryBudget, cacheCritical } = options

  if (workload === "random-access" || (cacheCritical && workload !== "known-node-splice-lru")) {
    return {
      recommendation: "Contiguous Dynamic Array (or Ring Buffer)",
      complexitySummary: "Index Lookup O(1) · Compact 4B/slot · High Cache Locality",
      reasoning:
        "Indexed lookups and cache-sensitive sequential scans gain large hardware prefetch advantages from contiguous memory without pointer fields or heap padding.",
      caution: "Middle insertions/deletions incur Θ(n - p) element shifts; pushBack amortizes O(1) with occasional resize spikes.",
      docHref: "/docs/algorithms/arrays",
    }
  }

  if (workload === "round-robin-cycle") {
    return {
      recommendation: needBackward ? "Circular Doubly Linked List" : "Circular Singly Linked List",
      complexitySummary: "Cursor advance Θ(1) · Zero null wrap checks",
      reasoning:
        "Intentional ring closure tail.next === head lets round-robin schedulers cycle seamlessly from the final slot back to head without boundary re-initialization.",
      caution: "Never execute null-terminated linear loops on circular chains; enforce entry-stop or step limits.",
      docHref: "/docs/algorithms/linked-lists/circular-linked-list",
    }
  }

  if (workload === "known-node-splice-lru" || workload === "both-ends-deque" || needBackward) {
    return {
      recommendation: "Doubly Linked List (Head + Tail Sentinels)",
      complexitySummary: "Head/Tail & Known-Node Remove Θ(1) · Backward Scan Θ(1)/hop",
      reasoning:
        "Reciprocal prev and next references unlock O(1) eviction given a node reference (such as LRU Cache), O(1) tail deletion, and symmetric backward walks.",
      caution: tightMemoryBudget
        ? "Memory warning: tight budget flag active — each node stores two pointers (e.g. 24B/node vs 16B singly or 4B array) plus 4 pointer writes per splice."
        : "Maintains extra pointer symmetry invariants (A.next = B <=> B.prev = A) on every mutation.",
      docHref: "/docs/algorithms/linked-lists/doubly-linked-list",
    }
  }

  return {
    recommendation: "Singly Linked List (Head + Maintained Tail)",
    complexitySummary: "Head Insert/Delete Θ(1) · Tail Append Θ(1) · 1 Pointer/Node",
    reasoning:
      "Ideal when operating mostly at head (LIFO Stack) or appending at tail while dequeuing at head (FIFO Queue) under lower per-node pointer overhead than doubly lists.",
    caution: "Tail deletion remains Θ(n) because discovering the tail predecessor requires scanning from head; cannot traverse backward natively.",
    docHref: "/docs/algorithms/linked-lists/singly-linked-list",
  }
}

export function LinkedListDecisionExplorer() {
  const [workload, setWorkload] = useState<LinkedListWorkload>("head-queue-stack")
  const [needBackward, setNeedBackward] = useState(false)
  const [tightMemoryBudget, setTightMemoryBudget] = useState(false)
  const [cacheCritical, setCacheCritical] = useState(false)

  const result = useMemo(
    () =>
      resolveLinkedListDecisionRule({
        workload,
        needBackward,
        tightMemoryBudget,
        cacheCritical,
      }),
    [cacheCritical, needBackward, tightMemoryBudget, workload],
  )

  return (
    <Card variant="framed" data-testid="linked-list-decision-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "1rem" }}>
            Deterministic Linked List vs. Array Selector
          </strong>
          <Badge tone="note">Rule-backed constraint solver</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <SelectField
            label="Primary access & mutation workload"
            value={workload}
            onValueChange={(v) => setWorkload(v as LinkedListWorkload)}
            options={[
              { value: "random-access", label: "Frequent O(1) A[k] index lookups or binary search" },
              { value: "head-queue-stack", label: "FIFO Queue / LIFO Stack (head prepend & tail append)" },
              { value: "known-node-splice-lru", label: "O(1) arbitrary node detach / LRU Cache promotion" },
              { value: "round-robin-cycle", label: "Round-robin cyclic turn buffer without linear ends" },
              { value: "both-ends-deque", label: "Deque pushing & popping from BOTH head and tail" },
            ]}
          />

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
            <Button
              size="xs"
              variant={needBackward ? "primary" : "outline"}
              onClick={() => setNeedBackward((v) => !v)}
            >
              Backward / prev walk needed: {needBackward ? "Yes" : "No"}
            </Button>
            <Button
              size="xs"
              variant={tightMemoryBudget ? "primary" : "outline"}
              onClick={() => setTightMemoryBudget((v) => !v)}
            >
              Tight per-node RAM limit: {tightMemoryBudget ? "Yes" : "No"}
            </Button>
            <Button
              size="xs"
              variant={cacheCritical ? "primary" : "outline"}
              onClick={() => setCacheCritical((v) => !v)}
            >
              CPU L1 cache critical: {cacheCritical ? "Yes" : "No"}
            </Button>
          </div>

          <InsetPanel style={{ padding: "0.85rem" }}>
            <Stack gap={8}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.5rem",
                }}
              >
                <strong style={{ fontSize: "1rem" }}>Recommended: {result.recommendation}</strong>
                <Badge tone="information">{result.complexitySummary}</Badge>
              </div>
              <Text variant="small" style={{ margin: 0 }}>
                {result.reasoning}
              </Text>
              <Text variant="caption" style={{ margin: 0, color: "var(--text-secondary)" }}>
                <strong>Trade-off / Caution:</strong> {result.caution}
              </Text>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <Button asChild size="xs" variant="primary">
                  <Link href={result.docHref}>Read guide</Link>
                </Button>
                <Button asChild size="xs" variant="outline">
                  <Link href="/docs/algorithms/linked-lists/comparison">Open benchmarks</Link>
                </Button>
              </div>
            </Stack>
          </InsetPanel>
        </Stack>
      </CardContent>
    </Card>
  )
}
