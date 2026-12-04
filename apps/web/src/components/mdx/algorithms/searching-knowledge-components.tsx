"use client"

import { HashSearchComplexityExplorer } from "@/features/algorithms/hash-based-search/components/hash-search-visualization"
import { SearchAlgorithmComparison } from "@/features/algorithms/binary-search/components/search-algorithm-comparison"
import {
  binarySearchAlgorithm,
  buildAlgorithmDocMappings,
  fibonacciSearchAlgorithm,
  generateExecutionTrace,
  HASH_SEARCH_CLASSIC_VALUES,
  hashBasedSearchAlgorithm,
  ternarySearchAlgorithm,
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
import { getDocsAlgorithmRegistry } from "./helpers"

interface SearchingCatalogMeta {
  subgroup: string
  requirement: "unsorted" | "sorted"
  prerequisiteLabel: string
  guaranteesLogN: boolean
  supportsDuplicates: string
}

const SEARCHING_CATALOG_META: Record<string, SearchingCatalogMeta> = {
  "linear-search": {
    subgroup: "Sequential searching",
    requirement: "unsorted",
    prerequisiteLabel: "None (any array)",
    guaranteesLogN: false,
    supportsDuplicates: "First / Last / All",
  },
  "binary-search": {
    subgroup: "Ordered searching",
    requirement: "sorted",
    prerequisiteLabel: "Sorted random-access",
    guaranteesLogN: true,
    supportsDuplicates: "First / Last / All / Bounds",
  },
  "jump-search": {
    subgroup: "Ordered searching",
    requirement: "sorted",
    prerequisiteLabel: "Sorted random-access",
    guaranteesLogN: false,
    supportsDuplicates: "First occurrence",
  },
  "interpolation-search": {
    subgroup: "Ordered searching",
    requirement: "sorted",
    prerequisiteLabel: "Sorted + uniform numeric*",
    guaranteesLogN: false,
    supportsDuplicates: "Any match / First",
  },
  "exponential-search": {
    subgroup: "Ordered searching",
    requirement: "sorted",
    prerequisiteLabel: "Sorted random-access",
    guaranteesLogN: true,
    supportsDuplicates: "Any match / First",
  },
  "fibonacci-search": {
    subgroup: "Ordered searching",
    requirement: "sorted",
    prerequisiteLabel: "Sorted (add/sub offsets)",
    guaranteesLogN: true,
    supportsDuplicates: "Any match / First",
  },
  "ternary-search": {
    subgroup: "Ordered searching",
    requirement: "sorted",
    prerequisiteLabel: "Sorted random-access",
    guaranteesLogN: true,
    supportsDuplicates: "Any match / First",
  },
  "hash-based-search": {
    subgroup: "Hash-based searching",
    requirement: "unsorted",
    prerequisiteLabel: "Hash function + Θ(n + m) table",
    guaranteesLogN: false,
    supportsDuplicates: "Earliest matching index",
  },
}

export function SearchingDirectory() {
  const entries = useMemo(() => {
    const registry = getDocsAlgorithmRegistry()
    return buildAlgorithmDocMappings(registry, "searching").map((m) => ({
      ...m,
      def: registry.getProduction(m.algorithmId)!,
      meta: SEARCHING_CATALOG_META[m.algorithmId] ?? {
        subgroup: "Searching",
        requirement: "sorted" as const,
        prerequisiteLabel: "Sorted",
        guaranteesLogN: false,
        supportsDuplicates: "First",
      },
    }))
  }, [])

  return (
    <div style={{ marginBlock: "1rem" }} data-testid="searching-directory">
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
                    tone={item.meta.requirement === "unsorted" ? "information" : "success"}
                    style={{ flexShrink: 0, whiteSpace: "nowrap" }}
                  >
                    {item.meta.requirement === "unsorted" ? "Unsorted OK" : "Sorted"}
                  </Badge>
                </div>
                <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                  {item.meta.subgroup} · {item.def.description}
                </Text>
                <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                  Avg {item.def.complexity.averageTime} · Worst {item.def.complexity.worstTime} · Aux{" "}
                  {item.def.complexity.auxiliarySpace}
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

export function SearchingComparisonTable() {
  const [reqFilter, setReqFilter] = useState<"all" | "unsorted" | "sorted">("all")
  const [spaceFilter, setSpaceFilter] = useState<"all" | "in-place" | "out-of-place">("all")
  const [modelFilter, setModelFilter] = useState<"all" | "comparison" | "non-comparison">("all")

  const allEntries = useMemo(() => {
    const registry = getDocsAlgorithmRegistry()
    return buildAlgorithmDocMappings(registry, "searching").map((m) => ({
      ...m,
      def: registry.getProduction(m.algorithmId)!,
      meta: SEARCHING_CATALOG_META[m.algorithmId] ?? {
        subgroup: "Searching",
        requirement: "sorted" as const,
        prerequisiteLabel: "Sorted",
        guaranteesLogN: false,
        supportsDuplicates: "First",
      },
    }))
  }, [])

  const filtered = useMemo(() => {
    return allEntries.filter((entry) => {
      if (reqFilter !== "all" && entry.meta.requirement !== reqFilter) return false
      if (spaceFilter === "in-place" && !entry.inPlace) return false
      if (spaceFilter === "out-of-place" && entry.inPlace) return false
      if (
        modelFilter === "comparison" &&
        entry.def.complexity.comparisonModel !== "comparison"
      ) {
        return false
      }
      if (
        modelFilter === "non-comparison" &&
        entry.def.complexity.comparisonModel === "comparison"
      ) {
        return false
      }
      return true
    })
  }, [allEntries, reqFilter, spaceFilter, modelFilter])

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }} data-testid="searching-comparison-table">
      <CardHeader>
        <strong style={{ fontSize: "1rem" }}>
          Registry-Derived Searching Comparison Matrix ({filtered.length} / {allEntries.length})
        </strong>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <ResponsiveGrid minimum={165} gap={8}>
            <SelectField
              label="Input requirement"
              value={reqFilter}
              onValueChange={(next) => setReqFilter(next as "all" | "unsorted" | "sorted")}
              options={[
                { value: "all", label: "Input: All" },
                { value: "sorted", label: "Sorted array" },
                { value: "unsorted", label: "Unsorted OK" },
              ]}
            />
            <SelectField
              label="Space filter"
              value={spaceFilter}
              onValueChange={(next) => setSpaceFilter(next as "all" | "in-place" | "out-of-place")}
              options={[
                { value: "all", label: "Space: All" },
                { value: "in-place", label: "O(1) / in-place" },
                { value: "out-of-place", label: "Auxiliary table" },
              ]}
            />
            <SelectField
              label="Model filter"
              value={modelFilter}
              onValueChange={(next) => setModelFilter(next as "all" | "comparison" | "non-comparison")}
              options={[
                { value: "all", label: "Model: All" },
                { value: "comparison", label: "Comparison-based" },
                { value: "non-comparison", label: "Non-comparison (Hash)" },
              ]}
            />
          </ResponsiveGrid>

          <div className="rabit-algo-matrix-scroll">
            <Table label="All 8 searching algorithms comparison matrix" className="rabit-algo-matrix-table">
              <TableHeader>
                <TableRow>
                  <TableCell header>Algorithm</TableCell>
                  <TableCell header>Prerequisite</TableCell>
                  <TableCell header>Best</TableCell>
                  <TableCell header>Average</TableCell>
                  <TableCell header>Worst</TableCell>
                  <TableCell header>Aux Space</TableCell>
                  <TableCell header>Worst O(log n)?</TableCell>
                  <TableCell header>Duplicate Contract</TableCell>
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
                    <TableCell>{item.meta.prerequisiteLabel}</TableCell>
                    <TableCell>{item.def.complexity.bestTime}</TableCell>
                    <TableCell>{item.def.complexity.averageTime}</TableCell>
                    <TableCell>{item.def.complexity.worstTime}</TableCell>
                    <TableCell>{item.def.complexity.auxiliarySpace}</TableCell>
                    <TableCell>{item.meta.guaranteesLogN ? "Yes" : "No"}</TableCell>
                    <TableCell>{item.meta.supportsDuplicates}</TableCell>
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

export function SearchingDecisionAssistant() {
  const [isSorted, setIsSorted] = useState(true)
  const [repeatedLookups, setRepeatedLookups] = useState(false)
  const [rangeOrOrderNeeded, setRangeOrOrderNeeded] = useState(true)
  const [uniformNumeric, setUniformNumeric] = useState(false)
  const [targetNearStart, setTargetNearStart] = useState(false)
  const [onlyAddSubPreferred, setOnlyAddSubPreferred] = useState(false)

  const recommendation = useMemo(() => {
    if (!isSorted && !repeatedLookups) {
      return {
        primary: "Linear Search",
        path: "/docs/algorithms/searching/linear-search",
        rationale:
          "Sorting or hashing an unsorted array for a single query costs Ω(n) or Ω(n log n) upfront. Linear Search answers a one-off query in Θ(n) with Θ(1) extra space.",
      }
    }
    if (!isSorted && repeatedLookups && !rangeOrOrderNeeded) {
      return {
        primary: "Hash-based Search",
        path: "/docs/algorithms/searching/hash-based-search",
        rationale:
          "Build the hash table once in Θ(n) expected time (Θ(n + m) space), then answer repeated exact-key lookups in Θ(1 + α) expected time without sorting.",
      }
    }
    if (!isSorted && repeatedLookups && rangeOrOrderNeeded) {
      return {
        primary: "Sort Once + Binary Search",
        path: "/docs/algorithms/searching/binary-search",
        rationale:
          "Hash tables cannot answer predecessor, lower/upper-bound, or sorted range queries. Pay O(n log n) sort cost once, then answer every range/exact query in Θ(log n).",
      }
    }
    if (uniformNumeric && !repeatedLookups) {
      return {
        primary: "Interpolation Search",
        path: "/docs/algorithms/searching/interpolation-search",
        rationale:
          "On uniformly distributed sorted numeric keys, linear value estimation converges in O(log log n) expected probes — beware Θ(n) degradation on exponential or clustered data.",
      }
    }
    if (targetNearStart) {
      return {
        primary: "Exponential Search",
        path: "/docs/algorithms/searching/exponential-search",
        rationale:
          "Doubling bounds bracket an index p near 0 in O(log(p + 2)) probes — beating Θ(log n) when the array is huge or practically unbounded while keeping Θ(log n) worst case.",
      }
    }
    if (onlyAddSubPreferred) {
      return {
        primary: "Fibonacci Search",
        path: "/docs/algorithms/searching/fibonacci-search",
        rationale:
          "Uses Fibonacci offsets with addition/subtraction only inside the probe loop, maintaining O(log n) worst-case while favoring sequential/chunk-friendly access.",
      }
    }
    if (repeatedLookups && !rangeOrOrderNeeded) {
      return {
        primary: "Hash-based Search (or Binary Search if O(1) space required)",
        path: "/docs/algorithms/searching/hash-based-search",
        rationale:
          "If Θ(n + m) auxiliary space is acceptable and only exact keys matter, hashing delivers Θ(1) expected lookups; otherwise Binary Search gives guaranteed Θ(log n) in Θ(1) space.",
      }
    }
    return {
      primary: "Binary Search",
      path: "/docs/algorithms/searching/binary-search",
      rationale:
        "The universal baseline for sorted random-access arrays: guarantees Θ(log n) worst-case time, Θ(1) space iteratively, exact bounds, and first/last/range queries.",
    }
  }, [isSorted, repeatedLookups, rangeOrOrderNeeded, uniformNumeric, targetNearStart, onlyAddSubPreferred])

  const toggles: { label: string; active: boolean; toggle: () => void }[] = [
    { label: `Sorted input: ${isSorted ? "Yes" : "No"}`, active: isSorted, toggle: () => setIsSorted((v) => !v) },
    { label: `Repeated queries: ${repeatedLookups ? "Yes" : "No"}`, active: repeatedLookups, toggle: () => setRepeatedLookups((v) => !v) },
    { label: `Range / bounds needed: ${rangeOrOrderNeeded ? "Yes" : "No"}`, active: rangeOrOrderNeeded, toggle: () => setRangeOrOrderNeeded((v) => !v) },
    { label: `Uniform numeric spread: ${uniformNumeric ? "Yes" : "No"}`, active: uniformNumeric, toggle: () => setUniformNumeric((v) => !v) },
    { label: `Target near index 0 / unbounded: ${targetNearStart ? "Yes" : "No"}`, active: targetNearStart, toggle: () => setTargetNearStart((v) => !v) },
    { label: `Add/sub-only probe math: ${onlyAddSubPreferred ? "Yes" : "No"}`, active: onlyAddSubPreferred, toggle: () => setOnlyAddSubPreferred((v) => !v) },
  ]

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }} data-testid="searching-decision-assistant">
      <CardHeader>
        <strong style={{ fontSize: "1rem" }}>
          Interactive Searching Algorithm Selector
        </strong>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <ResponsiveGrid minimum={220} gap={8}>
            {toggles.map((item) => (
              <Button
                key={item.label.split(":")[0]}
                size="sm"
                variant={item.active ? "primary" : "outline"}
                onClick={item.toggle}
                style={{
                  justifyContent: "flex-start",
                  textAlign: "left",
                  height: "auto",
                  minBlockSize: "var(--control-sm)",
                  paddingBlock: "0.35rem",
                  whiteSpace: "normal",
                }}
              >
                {item.label}
              </Button>
            ))}
          </ResponsiveGrid>

          <InsetPanel>
            <Stack gap={8}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                <strong>Recommended algorithm: {recommendation.primary}</strong>
                <Link href={recommendation.path} style={{ whiteSpace: "nowrap" }}>
                  Read guide →
                </Link>
              </div>
              <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                {recommendation.rationale}
              </Text>
            </Stack>
          </InsetPanel>
        </Stack>
      </CardContent>
    </Card>
  )
}

