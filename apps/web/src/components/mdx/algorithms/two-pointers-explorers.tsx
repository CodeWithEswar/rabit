"use client"

import { generateExecutionTrace, twoPointersAlgorithm } from "@rabit/algorithm-engine"
import { Badge, Button, Card, InsetPanel, Stack, Text } from "@rabit/ui"
import { useMemo, useState } from "react"

export function PointerPatternExplorer() {
  const [pattern, setPattern] = useState<
    "opposite" | "same" | "two-array" | "floyd"
  >("opposite")

  const details = {
    opposite: {
      title: "Opposite-Direction Convergence",
      invariant: "0 <= left <= right < n",
      examples: "Sorted Pair Sum, 3Sum inner scan, Palindrome, Reversal, Container Water",
      whyLinear: "Each step increments left or decrements right; total moves <= n.",
    },
    same: {
      title: "Same-Direction Read / Write",
      invariant: "0 <= write <= read <= n",
      examples: "Deduplicate Sorted Array, Remove Element, Move Zeroes",
      whyLinear: "read scans forward once; write advances at most once per read step.",
    },
    "two-array": {
      title: "Dual-Sequence Merge & Intersection",
      invariant: "0 <= i <= |A|, 0 <= j <= |B|",
      examples: "Forward / Backward Sorted Merge, Sorted Array Intersection",
      whyLinear: "Every comparison consumes or advances at least one sequence boundary (<= |A| + |B|).",
    },
    floyd: {
      title: "Fast & Slow Pointers (Floyd)",
      invariant: "tortoise += 1 hop, hare += 2 hops mod cycle length L",
      examples: "Cycle Detection, Entry Node Discovery, Cycle Length Measurement",
      whyLinear: "Hare reduces modular gap by 1 per step inside the cycle in O(lambda + mu) time and O(1) space.",
    },
  }[pattern]

  return (
    <Card>
      <div style={{ padding: "0.9rem", display: "grid", gap: "0.7rem" }}>
        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
          <Button
            size="sm"
            variant={pattern === "opposite" ? "primary" : "outline"}
            onClick={() => setPattern("opposite")}
          >
            Opposite-direction
          </Button>
          <Button
            size="sm"
            variant={pattern === "same" ? "primary" : "outline"}
            onClick={() => setPattern("same")}
          >
            Same-direction
          </Button>
          <Button
            size="sm"
            variant={pattern === "two-array" ? "primary" : "outline"}
            onClick={() => setPattern("two-array")}
          >
            Dual-array
          </Button>
          <Button
            size="sm"
            variant={pattern === "floyd" ? "primary" : "outline"}
            onClick={() => setPattern("floyd")}
          >
            Fast &amp; slow
          </Button>
        </div>

        <InsetPanel style={{ padding: "0.75rem" }}>
          <div style={{ display: "grid", gap: "0.3rem" }}>
            <strong>{details.title}</strong>
            <Text variant="body" style={{ fontSize: "0.875rem" }}>
              <strong>Invariant:</strong> <code>{details.invariant}</code>
            </Text>
            <Text variant="body" style={{ fontSize: "0.875rem" }}>
              <strong>Classic tasks:</strong> {details.examples}
            </Text>
            <Text
              variant="body"
              style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}
            >
              <strong>Why O(n):</strong> {details.whyLinear}
            </Text>
          </div>
        </InsetPanel>
      </div>
    </Card>
  )
}

export function PairSumExplorer() {
  const values = useMemo(() => [1, 2, 4, 6, 9, 11, 14], [])
  const [target, setTarget] = useState(13)

  const summary = useMemo(() => {
    const out = generateExecutionTrace(twoPointersAlgorithm, {
      mode: "pair-sum",
      values,
      target,
    })
    if (!out.ok) return null
    return out.trace.finalState.twoPointersState
  }, [target, values])

  return (
    <Card>
      <div style={{ padding: "0.9rem", display: "grid", gap: "0.7rem" }}>
        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
          <strong>Array: [{values.join(", ")}]</strong>
          {[13, 15, 19, 3].map((candidate) => (
            <Button
              key={candidate}
              size="sm"
              variant={target === candidate ? "primary" : "outline"}
              onClick={() => setTarget(candidate)}
            >
              Target = {candidate}
            </Button>
          ))}
        </div>

        {summary && (
          <InsetPanel style={{ padding: "0.7rem" }}>
            <div style={{ display: "grid", gap: "0.3rem" }}>
              <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                <Badge tone={summary.result?.foundMatch ? "success" : "warning"}>
                  {summary.result?.formula}
                </Badge>
                <Badge tone="note">
                  {summary.metrics.comparisons} comparisons (vs {Math.floor((values.length * (values.length - 1)) / 2)} brute-force)
                </Badge>
              </div>
              <Text
                variant="body"
                style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}
              >
                {summary.result?.summary}
              </Text>
            </div>
          </InsetPanel>
        )}
      </div>
    </Card>
  )
}

