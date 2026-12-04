"use client"

import { buildAlgorithmDocMappings, computeSimulatedAddress } from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  InsetPanel,
  ResponsiveGrid,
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
import { publicEnv } from "@/config/env"
import { getSupabaseConfig } from "@/config/env-schema"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"
import { getDocsAlgorithmRegistry } from "./helpers"

export interface ArrayLearningGroupSpec {
  id: string
  title: string
  subtitle: string
  algorithmIds: readonly string[]
  extraGuides?: readonly { label: string; href: string }[]
}

export const ARRAY_LEARNING_GROUPS: readonly ArrayLearningGroupSpec[] = [
  {
    id: "fundamentals",
    title: "Array Fundamentals",
    subtitle: "Memory layout, traversal, indexed insertion, and compaction",
    algorithmIds: ["array-traversal", "array-insertion", "array-deletion"],
    extraGuides: [{ label: "Memory & Indexing", href: "/docs/algorithms/arrays/fundamentals" }],
  },
  {
    id: "transformations",
    title: "Array Transformations",
    subtitle: "Bidirectional reversal, modular normalization, and cyclic shifts",
    algorithmIds: ["array-reversal", "array-rotation"],
  },
  {
    id: "cumulative",
    title: "Cumulative Computation",
    subtitle: "Forward prefixes, reverse suffixes, and discrete boundary differences",
    algorithmIds: ["prefix-sum", "suffix-sum", "difference-array"],
  },
  {
    id: "patterns",
    title: "Problem-Solving Patterns",
    subtitle: "Two pointers, sliding windows, Kadane DP, and 3-way partitioning",
    algorithmIds: ["two-pointers", "sliding-window", "kadane", "dutch-national-flag"],
  },
] as const

export const ARRAY_CURRICULUM_ORDER: readonly {
  articleKey: string
  title: string
  href: string
}[] = [
  { articleKey: "cs.algorithms.arrays.fundamentals", title: "Memory & Indexing", href: "/docs/algorithms/arrays/fundamentals" },
  { articleKey: "cs.algorithms.arrays.array-traversal", title: "Array Traversal", href: "/docs/algorithms/arrays/array-traversal" },
  { articleKey: "cs.algorithms.arrays.array-insertion", title: "Array Insertion", href: "/docs/algorithms/arrays/array-insertion" },
  { articleKey: "cs.algorithms.arrays.array-deletion", title: "Array Deletion", href: "/docs/algorithms/arrays/array-deletion" },
  { articleKey: "cs.algorithms.arrays.array-reversal", title: "Array Reversal", href: "/docs/algorithms/arrays/array-reversal" },
  { articleKey: "cs.algorithms.arrays.array-rotation", title: "Array Rotation", href: "/docs/algorithms/arrays/array-rotation" },
  { articleKey: "cs.algorithms.arrays.prefix-sum", title: "Prefix Sum", href: "/docs/algorithms/arrays/prefix-sum" },
  { articleKey: "cs.algorithms.arrays.suffix-sum", title: "Suffix Sum", href: "/docs/algorithms/arrays/suffix-sum" },
  { articleKey: "cs.algorithms.arrays.difference-array", title: "Difference Array", href: "/docs/algorithms/arrays/difference-array" },
  { articleKey: "cs.algorithms.arrays.two-pointers", title: "Two Pointers", href: "/docs/algorithms/arrays/two-pointers" },
  { articleKey: "cs.algorithms.arrays.sliding-window", title: "Sliding Window", href: "/docs/algorithms/arrays/sliding-window" },
  { articleKey: "cs.algorithms.arrays.kadane", title: "Kadane's Algorithm", href: "/docs/algorithms/arrays/kadane" },
  { articleKey: "cs.algorithms.arrays.dutch-national-flag", title: "Dutch National Flag", href: "/docs/algorithms/arrays/dutch-national-flag" },
  { articleKey: "cs.algorithms.arrays.mathematical-foundations", title: "Mathematical Foundations", href: "/docs/algorithms/arrays/mathematical-foundations" },
  { articleKey: "cs.algorithms.arrays.complexity", title: "Complexity Reference", href: "/docs/algorithms/arrays/complexity" },
  { articleKey: "cs.algorithms.arrays.comparison", title: "Algorithm Comparison", href: "/docs/algorithms/arrays/comparison" },
  { articleKey: "cs.algorithms.arrays.choosing", title: "Choosing a Technique", href: "/docs/algorithms/arrays/choosing" },
  { articleKey: "cs.algorithms.arrays.interview-preparation", title: "Interview Preparation", href: "/docs/algorithms/arrays/interview-preparation" },
  { articleKey: "cs.algorithms.arrays.practice", title: "Practice Problems", href: "/docs/algorithms/arrays/practice" },
] as const