const COMPLEXITY_NS = [0, 1, 16, 64, 256, 1024, 4096] as const

export function SearchComplexityExplorer() {
  const [n, setN] = useState<number>(1024)

  const metrics = useMemo(() => {
    if (n === 0) {
      return [
        { name: "Hash Lookup (expected)", bound: "O(1)", ops: 1, aux: "m buckets", note: "1 empty-bucket check (build 0)" },
        { name: "Interpolation (uniform*)", bound: "O(log log n)", ops: 0, aux: "O(1)", note: "Immediate range miss (n = 0)" },
        { name: "Binary / Exp / Fib Search", bound: "O(log n)", ops: 0, aux: "O(1)", note: "Empty range terminates immediately" },
        { name: "Ternary Search (worst cmp)", bound: "O(log n)", ops: 0, aux: "O(1)", note: "Empty range returns -1" },
        { name: "Jump Search (optimal √n)", bound: "O(√n)", ops: 0, aux: "O(1)", note: "No blocks exist" },
        { name: "Linear Search", bound: "O(n)", ops: 0, aux: "O(1)", note: "0 comparisons" },
      ]
    }
    const log2 = Math.max(1, Math.ceil(Math.log2(n + 1)))
    const logLog2 = n <= 2 ? 1 : Math.max(1, Math.ceil(Math.log2(Math.log2(n))))
    const sqrtN = Math.ceil(Math.sqrt(n))
    const ternaryWorstCmp = Math.max(2, Math.ceil(4 * (Math.log(n) / Math.log(3))))
    return [
      { name: "Hash Lookup (expected)", bound: "Θ(1 + α)", ops: 2, aux: "Θ(n + m)", note: "Requires Θ(n) table build first" },
      { name: "Interpolation (uniform*)", bound: "O(log log n)", ops: logLog2, aux: "O(1)", note: "Degrades to Θ(n) if skewed" },
      { name: "Binary / Exp / Fib Search", bound: "Θ(log n)", ops: log2, aux: "O(1)", note: "Strict logarithmic worst case" },
      { name: "Ternary Search (worst cmp)", bound: "4 log₃ n", ops: n === 1 ? 2 : ternaryWorstCmp, aux: "O(1)", note: "2× more comparisons than Binary" },
      { name: "Jump Search (optimal √n)", bound: "Θ(√n)", ops: n === 1 ? 1 : 2 * sqrtN, aux: "O(1)", note: `Block step m = ${sqrtN}` },
      { name: "Linear Search (worst)", bound: "Θ(n)", ops: n, aux: "O(1)", note: "Works on unsorted input" },
    ]
  }, [n])

  const maxOps = Math.max(1, ...metrics.map((m) => m.ops))

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }} data-testid="search-complexity-explorer">
      <CardHeader>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", width: "100%" }}>
          <strong style={{ fontSize: "1rem" }}>
            Asymptotic Work Explorer Across Input Sizes (n = {n})
          </strong>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
            {COMPLEXITY_NS.map((val) => (
              <Button
                key={val}
                size="xs"
                variant={n === val ? "primary" : "outline"}
                onClick={() => setN(val)}
              >
                n = {val}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          {metrics.map((item) => {
            const widthPct = item.ops === 0 ? 0 : Math.max(4, Math.round((item.ops / maxOps) * 100))
            return (
              <InsetPanel key={item.name}>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "0.5rem" }}>
                    <strong>{item.name}</strong>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.82rem" }}>
                      {item.bound} · ~{item.ops} ops · Aux {item.aux}
                    </span>
                  </div>
                  <div
                    style={{
                      height: 8,
                      borderRadius: 4,
                      background: "var(--surface)",
                      border: "1px solid var(--border)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${widthPct}%`,
                        height: "100%",
                        background: "var(--accent, #3b82f6)",
                      }}
                    />
                  </div>
                  <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
                    {item.note}
                  </Text>
                </div>
              </InsetPanel>
            )
          })}
        </Stack>
      </CardContent>
    </Card>
  )
}

