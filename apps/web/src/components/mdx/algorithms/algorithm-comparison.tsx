"use client"

import {
  buildAlgorithmDocMappings,
  generateExecutionTrace,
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
import {
  buildAlgorithmInputForDoc,
  getDocsAlgorithmRegistry,
  resolveValidatedAlgorithm,
} from "./helpers"

export function AlgorithmComparison({
  algorithms,
  preset = "nearly-sorted",
}: {
  algorithms: readonly string[]
  preset?: string
}) {
  if (algorithms.length < 2) {
    throw new Error("AlgorithmComparison requires at least 2 algorithm IDs.")
  }

  const rows = useMemo(() => {
    return algorithms.map((algorithmId) => {
      const def = resolveValidatedAlgorithm({ algorithmId, preset })
      const input = buildAlgorithmInputForDoc(def, preset)
      const outcome = generateExecutionTrace(def, input, {
        limits: { maxTraceEvents: 8000 },
      })
      if (!outcome.ok) {
        throw new Error(
          `AlgorithmComparison failed for "${algorithmId}" (${preset}): ${outcome.message}`,
        )
      }
      return {
        id: def.id,
        name: def.name,
        values: input.values as number[],
        metrics: outcome.trace.finalMetrics,
        stable: def.complexity.stable,
        auxSpace: def.complexity.auxiliarySpace,
      }
    })
  }, [algorithms, preset])

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.98rem" }}>
            Canonical Head-to-Head Comparison (preset: {preset})
          </strong>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            {rows.length} algorithms
          </Text>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rabit-algo-matrix-scroll">
          <Table label="Live sorting algorithm metric comparison" className="rabit-algo-matrix-table">
            <TableHeader>
              <TableRow>
                <TableCell header>Algorithm</TableCell>
                <TableCell header>Cmp</TableCell>
                <TableCell header>Swaps</TableCell>
                <TableCell header>Shifts</TableCell>
                <TableCell header>Main Writes</TableCell>
                <TableCell header>Aux Writes</TableCell>
                <TableCell header>Passes</TableCell>
                <TableCell header>Stable / Aux</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <strong>{r.name}</strong>
                  </TableCell>
                  <TableCell>{r.metrics.comparisons}</TableCell>
                  <TableCell>{r.metrics.swaps}</TableCell>
                  <TableCell>{r.metrics.shifts}</TableCell>
                  <TableCell>{r.metrics.writes}</TableCell>
                  <TableCell>{r.metrics.auxiliaryWrites}</TableCell>
                  <TableCell>{r.metrics.passes || "—"}</TableCell>
                  <TableCell>
                    {r.stable ? "Stable" : "Unstable"} · {r.auxSpace}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <Text variant="caption" as="p" style={{ margin: "0.55rem 0 0", color: "var(--text-secondary)" }}>
          Executed directly from registered TypeScript engines on identical deterministic array inputs.
        </Text>
      </CardContent>
    </Card>
  )
}