interface ProgressRow {
  article_key?: string
  status?: string
}

export function ArraysLearningHub() {
  const registry = useMemo(() => getDocsAlgorithmRegistry(), [])
  const mappings = useMemo(
    () => buildAlgorithmDocMappings(registry, "arrays"),
    [registry],
  )
  const mapById = useMemo(
    () => new Map(mappings.map((m) => [m.algorithmId, m])),
    [mappings],
  )

  const [authProgress, setAuthProgress] = useState<{
    loaded: boolean
    authenticated: boolean
    completedKeys: string[]
  }>({
    loaded: false,
    authenticated: false,
    completedKeys: [],
  })

  useEffect(() => {
    let active = true
    async function loadProgress() {
      if (!getSupabaseConfig(publicEnv)) {
        if (active) {
          setAuthProgress({ loaded: true, authenticated: false, completedKeys: [] })
        }
        return
      }
      try {
        const supabase = createSupabaseBrowserClient()
        const { data } = await supabase.auth.getSession()
        if (!active) return
        if (!data.session?.user?.id) {
          setAuthProgress({ loaded: true, authenticated: false, completedKeys: [] })
          return
        }
        const res = await fetch("/api/workspace/progress", { credentials: "same-origin" })
        if (!active) return
        if (!res.ok) {
          setAuthProgress({ loaded: true, authenticated: false, completedKeys: [] })
          return
        }
        const json = (await res.json()) as {
          items?: ProgressRow[]
          records?: ProgressRow[]
        }
        const rows = json.items ?? json.records ?? []
        const completed = rows
          .filter(
            (r) =>
              typeof r.article_key === "string" &&
              r.article_key.startsWith("cs.algorithms.arrays.") &&
              r.status === "completed",
          )
          .map((r) => r.article_key as string)
        setAuthProgress({
          loaded: true,
          authenticated: true,
          completedKeys: Array.from(new Set(completed)),
        })
      } catch {
        if (!active) return
        setAuthProgress({ loaded: true, authenticated: false, completedKeys: [] })
      }
    }
    void loadProgress()
    return () => {
      active = false
    }
  }, [])

  const completedSet = useMemo(
    () => new Set(authProgress.completedKeys),
    [authProgress.completedKeys],
  )
  const nextCurriculumStep = useMemo(
    () =>
      ARRAY_CURRICULUM_ORDER.find((item) => !completedSet.has(item.articleKey)) ??
      ARRAY_CURRICULUM_ORDER[0] ?? {
        articleKey: "algorithms/arrays/fundamentals",
        title: "Memory & Indexing",
        href: "/docs/algorithms/arrays/fundamentals",
      },
    [completedSet],
  )

  return (
    <Stack gap={12} data-testid="arrays-learning-hub">
      <Card variant="framed">
        <CardHeader>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "0.75rem",
              width: "100%",
            }}
          >
            <Stack gap={4}>
              <Text variant="caption" as="span" style={{ color: "var(--text-secondary)", fontWeight: 700, letterSpacing: "0.06em" }}>
                DATA STRUCTURES · LEARNING COLLECTION
              </Text>
              <strong style={{ fontSize: "1.25rem" }}>
                Master Array Algorithms ({mappings.length} engines · 8 guides)
              </strong>
            </Stack>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <Button asChild size="sm" variant="primary">
                <Link href={nextCurriculumStep.href}>
                  {authProgress.authenticated && authProgress.completedKeys.length > 0
                    ? `Continue: ${nextCurriculumStep.title}`
                    : "Start Learning"}
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/algorithms/arrays">Explore Playgrounds</Link>
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <div className="rabit-algo-stat-grid">
              <div className="rabit-algo-stat-card">
                <span className="rabit-algo-kicker">Algorithms</span>
                <strong>{mappings.length}</strong>
              </div>
              <div className="rabit-algo-stat-card">
                <span className="rabit-algo-kicker">Reference guides</span>
                <strong>8</strong>
              </div>
              <div className="rabit-algo-stat-card">
                <span className="rabit-algo-kicker">Learning groups</span>
                <strong>{ARRAY_LEARNING_GROUPS.length}</strong>
              </div>
              <div className="rabit-algo-stat-card">
                <span className="rabit-algo-kicker">Practice drills</span>
                <strong>60</strong>
              </div>
            </div>

            {authProgress.authenticated && (
              <InsetPanel style={{ padding: "0.65rem 0.8rem" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "0.5rem",
                  }}
                >
                  <Text variant="caption" style={{ fontSize: "0.82rem" }}>
                    Authenticated progress:{" "}
                    <strong>
                      {authProgress.completedKeys.length} / {ARRAY_CURRICULUM_ORDER.length}
                    </strong>{" "}
                    topics completed
                  </Text>
                  <Badge tone="success">
                    {Math.round(
                      (authProgress.completedKeys.length / ARRAY_CURRICULUM_ORDER.length) * 100,
                    )}
                    %
                  </Badge>
                </div>
              </InsetPanel>
            )}

            <InsetPanel style={{ padding: "0.75rem" }}>
              <svg
                viewBox="0 0 640 110"
                width="100%"
                role="img"
                aria-label="Contiguous simulated array memory model showing indices, 4-byte address stride, and pointer regions"
                style={{ maxHeight: "110px", display: "block" }}
              >
                {[12, 7, 25, 9, 18, 4].map((val, idx) => {
                  const x = 16 + idx * 102
                  return (
                    <g key={val + "-" + idx}>
                      <rect
                        x={x}
                        y={24}
                        width={92}
                        height={44}
                        rx={8}
                        fill="var(--surface-elevated, #181a20)"
                        stroke={idx === 2 ? "var(--accent, #2563eb)" : "var(--border-strong, #52525b)"}
                        strokeWidth={idx === 2 ? 2 : 1.2}
                      />
                      <text
                        x={x + 46}
                        y={16}
                        textAnchor="middle"
                        fontSize="10"
                        fill="var(--text-secondary, #9ca3af)"
                      >
                        {`0x${(0x1000 + idx * 4).toString(16).toUpperCase()}`}
                      </text>
                      <text
                        x={x + 46}
                        y={51}
                        textAnchor="middle"
                        fontSize="15"
                        fontWeight="700"
                        fill="var(--foreground, #f4f4f5)"
                      >
                        {val}
                      </text>
                      <text
                        x={x + 46}
                        y={86}
                        textAnchor="middle"
                        fontSize="11"
                        fill="var(--text-secondary, #9ca3af)"
                      >
                        {`A[${idx}] (+${idx * 4}B)`}
                      </text>
                    </g>
                  )
                })}
              </svg>
            </InsetPanel>

            <ResponsiveGrid minimum={255} gap={12}>
              {ARRAY_LEARNING_GROUPS.map((grp, grpIdx) => (
                <Card key={grp.id} variant="framed">
                  <CardContent style={{ padding: "0.85rem" }}>
                    <Stack gap={8}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                        <Badge tone="information">Group {grpIdx + 1}</Badge>
                        <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                          {grp.algorithmIds.length} algorithms
                        </Text>
                      </div>
                      <strong style={{ fontSize: "0.98rem" }}>{grp.title}</strong>
                      <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                        {grp.subtitle}
                      </Text>
                      <div style={{ display: "grid", gap: "0.3rem", fontSize: "0.82rem" }}>
                        {grp.extraGuides?.map((guide) => (
                          <Link key={guide.href} href={guide.href}>
                            {guide.label} &rarr;
                          </Link>
                        ))}
                        {grp.algorithmIds.map((id) => {
                          const m = mapById.get(id)
                          if (!m) return null
                          return (
                            <div
                              key={id}
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: "0.4rem",
                              }}
                            >
                              <Link href={m.documentationPath}>{m.name}</Link>
                              <Link
                                href={m.visualizationPath}
                                style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}
                              >
                                Lab
                              </Link>
                            </div>
                          )
                        })}
                      </div>
                    </Stack>
                  </CardContent>
                </Card>
              ))}
            </ResponsiveGrid>

            <InsetPanel style={{ padding: "0.85rem" }}>
              <Stack gap={8}>
                <strong style={{ fontSize: "0.92rem" }}>Developer &amp; Reference Resources</strong>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem" }}>
                  {[
                    { label: "Memory Fundamentals", href: "/docs/algorithms/arrays/fundamentals" },
                    { label: "Mathematical Foundations", href: "/docs/algorithms/arrays/mathematical-foundations" },
                    { label: "Complexity Reference", href: "/docs/algorithms/arrays/complexity" },
                    { label: "Compare Algorithms", href: "/docs/algorithms/arrays/comparison" },
                    { label: "Choosing a Technique", href: "/docs/algorithms/arrays/choosing" },
                    { label: "Interview Preparation", href: "/docs/algorithms/arrays/interview-preparation" },
                    { label: "Practice Problems (60)", href: "/docs/algorithms/arrays/practice" },
                  ].map((res) => (
                    <Button key={res.href} asChild size="sm" variant="outline">
                      <Link href={res.href}>{res.label}</Link>
                    </Button>
                  ))}
                </div>
              </Stack>
            </InsetPanel>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}