interface EdgeCaseScenario {
  id: string
  label: string
  description: string
  inspect: () => { summary: string; details: string }
}

const EDGE_CASE_SCENARIOS: readonly EdgeCaseScenario[] = [
  {
    id: "empty",
    label: "Empty array []",
    description: "Zero elements: every search must safely avoid array bounds reads and return -1.",
    inspect: () => {
      const bin = generateExecutionTrace(binarySearchAlgorithm, {
        values: [],
        target: 42,
        mode: "standard",
        implementation: "iterative",
      })
      const hash = generateExecutionTrace(hashBasedSearchAlgorithm, {
        values: [],
        target: 42,
        mode: "separate-chaining",
      })
      return {
        summary: `Binary Search trace steps: ${bin.ok ? bin.trace.events.length : "err"} (0 probes, returns -1) · Hash-based Search: ${hash.ok ? hash.trace.finalMetrics.bucketInspections : 0} empty-bucket check, returns -1.`,
        details: "Notice Binary Search exits because high = -1 < low = 0 before entering the loop, and Fibonacci Search handles n = 0 before reading F(m - 2).",
      }
    },
  },
  {
    id: "singleton",
    label: "Singleton [42] miss & coinciding bounds",
    description: "One-element input stresses low = mid1 = mid2 = high = 0 in Ternary Search and offset = -1 in Fibonacci Search.",
    inspect: () => {
      const tern = generateExecutionTrace(ternarySearchAlgorithm, {
        values: [42],
        target: 50,
        mode: "any-match",
      })
      const fib = generateExecutionTrace(fibonacciSearchAlgorithm, {
        values: [42],
        target: 42,
        mode: "any-match",
      })
      return {
        summary: `Ternary miss on [42] vs 50: ${tern.ok ? tern.trace.finalMetrics.comparisons : "?"} comparisons · Fibonacci hit on [42] via final candidate offset + 1: ${fib.ok ? fib.trace.finalMetrics.reads : "?"} array read(s).`,
        details: "For n = 1, Ternary Search omits redundant second-midpoint reading when M1 === M2, and Fibonacci Search tests the final offset + 1 slot when fibM1 === 1.",
      }
    },
  },
  {
    id: "duplicates",
    label: "Duplicate run [10, 20, 20, 20, 30]",
    description: "Contrast any-match vs first-occurrence / lower-bound / upper-bound contracts when duplicate keys exist.",
    inspect: () => {
      const any = generateExecutionTrace(binarySearchAlgorithm, {
        values: [10, 20, 20, 20, 30],
        target: 20,
        mode: "standard",
        implementation: "iterative",
      })
      const first = generateExecutionTrace(binarySearchAlgorithm, {
        values: [10, 20, 20, 20, 30],
        target: 20,
        mode: "first",
        implementation: "iterative",
      })
      return {
        summary: `Standard returns arbitrary mid index 2 (${any.ok ? any.trace.finalMetrics.probes : "?"} probe) · First-occurrence narrows to index 1 (${first.ok ? first.trace.finalMetrics.probes : "?"} probes) without linear scanning.`,
        details: "To find the entire duplicate span in O(log n), locate first (index 1) and last (index 3) via logarithmic boundary narrowing — never scan linearly across equal keys.",
      }
    },
  },
  {
    id: "negative-hash",
    label: "Negative keys [-14, -7, 0, 7]",
    description: "Modular bucket indices must normalize signed remainders via ((k mod m) + m) mod m.",
    inspect: () => {
      const hash = generateExecutionTrace(hashBasedSearchAlgorithm, {
        values: [-14, -7, 0, 7],
        target: -7,
        mode: "separate-chaining",
        capacity: 7,
      })
      return {
        summary: `Target -7 maps to bucket ((-7 % 7) + 7) % 7 = 0 and resolves earliest index 1 after ${hash.ok ? hash.trace.finalMetrics.comparisons : "?"} bucket key comparisons.`,
        details: "Using bare k % m directly in JS/C produces negative indices for negative integers and crashes bucket indexing unless shifted non-negatively.",
      }
    },
  },
]