export function SortingComparisonTable() {
  const [stabilityFilter, setStabilityFilter] = useState<"all" | "stable" | "unstable">("all")
  const [spaceFilter, setSpaceFilter] = useState<"all" | "in-place" | "out-of-place">("all")
  const [modelFilter, setModelFilter] = useState<"all" | "comparison" | "non-comparison">("all")

  const allEntries = useMemo(() => {
    const registry = getDocsAlgorithmRegistry()
    return buildAlgorithmDocMappings(registry, "sorting").map((m) => {
      const def = registry.getProduction(m.algorithmId)!
      return {
        ...m,
        complexity: def.complexity,
      }
    })
  }, [])

  const filtered = useMemo(() => {
    return allEntries.filter((item) => {
      if (stabilityFilter === "stable" && !item.stable) return false
      if (stabilityFilter === "unstable" && item.stable) return false
      if (spaceFilter === "in-place" && !item.inPlace) return false
      if (spaceFilter === "out-of-place" && item.inPlace) return false
      if (modelFilter === "comparison" && !item.comparisonBased) return false
      if (modelFilter === "non-comparison" && item.comparisonBased) return false
      return true
    })
  }, [allEntries, stabilityFilter, spaceFilter, modelFilter])

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "1rem" }}>
            Registry-Derived Sorting Comparison Matrix ({filtered.length} / {allEntries.length})
          </strong>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <ResponsiveGrid minimum={165} gap={8}>
            <SelectField
              label="Stability filter"
              value={stabilityFilter}
              onValueChange={(next) => setStabilityFilter(next as "all" | "stable" | "unstable")}
              options={[
                { value: "all", label: "Stability: All" },
                { value: "stable", label: "Stable only" },
                { value: "unstable", label: "Unstable only" },
              ]}
            />
            <SelectField
              label="Space filter"
              value={spaceFilter}
              onValueChange={(next) => setSpaceFilter(next as "all" | "in-place" | "out-of-place")}
              options={[
                { value: "all", label: "Space: All" },
                { value: "in-place", label: "In-place O(1)/stack" },
                { value: "out-of-place", label: "Auxiliary buffer" },
              ]}
            />
            <SelectField
              label="Model filter"
              value={modelFilter}
              onValueChange={(next) => setModelFilter(next as "all" | "comparison" | "non-comparison")}
              options={[
                { value: "all", label: "Model: All" },
                { value: "comparison", label: "Comparison-based" },
                { value: "non-comparison", label: "Non-comparison / Hybrid" },
              ]}
            />
          </ResponsiveGrid>

          <div className="rabit-algo-matrix-scroll">
            <Table label="All 12 sorting algorithms comparison matrix" className="rabit-algo-matrix-table">
              <TableHeader>
                <TableRow>
                  <TableCell header>Algorithm</TableCell>
                  <TableCell header>Strategy</TableCell>
                  <TableCell header>Best</TableCell>
                  <TableCell header>Average</TableCell>
                  <TableCell header>Worst</TableCell>
                  <TableCell header>Aux Space</TableCell>
                  <TableCell header>Stable</TableCell>
                  <TableCell header>In-place</TableCell>
                  <TableCell header>Adaptive</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow key={item.algorithmId}>
                    <TableCell>
                      <Link href={item.documentationPath}>
                        <strong>{item.name}</strong>
                      </Link>
                    </TableCell>
                    <TableCell>{item.strategy}</TableCell>
                    <TableCell>{item.complexity.bestTime}</TableCell>
                    <TableCell>{item.complexity.averageTime}</TableCell>
                    <TableCell>{item.complexity.worstTime}</TableCell>
                    <TableCell>{item.complexity.auxiliarySpace}</TableCell>
                    <TableCell>{item.stable ? "Yes" : "No"}</TableCell>
                    <TableCell>{item.inPlace ? "Yes" : "No"}</TableCell>
                    <TableCell>{item.adaptive ? "Yes" : "No"}</TableCell>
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