export function TripletSumExplorer() {
  const [target, setTarget] = useState(0)
  const values = useMemo(() => [-4, -1, -1, 0, 1, 2], [])

  const summary = useMemo(() => {
    const out = generateExecutionTrace(twoPointersAlgorithm, {
      mode: "triplet-sum",
      values,
      target,
      uniqueTriplets: true,
    })
    return out.ok ? out.trace.finalState.twoPointersState : null
  }, [target, values])

  return (
    <Card>
      <div style={{ padding: "0.9rem", display: "grid", gap: "0.65rem" }}>
        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
          <strong>Sorted 3Sum Array: [{values.join(", ")}]</strong>
          {[-2, 0, 2, 10].map((val) => (
            <Button
              key={val}
              size="sm"
              variant={target === val ? "primary" : "outline"}
              onClick={() => setTarget(val)}
            >
              Target = {val}
            </Button>
          ))}
        </div>
        {summary && (
          <InsetPanel style={{ padding: "0.7rem" }}>
            <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
              <Badge tone="information">{summary.result?.formula}</Badge>
              <Badge tone="note">Duplicate skips: {summary.metrics.duplicateSkips}</Badge>
            </div>
          </InsetPanel>
        )}
      </div>
    </Card>
  )
}

export function CompactionExplorer() {
  const [mode, setMode] = useState<"remove-duplicates" | "remove-element" | "move-zeroes">(
    "remove-duplicates",
  )

  const res = useMemo(() => {
    const input =
      mode === "remove-duplicates"
        ? { mode, values: [0, 0, 1, 1, 1, 2, 2, 3, 3, 4] }
        : mode === "remove-element"
          ? { mode, values: [0, 1, 2, 2, 3, 0, 4, 2], removeTargetValue: 2 }
          : { mode, values: [0, 1, 0, 3, 12] }
    const out = generateExecutionTrace(twoPointersAlgorithm, input)
    return out.ok ? out.trace.finalState.twoPointersState : null
  }, [mode])

  return (
    <Card>
      <div style={{ padding: "0.9rem", display: "grid", gap: "0.65rem" }}>
        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
          <Button
            size="sm"
            variant={mode === "remove-duplicates" ? "primary" : "outline"}
            onClick={() => setMode("remove-duplicates")}
          >
            Deduplicate Sorted
          </Button>
          <Button
            size="sm"
            variant={mode === "remove-element" ? "primary" : "outline"}
            onClick={() => setMode("remove-element")}
          >
            Remove Element (2)
          </Button>
          <Button
            size="sm"
            variant={mode === "move-zeroes" ? "primary" : "outline"}
            onClick={() => setMode("move-zeroes")}
          >
            Move Zeroes
          </Button>
        </div>
        {res && (
          <InsetPanel style={{ padding: "0.7rem" }}>
            <div style={{ display: "grid", gap: "0.25rem" }}>
              <Badge tone="success">{res.result?.formula}</Badge>
              <Text
                variant="body"
                style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}
              >
                Retained length k = {res.retainedLength ?? 0} · Writes = {res.metrics.writes} · Swaps = {res.metrics.swaps}
              </Text>
            </div>
          </InsetPanel>
        )}
      </div>
    </Card>
  )
}

export function MergeExplorer() {
  const [dir, setDir] = useState<"forward" | "backward">("backward")
  const out = useMemo(() => {
    const res = generateExecutionTrace(twoPointersAlgorithm, {
      mode: "merge-sorted",
      values: [1, 3, 5, 7],
      arrayB: [2, 4, 6, 8],
      mergeDirection: dir,
    })
    return res.ok ? res.trace.finalState.twoPointersState : null
  }, [dir])

  return (
    <Card>
      <div style={{ padding: "0.9rem", display: "grid", gap: "0.65rem" }}>
        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
          <Button
            size="sm"
            variant={dir === "forward" ? "primary" : "outline"}
            onClick={() => setDir("forward")}
          >
            Forward buffer O(m + n) space
          </Button>
          <Button
            size="sm"
            variant={dir === "backward" ? "primary" : "outline"}
            onClick={() => setDir("backward")}
          >
            Backward in-place O(1) space
          </Button>
        </div>
        {out && (
          <InsetPanel style={{ padding: "0.7rem" }}>
            <Text variant="body" style={{ fontSize: "0.875rem" }}>
              <strong>Result:</strong> <code>{out.result?.formula}</code> ({out.metrics.writes} writes, {out.metrics.comparisons} comparisons)
            </Text>
          </InsetPanel>
        )}
      </div>
    </Card>
  )
}