export function SearchEdgeCaseExplorer() {
  const [selectedId, setSelectedId] = useState<string>(EDGE_CASE_SCENARIOS[0]!.id)
  const active = EDGE_CASE_SCENARIOS.find((s) => s.id === selectedId) ?? EDGE_CASE_SCENARIOS[0]!
  const outcome = useMemo(() => active.inspect(), [active])

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }} data-testid="search-edge-case-explorer">
      <CardHeader>
        <strong style={{ fontSize: "1rem" }}>Canonical Boundary &amp; Edge Case Explorer</strong>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
            {EDGE_CASE_SCENARIOS.map((item) => (
              <Button
                key={item.id}
                size="sm"
                variant={selectedId === item.id ? "primary" : "outline"}
                onClick={() => setSelectedId(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </div>
          <InsetPanel>
            <Stack gap={8}>
              <strong>{active.description}</strong>
              <Text variant="small" as="p" style={{ margin: 0, fontFamily: "var(--font-mono)" }}>
                {outcome.summary}
              </Text>
              <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
                {outcome.details}
              </Text>
            </Stack>
          </InsetPanel>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function HashBucketDiagram() {
  const [strategy, setStrategy] = useState<"separate-chaining" | "linear-probing">("separate-chaining")
  const [capacity, setCapacity] = useState<number>(7)
  const [target, setTarget] = useState<number>(28)
  const keys = useMemo(() => [24, 15, 7, 14, 21, 28, 31], [])

  const tableState = useMemo(() => {
    const mod = (k: number) => ((k % capacity) + capacity) % capacity
    if (strategy === "separate-chaining") {
      const buckets: { key: number; idx: number }[][] = Array.from({ length: capacity }, () => [])
      keys.forEach((key, idx) => buckets[mod(key)]!.push({ key, idx }))
      const h = mod(target)
      const chain = buckets[h] ?? []
      const matchPos = chain.findIndex((entry) => entry.key === target)
      return {
        mode: strategy,
        buckets,
        targetHash: h,
        probePath: [h],
        foundIndex: matchPos >= 0 ? chain[matchPos]!.idx : -1,
      }
    }
    const effectiveCap = Math.max(capacity, keys.length)
    const modOpen = (k: number) => ((k % effectiveCap) + effectiveCap) % effectiveCap
    const slots: ({ key: number; idx: number } | null)[] = Array.from({ length: effectiveCap }, () => null)
    keys.forEach((key, idx) => {
      let slot = modOpen(key)
      while (slots[slot] !== null) slot = (slot + 1) % effectiveCap
      slots[slot] = { key, idx }
    })
    const base = modOpen(target)
    const probePath: number[] = []
    let foundIndex = -1
    for (let step = 0; step < effectiveCap; step++) {
      const s = (base + step) % effectiveCap
      probePath.push(s)
      const entry = slots[s]
      if (!entry) break
      if (entry.key === target) {
        foundIndex = entry.idx
        break
      }
    }
    return {
      mode: strategy,
      buckets: slots.map((entry) => (entry ? [entry] : [])),
      targetHash: base,
      probePath,
      foundIndex,
    }
  }, [capacity, keys, strategy, target])

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }} data-testid="hash-bucket-diagram">
      <CardHeader>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", width: "100%" }}>
          <strong style={{ fontSize: "1rem" }}>
            Interactive Hash Bucket &amp; Collision Diagram
          </strong>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
            <Button
              size="xs"
              variant={strategy === "separate-chaining" ? "primary" : "outline"}
              onClick={() => setStrategy("separate-chaining")}
            >
              Separate Chaining
            </Button>
            <Button
              size="xs"
              variant={strategy === "linear-probing" ? "primary" : "outline"}
              onClick={() => setStrategy("linear-probing")}
            >
              Linear Probing
            </Button>
            {[7, 11].map((m) => (
              <Button
                key={m}
                size="xs"
                variant={capacity === m ? "primary" : "outline"}
                onClick={() => setCapacity(m)}
              >
                m = {m}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
            <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
              Lookup key:
            </Text>
            {[28, 31, 35].map((t) => (
              <Button
                key={t}
                size="xs"
                variant={target === t ? "primary" : "secondary"}
                onClick={() => setTarget(t)}
              >
                {t}
              </Button>
            ))}
            <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.78rem", color: "var(--text-secondary)" }}>
              h({target}) = {tableState.targetHash} · Probe path: [{tableState.probePath.join(" → ")}] · Result:{" "}
              {tableState.foundIndex >= 0 ? `index ${tableState.foundIndex}` : "-1 (miss)"}
            </span>
          </div>

          <ResponsiveGrid minimum={115} gap={8}>
            {tableState.buckets.map((bucket, idx) => {
              const probed = tableState.probePath.includes(idx)
              const hasMatch = probed && bucket.some((e) => e.key === target)
              return (
                <div
                  key={idx}
                  style={{
                    padding: "0.45rem 0.55rem",
                    borderRadius: "var(--radius-md)",
                    border: hasMatch
                      ? "1.5px solid var(--viz-state-done, #22c55e)"
                      : probed
                        ? "1.5px solid var(--viz-state-compare, #eab308)"
                        : "1px solid var(--border)",
                    background: "var(--surface-recessed)",
                  }}
                >
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                    B[{idx}]
                  </div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                    {bucket.length === 0
                      ? "empty"
                      : bucket.map((e) => `${e.key}@${e.idx}`).join(" → ")}
                  </div>
                </div>
              )
            })}
          </ResponsiveGrid>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function HashSearchComplexityDocsExplorer() {
  return <HashSearchComplexityExplorer arrayLength={HASH_SEARCH_CLASSIC_VALUES.length} />
}

export function SearchSpaceDiagram() {
  const [step, setStep] = useState(0)
  const stages = [
    { low: 0, high: 7, mid: 3, label: "Step 1: [0..7], mid = 3 -> target 50 > 40 -> move low = 4" },
    { low: 4, high: 7, mid: 5, label: "Step 2: [4..7], mid = 5 -> target 50 < 60 -> move high = 4" },
    { low: 4, high: 4, mid: 4, label: "Step 3: [4..4], mid = 4 -> match a[4] = 50!" },
  ]
  const active = stages[step] ?? stages[0]!
  const vals = [10, 20, 30, 40, 50, 60, 70, 80]

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", width: "100%" }}>
          <strong>Search Space Elimination Diagram</strong>
          <div style={{ display: "flex", gap: "0.35rem" }}>
            {stages.map((s, idx) => (
              <Button key={s.label} size="xs" variant={step === idx ? "primary" : "outline"} onClick={() => setStep(idx)}>
                Step {idx + 1}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={8}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(8, minmax(0, 1fr))", gap: "0.35rem" }}>
            {vals.map((v, i) => {
              const inWindow = i >= active.low && i <= active.high
              const isMid = i === active.mid
              return (
                <div
                  key={v}
                  style={{
                    padding: "0.4rem 0.25rem",
                    textAlign: "center",
                    borderRadius: 6,
                    border: isMid ? "1.5px solid var(--accent, #3b82f6)" : inWindow ? "1px solid var(--border-strong)" : "1px dashed var(--border)",
                    opacity: inWindow ? 1 : 0.45,
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.78rem",
                  }}
                >
                  <div>[{i}]</div>
                  <strong>{v}</strong>
                </div>
              )
            })}
          </div>
          <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
            {active.label}
          </Text>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function SearchBlockDiagram() {
  const blocks = [
    { range: "0..3", end: 3, endVal: 30, status: "30 < 65 (eliminated)" },
    { range: "4..7", end: 7, endVal: 70, status: "70 >= 65 (candidate block)" },
    { range: "8..11", end: 11, endVal: 110, status: "unreached" },
  ]
  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <strong>Block Partitioning Diagram (n = 12, m = √12 ≈ 4, target = 65)</strong>
      </CardHeader>
      <CardContent>
        <ResponsiveGrid minimum={165} gap={8}>
          {blocks.map((b) => (
            <InsetPanel key={b.range}>
              <strong>Block [{b.range}]</strong>
              <div style={{ fontSize: "0.8rem", fontFamily: "var(--font-mono)" }}>Endpoint [{b.end}] = {b.endVal}</div>
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>{b.status}</Text>
            </InsetPanel>
          ))}
        </ResponsiveGrid>
      </CardContent>
    </Card>
  )
}

export function SearchExpansionDiagram() {
  const bounds = [
    { bound: 1, val: 20, status: "20 < 50 -> double" },
    { bound: 2, val: 30, status: "30 < 50 -> double" },
    { bound: 4, val: 50, status: "50 >= 50 -> stop at [2..4]" },
  ]
  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <strong>Exponential Bound Doubling Diagram (1 → 2 → 4, target = 50)</strong>
      </CardHeader>
      <CardContent>
        <ResponsiveGrid minimum={165} gap={8}>
          {bounds.map((b) => (
            <InsetPanel key={b.bound}>
              <strong>bound = {b.bound}</strong>
              <div style={{ fontSize: "0.8rem", fontFamily: "var(--font-mono)" }}>a[{b.bound}] = {b.val}</div>
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>{b.status}</Text>
            </InsetPanel>
          ))}
        </ResponsiveGrid>
      </CardContent>
    </Card>
  )
}

export function FibonacciPartitionDiagram() {
  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <strong>Fibonacci Split Recurrence: F(m) = F(m - 1) + F(m - 2)</strong>
      </CardHeader>
      <CardContent>
        <InsetPanel>
          <Stack gap={8}>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.82rem" }}>
              [0 .. offset + F(m-2)] (length F(m-2) &lt; 1/3..38.2% left) | probe = min(offset + F(m-2), n - 1) | [probe + 1 .. offset + F(m)] (F(m-1) right)
            </div>
            <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
              Eliminate left: advance offset = probe and shift triple 1 step down (F(m) ← F(m-1)); eliminate right: keep offset and shift triple 2 steps down (F(m) ← F(m-2)).
            </Text>
          </Stack>
        </InsetPanel>
      </CardContent>
    </Card>
  )
}

export { SearchAlgorithmComparison }