export function SortingDirectory() {
  const entries = useMemo(() => {
    const registry = getDocsAlgorithmRegistry()
    return buildAlgorithmDocMappings(registry, "sorting").map((m) => ({
      ...m,
      def: registry.getProduction(m.algorithmId)!,
    }))
  }, [])

  return (
    <div style={{ marginBlock: "1rem" }}>
      <ResponsiveGrid minimum={250} gap={12}>
        {entries.map((item) => (
          <Card key={item.algorithmId} variant="framed">
            <CardContent
              style={{
                padding: "0.95rem 1.05rem",
                flex: "1 1 auto",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <Stack gap={8} style={{ flex: "1 1 auto" }}>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.45rem",
                  }}
                >
                  <strong style={{ fontSize: "0.98rem" }}>{item.name}</strong>
                  <Badge
                    tone={item.stable ? "success" : "warning"}
                    style={{ flexShrink: 0, whiteSpace: "nowrap" }}
                  >
                    {item.stable ? "Stable" : "Unstable"}
                  </Badge>
                </div>
                <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                  {item.def.description}
                </Text>
                <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                  {item.difficulty} · Avg {item.def.complexity.averageTime} · Aux {item.def.complexity.auxiliarySpace}
                </Text>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: "0.85rem",
                    fontSize: "0.82rem",
                    marginTop: "auto",
                    paddingTop: "0.2rem",
                  }}
                >
                  <Link href={item.documentationPath} style={{ whiteSpace: "nowrap" }}>
                    Read chapter
                  </Link>
                  <Link href={item.visualizationPath} style={{ whiteSpace: "nowrap" }}>
                    Open Lab
                  </Link>
                </div>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </ResponsiveGrid>
    </div>
  )
}

export function SortingDecisionAssistant() {
  const [nearlySorted, setNearlySorted] = useState(false)
  const [needsStable, setNeedsStable] = useState(true)
  const [memoryTight, setMemoryTight] = useState(false)
  const [boundedIntegers, setBoundedIntegers] = useState(false)
  const [uniformDistribution, setUniformDistribution] = useState(false)
  const [strictWorstBound, setStrictWorstBound] = useState(true)

  const recommendation = useMemo(() => {
    if (boundedIntegers && !memoryTight) {
      return {
        primary: "Radix Sort / Counting Sort",
        path: "/docs/algorithms/sorting/counting-sort",
        rationale:
          "Bounded integers bypass Ω(n log n) comparison bounds: Counting Sort runs in Θ(n + k) when k is small; Radix Sort scales cleanly across wider multi-digit integers in Θ(d(n + b)).",
      }
    }
    if (uniformDistribution && !memoryTight) {
      return {
        primary: "Bucket Sort",
        path: "/docs/algorithms/sorting/bucket-sort",
        rationale:
          "When keys spread roughly uniformly across a known interval and O(n + k) extra space is available, Bucket Sort achieves expected linear time.",
      }
    }
    if (nearlySorted) {
      return {
        primary: "Insertion Sort",
        path: "/docs/algorithms/sorting/insertion-sort",
        rationale:
          "Insertion Sort is stable, O(1) in-place, and adaptive: when inversions are O(n), runtime drops directly to Θ(n).",
      }
    }
    if (needsStable) {
      return {
        primary: "Merge Sort",
        path: "/docs/algorithms/sorting/merge-sort",
        rationale:
          "Merge Sort guarantees Θ(n log n) worst-case runtime while remaining unconditionally stable (at the cost of Θ(n) temporary merge buffer).",
      }
    }
    if (memoryTight && strictWorstBound) {
      return {
        primary: "Heap Sort",
        path: "/docs/algorithms/sorting/heap-sort",
        rationale:
          "Heap Sort combines O(1) iterative auxiliary storage with a strict O(n log n) worst-case upper bound, avoiding O(n) stack/pivot risk.",
      }
    }
    return {
      primary: "Quick Sort (median-of-three / randomized)",
      path: "/docs/algorithms/sorting/quick-sort",
      rationale:
        "When stability isn't needed and cache-friendly average speed dominates, Quick Sort delivers fast Θ(n log n) expected work.",
    }
  }, [nearlySorted, needsStable, memoryTight, boundedIntegers, uniformDistribution, strictWorstBound])

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <strong style={{ fontSize: "1rem" }}>
          Interactive Algorithm Selection Assistant (Rule-Based)
        </strong>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <ResponsiveGrid minimum={220} gap={8}>
            <Button
              size="sm"
              variant={nearlySorted ? "primary" : "outline"}
              onClick={() => setNearlySorted((v) => !v)}
              style={{ justifyContent: "flex-start", textAlign: "left", height: "auto", minBlockSize: "var(--control-sm)", paddingBlock: "0.35rem", whiteSpace: "normal" }}
            >
              Nearly sorted input: {nearlySorted ? "Yes" : "No"}
            </Button>
            <Button
              size="sm"
              variant={needsStable ? "primary" : "outline"}
              onClick={() => setNeedsStable((v) => !v)}
              style={{ justifyContent: "flex-start", textAlign: "left", height: "auto", minBlockSize: "var(--control-sm)", paddingBlock: "0.35rem", whiteSpace: "normal" }}
            >
              Stability required: {needsStable ? "Yes" : "No"}
            </Button>
            <Button
              size="sm"
              variant={memoryTight ? "primary" : "outline"}
              onClick={() => setMemoryTight((v) => !v)}
              style={{ justifyContent: "flex-start", textAlign: "left", height: "auto", minBlockSize: "var(--control-sm)", paddingBlock: "0.35rem", whiteSpace: "normal" }}
            >
              O(1) memory tight: {memoryTight ? "Yes" : "No"}
            </Button>
            <Button
              size="sm"
              variant={boundedIntegers ? "primary" : "outline"}
              onClick={() => setBoundedIntegers((v) => !v)}
              style={{ justifyContent: "flex-start", textAlign: "left", height: "auto", minBlockSize: "var(--control-sm)", paddingBlock: "0.35rem", whiteSpace: "normal" }}
            >
              Small bounded integers: {boundedIntegers ? "Yes" : "No"}
            </Button>
            <Button
              size="sm"
              variant={uniformDistribution ? "primary" : "outline"}
              onClick={() => setUniformDistribution((v) => !v)}
              style={{ justifyContent: "flex-start", textAlign: "left", height: "auto", minBlockSize: "var(--control-sm)", paddingBlock: "0.35rem", whiteSpace: "normal" }}
            >
              Uniform numeric spread: {uniformDistribution ? "Yes" : "No"}
            </Button>
            <Button
              size="sm"
              variant={strictWorstBound ? "primary" : "outline"}
              onClick={() => setStrictWorstBound((v) => !v)}
              style={{ justifyContent: "flex-start", textAlign: "left", height: "auto", minBlockSize: "var(--control-sm)", paddingBlock: "0.35rem", whiteSpace: "normal" }}
            >
              Strict O(n log n) worst bound: {strictWorstBound ? "Yes" : "No"}
            </Button>
          </ResponsiveGrid>

          <InsetPanel>
            <Stack gap={8}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                <strong>Recommended textbook algorithm: {recommendation.primary}</strong>
                <Link href={recommendation.path} style={{ whiteSpace: "nowrap" }}>
                  Read guide →
                </Link>
              </div>
              <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                {recommendation.rationale}
              </Text>
              <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                Production note: Modern runtimes typically combine these building blocks into tuned hybrids (e.g., Timsort = Merge + Insertion; Introsort = Quick + Heap + Insertion).
              </Text>
            </Stack>
          </InsetPanel>
        </Stack>
      </CardContent>
    </Card>
  )
}