export function ArraysDirectory() {
  const [groupFilter, setGroupFilter] = useState<string>("all")
  const registry = useMemo(() => getDocsAlgorithmRegistry(), [])
  const mappings = useMemo(
    () => buildAlgorithmDocMappings(registry, "arrays"),
    [registry],
  )
  const visible = useMemo(() => {
    if (groupFilter === "all") return mappings
    const group = ARRAY_LEARNING_GROUPS.find((g) => g.id === groupFilter)
    if (!group) return mappings
    const set = new Set(group.algorithmIds)
    return mappings.filter((m) => set.has(m.algorithmId))
  }, [mappings, groupFilter])

  return (
    <Stack gap={12} data-testid="arrays-directory">
      <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
        <Button
          size="sm"
          variant={groupFilter === "all" ? "primary" : "outline"}
          onClick={() => setGroupFilter("all")}
        >
          All ({mappings.length})
        </Button>
        {ARRAY_LEARNING_GROUPS.map((g) => (
          <Button
            key={g.id}
            size="sm"
            variant={groupFilter === g.id ? "primary" : "outline"}
            onClick={() => setGroupFilter(g.id)}
          >
            {g.title} ({g.algorithmIds.length})
          </Button>
        ))}
      </div>

      <ResponsiveGrid minimum={260} gap={12}>
        {visible.map((item) => {
          const def = registry.getProduction(item.algorithmId)!
          return (
            <Card key={item.algorithmId} variant="framed">
              <CardContent style={{ padding: "0.9rem" }}>
                <Stack gap={8}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.45rem" }}>
                    <strong style={{ fontSize: "0.96rem" }}>{item.name}</strong>
                    <Badge tone={item.difficulty === "beginner" ? "success" : "information"}>
                      {item.difficulty}
                    </Badge>
                  </div>
                  <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                    {def.description}
                  </Text>
                  <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                    Avg {def.complexity.averageTime ?? "—"} · Aux {def.complexity.auxiliarySpace ?? "—"}
                  </Text>
                  <div style={{ display: "flex", gap: "0.85rem", fontSize: "0.82rem" }}>
                    <Link href={item.documentationPath}>Read chapter</Link>
                    <Link href={item.visualizationPath}>Open Lab</Link>
                  </div>
                </Stack>
              </CardContent>
            </Card>
          )
        })}
      </ResponsiveGrid>
    </Stack>
  )
}