export function WaterExplorer() {
  const [mode, setMode] = useState<"container-water" | "trapping-rain-water">(
    "container-water",
  )

  const out = useMemo(() => {
    const heights =
      mode === "container-water"
        ? [1, 8, 6, 2, 5, 4, 8, 3, 7]
        : [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]
    const res = generateExecutionTrace(twoPointersAlgorithm, {
      mode,
      values: heights,
    })
    return res.ok ? res.trace.finalState.twoPointersState : null
  }, [mode])

  return (
    <Card>
      <div style={{ padding: "0.9rem", display: "grid", gap: "0.65rem" }}>
        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
          <Button
            size="sm"
            variant={mode === "container-water" ? "primary" : "outline"}
            onClick={() => setMode("container-water")}
          >
            Container With Most Water (49)
          </Button>
          <Button
            size="sm"
            variant={mode === "trapping-rain-water" ? "primary" : "outline"}
            onClick={() => setMode("trapping-rain-water")}
          >
            Trapping Rain Water (6)
          </Button>
        </div>
        {out && (
          <InsetPanel style={{ padding: "0.7rem" }}>
            <div style={{ display: "grid", gap: "0.25rem" }}>
              <Badge tone="success">{out.result?.formula}</Badge>
              <Text
                variant="body"
                style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}
              >
                {out.result?.summary} · Pointer moves = {out.metrics.pointerMovements} · Space = O(1)
              </Text>
            </div>
          </InsetPanel>
        )}
      </div>
    </Card>
  )
}

export function CycleExplorer() {
  const [graphKind, setGraphKind] = useState<"cycle" | "acyclic" | "self">("cycle")

  const out = useMemo(() => {
    const nextIndices =
      graphKind === "cycle"
        ? [1, 2, 3, 4, 5, 2]
        : graphKind === "acyclic"
          ? [1, 2, 3, -1]
          : [0]
    const res = generateExecutionTrace(twoPointersAlgorithm, {
      mode: "cycle-detection",
      nextIndices,
      cycleStartIndex: 0,
    })
    return res.ok ? res.trace.finalState.twoPointersState : null
  }, [graphKind])

  return (
    <Card>
      <div style={{ padding: "0.9rem", display: "grid", gap: "0.65rem" }}>
        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
          <Button
            size="sm"
            variant={graphKind === "cycle" ? "primary" : "outline"}
            onClick={() => setGraphKind("cycle")}
          >
            Loop [1,2,3,4,5,2]
          </Button>
          <Button
            size="sm"
            variant={graphKind === "acyclic" ? "primary" : "outline"}
            onClick={() => setGraphKind("acyclic")}
          >
            Acyclic [1,2,3,-1]
          </Button>
          <Button
            size="sm"
            variant={graphKind === "self" ? "primary" : "outline"}
            onClick={() => setGraphKind("self")}
          >
            Self-loop [0]
          </Button>
        </div>
        {out?.result?.cycleResult && (
          <InsetPanel style={{ padding: "0.7rem" }}>
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              <Badge tone={out.result.cycleResult.hasCycle ? "success" : "note"}>
                hasCycle: {String(out.result.cycleResult.hasCycle)}
              </Badge>
              {out.result.cycleResult.entryIndex !== null && (
                <Badge tone="information">
                  entry = {out.result.cycleResult.entryIndex}
                </Badge>
              )}
              {out.result.cycleResult.cycleLength !== null && (
                <Badge tone="information">
                  length = {out.result.cycleResult.cycleLength}
                </Badge>
              )}
              <Badge tone="note">
                successor hops read = {out.metrics.successorReads}
              </Badge>
            </div>
          </InsetPanel>
        )}
      </div>
    </Card>
  )
}

export function TwoPointersComparisonWorkspace() {
  const [n, setN] = useState(500)
  return (
    <Card>
      <div style={{ padding: "0.9rem", display: "grid", gap: "0.65rem" }}>
        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
          <strong>Brute Force vs Two Pointers Work (n = {n})</strong>
          {[100, 500, 5000].map((size) => (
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
        <Stack gap={8}>
          <InsetPanel style={{ padding: "0.65rem" }}>
            <Text variant="body" style={{ fontSize: "0.875rem" }}>
              <strong>Pair Sum / Container Water:</strong> Brute Force ={" "}
              <code>{Math.floor((n * (n - 1)) / 2).toLocaleString()}</code> pair checks vs
              Two Pointers &le; <code>{n.toLocaleString()}</code> steps (O(n), O(1) space).
            </Text>
          </InsetPanel>
          <InsetPanel style={{ padding: "0.65rem" }}>
            <Text variant="body" style={{ fontSize: "0.875rem" }}>
              <strong>3Sum on Sorted Array:</strong> Brute Force ={" "}
              <code>O(n^3)</code> checks vs Anchored Two Pointers ={" "}
              <code>O(n^2)</code> checks.
            </Text>
          </InsetPanel>
        </Stack>
      </div>
    </Card>
  )
}