export function ArrayMemoryFundamentalsExplorer() {
  const [dimension, setDimension] = useState<"1d" | "2d">("1d")
  const [layoutOrder, setLayoutOrder] = useState<"row-major" | "col-major">("row-major")
  const [baseAddress, setBaseAddress] = useState(4096)
  const [elementSize, setElementSize] = useState<4 | 8>(4)
  const [selectedIdx, setSelectedIdx] = useState(2)
  const [selectedRow, setSelectedRow] = useState(1)
  const [selectedCol, setSelectedCol] = useState(2)
  const rows = 3
  const cols = 4

  const oneDAddr = computeSimulatedAddress({
    baseAddress,
    index: selectedIdx,
    elementSize,
  })
  const twoDOffset =
    layoutOrder === "row-major"
      ? selectedRow * cols + selectedCol
      : selectedCol * rows + selectedRow
  const twoDByteAddr = baseAddress + twoDOffset * elementSize

  return (
    <Card variant="framed" data-testid="array-memory-fundamentals-explorer">
      <CardHeader>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", width: "100%" }}>
          <strong style={{ fontSize: "0.98rem" }}>
            Simulated Memory Address Explorer (1D &amp; 2D)
          </strong>
          <Badge tone="note">Simulated educational addresses only</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
            <Button
              size="sm"
              variant={dimension === "1d" ? "primary" : "outline"}
              onClick={() => setDimension("1d")}
            >
              1D Linear Array
            </Button>
            <Button
              size="sm"
              variant={dimension === "2d" ? "primary" : "outline"}
              onClick={() => setDimension("2d")}
            >
              2D Matrix ({rows} x {cols})
            </Button>
            <Button
              size="sm"
              variant={elementSize === 4 ? "primary" : "outline"}
              onClick={() => setElementSize(4)}
            >
              w = 4B (int32)
            </Button>
            <Button
              size="sm"
              variant={elementSize === 8 ? "primary" : "outline"}
              onClick={() => setElementSize(8)}
            >
              w = 8B (int64)
            </Button>
            <Button
              size="sm"
              variant={baseAddress === 4096 ? "primary" : "outline"}
              onClick={() => setBaseAddress((b) => (b === 4096 ? 8192 : 4096))}
            >
              Base B = {baseAddress} (0x{baseAddress.toString(16).toUpperCase()})
            </Button>
          </div>

          {dimension === "1d" ? (
            <>
              <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                {[12, 7, 25, 9, 18, 4].map((val, idx) => {
                  const slot = computeSimulatedAddress({
                    baseAddress,
                    index: idx,
                    elementSize,
                  })
                  const active = idx === selectedIdx
                  return (
                    <Button
                      key={idx}
                      size="sm"
                      variant={active ? "primary" : "outline"}
                      onClick={() => setSelectedIdx(idx)}
                    >
                      A[{idx}]={val} · {slot.hex}
                    </Button>
                  )
                })}
              </div>
              <InsetPanel style={{ padding: "0.7rem" }}>
                <Text variant="body" style={{ fontSize: "0.86rem" }}>
                  <code>
                    Address(A[{selectedIdx}]) = {baseAddress} + {selectedIdx} &times; {elementSize} ={" "}
                    {oneDAddr.decimal} ({oneDAddr.hex})
                  </code>
                </Text>
              </InsetPanel>
            </>
          ) : (
            <>
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                <Button
                  size="sm"
                  variant={layoutOrder === "row-major" ? "primary" : "outline"}
                  onClick={() => setLayoutOrder("row-major")}
                >
                  Row-Major: B + (i &times; C + j) &times; w
                </Button>
                <Button
                  size="sm"
                  variant={layoutOrder === "col-major" ? "primary" : "outline"}
                  onClick={() => setLayoutOrder("col-major")}
                >
                  Column-Major: B + (j &times; R + i) &times; w
                </Button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(56px, 1fr))`, gap: "0.4rem" }}>
                {Array.from({ length: rows * cols }, (_, k) => {
                  const r = Math.floor(k / cols)
                  const c = k % cols
                  const active = r === selectedRow && c === selectedCol
                  return (
                    <Button
                      key={`${r}-${c}`}
                      size="sm"
                      variant={active ? "primary" : "outline"}
                      onClick={() => {
                        setSelectedRow(r)
                        setSelectedCol(c)
                      }}
                    >
                      [{r}][{c}]
                    </Button>
                  )
                })}
              </div>
              <InsetPanel style={{ padding: "0.7rem" }}>
                <Text variant="body" style={{ fontSize: "0.86rem" }}>
                  <code>
                    {layoutOrder === "row-major"
                      ? `Address(A[${selectedRow}][${selectedCol}]) = ${baseAddress} + (${selectedRow} * ${cols} + ${selectedCol}) * ${elementSize}`
                      : `Address(A[${selectedRow}][${selectedCol}]) = ${baseAddress} + (${selectedCol} * ${rows} + ${selectedRow}) * ${elementSize}`}{" "}
                    = {twoDByteAddr} (0x{twoDByteAddr.toString(16).toUpperCase()})
                  </code>
                </Text>
              </InsetPanel>
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

export function ArrayMathInverseExplorer() {
  const presets: { label: string; values: number[] }[] = [
    { label: "Classic [3, 1, 4, 2, 5]", values: [3, 1, 4, 2, 5] },
    { label: "Signed [-2, 5, 0, -3, 4]", values: [-2, 5, 0, -3, 4] },
    { label: "Constant [10, 10, 10, 10, 10]", values: [10, 10, 10, 10, 10] },
  ]
  const [presetIdx, setPresetIdx] = useState(0)
  const [rangeDelta, setRangeDelta] = useState(3)
  const [rangeL, setRangeL] = useState(1)
  const [rangeR, setRangeR] = useState(3)

  const a = presets[presetIdx]!.values
  const n = a.length

  const computed = useMemo(() => {
    const p: number[] = [0]
    for (let i = 0; i < n; i++) p.push(p[i]! + a[i]!)

    const s: number[] = new Array(n + 1).fill(0)
    for (let i = n - 1; i >= 0; i--) s[i] = a[i]! + s[i + 1]!

    const d: number[] = new Array(n + 1).fill(0)
    if (n > 0) {
      d[0] = a[0]!
      for (let i = 1; i < n; i++) d[i] = a[i]! - a[i - 1]!
      d[n] = -a[n - 1]!
    }

    const dUpdated = [...d]
    dUpdated[rangeL] = (dUpdated[rangeL] ?? 0) + rangeDelta
    dUpdated[rangeR + 1] = (dUpdated[rangeR + 1] ?? 0) - rangeDelta

    const reconstructed: number[] = []
    let acc = 0
    for (let i = 0; i < n; i++) {
      acc += dUpdated[i]!
      reconstructed.push(acc)
    }

    const prefixRangeSum = p[rangeR + 1]! - p[rangeL]!
    const suffixRangeSum = s[rangeL]! - s[rangeR + 1]!
    const dSum = dUpdated.reduce((sum, x) => sum + x, 0)

    return { p, s, d, dUpdated, reconstructed, prefixRangeSum, suffixRangeSum, dSum }
  }, [a, n, rangeDelta, rangeL, rangeR])

  return (
    <Card variant="framed" data-testid="array-math-inverse-explorer">
      <CardHeader>
        <strong style={{ fontSize: "1rem" }}>
          Unified Prefix / Suffix / Difference Inverse Explorer
        </strong>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {presets.map((pr, idx) => (
              <Button
                key={pr.label}
                size="sm"
                variant={presetIdx === idx ? "primary" : "outline"}
                onClick={() => setPresetIdx(idx)}
              >
                {pr.label}
              </Button>
            ))}
            <Button
              size="sm"
              variant="outline"
              onClick={() => setRangeDelta((d) => (d === 3 ? 5 : d === 5 ? -2 : 3))}
            >
              Toggle &Delta; ({rangeDelta >= 0 ? `+${rangeDelta}` : rangeDelta} on [{rangeL}, {rangeR}])
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setRangeL((prev) => (prev === 1 ? 0 : 1))
                setRangeR((prev) => (prev === 3 ? 4 : 3))
              }}
            >
              Range [{rangeL}, {rangeR}]
            </Button>
          </div>

          <div className="rabit-algo-matrix-scroll">
            <Table label="Prefix, Suffix, and Difference arrays compared">
              <TableHeader>
                <TableRow>
                  <TableCell header>Index</TableCell>
                  {computed.p.map((_, idx) => (
                    <TableCell key={idx} header>{idx}</TableCell>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell><strong>Original A</strong></TableCell>
                  {a.map((v, idx) => (
                    <TableCell key={idx}>{v}</TableCell>
                  ))}
                  <TableCell>—</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell><strong>Prefix P</strong></TableCell>
                  {computed.p.map((v, idx) => (
                    <TableCell key={idx}>{v}</TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell><strong>Suffix S</strong></TableCell>
                  {computed.s.map((v, idx) => (
                    <TableCell key={idx}>{v}</TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell><strong>Difference D</strong></TableCell>
                  {computed.d.map((v, idx) => (
                    <TableCell key={idx}>{v}</TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell><strong>Updated D&apos;</strong></TableCell>
                  {computed.dUpdated.map((v, idx) => (
                    <TableCell key={idx}>{v}</TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell><strong>Reconstructed A&apos;</strong></TableCell>
                  {computed.reconstructed.map((v, idx) => (
                    <TableCell key={idx}>{v}</TableCell>
                  ))}
                  <TableCell>sum(D&apos;)={computed.dSum}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>

          <InsetPanel style={{ padding: "0.7rem" }}>
            <Text variant="body" style={{ fontSize: "0.85rem" }}>
              Range query [{rangeL}, {rangeR}]:{" "}
              <code>
                P[{rangeR + 1}] - P[{rangeL}] = {computed.prefixRangeSum}
              </code>{" "}
              &equiv;{" "}
              <code>
                S[{rangeL}] - S[{rangeR + 1}] = {computed.suffixRangeSum}
              </code>{" "}
              &middot; Total telescoping conservation{" "}
              <code>
                sum(D&apos;) = {computed.dSum}
              </code>
            </Text>
          </InsetPanel>
        </Stack>
      </CardContent>
    </Card>
  )
}
