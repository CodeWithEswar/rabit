"use client"

import {
  HASH_SEARCH_CLASSIC_VALUES,
  HASH_SEARCH_SCENARIO_PRESETS,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  InsetPanel,
  Stack,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Text,
} from "@rabit/ui"
import katex from "katex"
import "katex/dist/katex.min.css"
import { useMemo, useState } from "react"
import {
  useInsideVisualizationCanvasToolbar,
  VisualizationViewOptions,
} from "../../components/visualization-view-options"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"

interface HashSearchVisualizationProps {
  state: UniversalVisualizationState
  onSeekStep?: (stepIndex: number) => void
}

function getBucketTone(
  status: string,
): "note" | "information" | "warning" | "success" | "danger" {
  switch (status) {
    case "match":
      return "success"
    case "collision":
      return "warning"
    case "miss":
      return "danger"
    case "inserting":
    case "active":
      return "information"
    default:
      return "note"
  }
}

export function HashSearchVisualization({
  state,
  onSeekStep,
}: HashSearchVisualizationProps) {
  const insideCanvasToolbar = useInsideVisualizationCanvasToolbar()
  const {
    showBuckets,
    showHashFormula,
    showLoadFactor,
    showCollisionPath,
    showIndices,
  } = useResolvedVisualizationOptions("hash-based-search")

  const hs = state.hashSearchState
  const formulaHtml = useMemo(() => {
    if (!hs) return ""
    const key =
      hs.phase === "lookup" || hs.phase === "completed"
        ? hs.target
        : hs.activeInputIndex !== null
          ? (state.items[hs.activeInputIndex]?.value ?? hs.target)
          : hs.target
    const h = ((key % hs.capacity) + hs.capacity) % hs.capacity
    return katex.renderToString(
      String.raw`h(${key})=\left((${key}\bmod ${hs.capacity})+${hs.capacity}\right)\bmod ${hs.capacity}=${h},\quad \alpha=\frac{${hs.n}}{${hs.capacity}}=${hs.loadFactor.toFixed(2)}`,
      { displayMode: false, throwOnError: false, strict: false },
    )
  }, [hs, state.items])

  if (!hs) {
    return (
      <InsetPanel>
        <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
          Hash table state unavailable for current renderer.
        </Text>
      </InsetPanel>
    )
  }

  return (
    <div data-testid="hash-based-search-visualization">
      <Stack gap={12}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
            <Badge
              tone={
                hs.phase === "completed"
                  ? hs.result?.found
                    ? "success"
                    : "danger"
                  : hs.phase === "lookup"
                    ? "information"
                    : "note"
              }
            >
              Phase:{" "}
              {hs.phase === "ready"
                ? "Ready"
                : hs.phase === "building"
                  ? "Building hash table"
                  : hs.phase === "lookup"
                    ? "Key lookup"
                    : hs.result?.found
                      ? `Found @ index ${hs.result.index}`
                      : "Not found (-1)"}
            </Badge>
            <Badge tone="note">
              {hs.strategy === "separate-chaining"
                ? "Separate chaining"
                : "Linear probing"}
            </Badge>
            {showLoadFactor && (
              <Badge tone="information">
                m = {hs.capacity} · α = {hs.loadFactor.toFixed(2)}
              </Badge>
            )}
          </div>
          {!insideCanvasToolbar && (
            <VisualizationViewOptions algorithmId="hash-based-search" />
          )}
        </div>

        {showHashFormula && formulaHtml && (
          <div
            style={{
              padding: "0.55rem 0.75rem",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--border)",
              background: "var(--surface-recessed)",
              overflowX: "auto",
            }}
            dangerouslySetInnerHTML={{ __html: formulaHtml }}
          />
        )}

        {/* Source Input Collection Strip */}
        <InsetPanel>
          <Stack gap={8}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem" }}>
              <span className="rabit-algo-kicker">Source Collection (n = {hs.n})</span>
              <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}>
                target = {hs.target}
              </span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
              {state.items.length === 0 ? (
                <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
                  [] Empty input collection
                </Text>
              ) : (
                state.items.map((item, idx) => {
                  const isMatched = hs.result?.found && hs.result.index === idx
                  const isActive = hs.activeInputIndex === idx
                  return (
                    <div
                      key={item.id}
                      style={{
                        minWidth: "2.75rem",
                        padding: "0.35rem 0.5rem",
                        borderRadius: "var(--radius-sm)",
                        border: isMatched
                          ? "2px solid var(--viz-state-done, #22c55e)"
                          : isActive
                            ? "2px solid var(--viz-state-active, #3b82f6)"
                            : "1px solid var(--border)",
                        background: isMatched
                          ? "color-mix(in srgb, var(--viz-state-done, #22c55e) 15%, var(--surface))"
                          : isActive
                            ? "color-mix(in srgb, var(--viz-state-active, #3b82f6) 14%, var(--surface))"
                            : "var(--surface-recessed)",
                        textAlign: "center",
                      }}
                    >
                      <div style={{ fontWeight: 700, fontFamily: "var(--font-mono)" }}>
                        {item.value}
                      </div>
                      {showIndices && (
                        <div style={{ fontSize: "0.68rem", color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}>
                          i={idx}
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </Stack>
        </InsetPanel>

        {/* Hash Table Bucket Matrix */}
        {showBuckets && (
          <InsetPanel>
            <Stack gap={8}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.4rem" }}>
                <span className="rabit-algo-kicker">
                  Hash Table Buckets (0 .. {hs.capacity - 1})
                </span>
                {hs.targetHash !== null && (
                  <Badge tone="information">h({hs.target}) = bucket {hs.targetHash}</Badge>
                )}
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 10.5rem), 1fr))",
                  gap: "0.55rem",
                }}
              >
                {hs.buckets.map((bucket) => {
                  const isTargetBucket = hs.targetHash === bucket.bucketIndex
                  const borderColor =
                    bucket.status === "match"
                      ? "var(--viz-state-done, #22c55e)"
                      : bucket.status === "collision"
                        ? "var(--viz-state-compare, #eab308)"
                        : bucket.status === "miss"
                          ? "var(--danger, #ef4444)"
                          : bucket.status === "active" || bucket.status === "inserting"
                            ? "var(--viz-state-active, #3b82f6)"
                            : isTargetBucket
                              ? "var(--border-strong)"
                              : "var(--border)"
                  return (
                    <div
                      key={bucket.bucketIndex}
                      data-testid={`hash-bucket-${bucket.bucketIndex}`}
                      style={{
                        padding: "0.55rem 0.65rem",
                        borderRadius: "var(--radius-md)",
                        border: `1.5px solid ${borderColor}`,
                        background: "var(--surface-recessed)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "0.4rem",
                          gap: "0.35rem",
                        }}
                      >
                        <strong style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}>
                          B[{bucket.bucketIndex}]
                        </strong>
                        <Badge tone={getBucketTone(bucket.status)}>
                          {bucket.status}
                        </Badge>
                      </div>
                      {bucket.entries.length === 0 ? (
                        <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}>
                          empty
                        </div>
                      ) : (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
                          {bucket.entries.map((entry, pos) => (
                            <span
                              key={`${entry.sourceIndex}-${pos}`}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "0.25rem",
                                padding: "0.18rem 0.42rem",
                                borderRadius: "var(--radius-sm)",
                                border:
                                  hs.result?.found && hs.result.index === entry.sourceIndex
                                    ? "1.5px solid var(--viz-state-done, #22c55e)"
                                    : "1px solid var(--border)",
                                background: "var(--surface)",
                                fontSize: "0.76rem",
                                fontFamily: "var(--font-mono)",
                              }}
                            >
                              <strong>{entry.key}</strong>
                              <span style={{ color: "var(--text-secondary)" }}>
                                @{entry.sourceIndex}
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </Stack>
          </InsetPanel>
        )}

        {/* Separated Construction vs Lookup Metrics */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 8.5rem), 1fr))",
            gap: "0.55rem",
          }}
        >
          <StatCard
            label="Build insertions"
            value={String(hs.buildStats.insertions)}
            description={`${hs.buildStats.collisions} build collisions`}
          />
          <StatCard
            label="Lookup hashes"
            value={String(hs.lookupStats.hashEvaluations)}
            description="Target h(k) eval"
          />
          <StatCard
            label="Buckets inspected"
            value={String(hs.lookupStats.bucketInspections)}
            description={`${hs.lookupStats.comparisons} key comparison(s)`}
          />
          <StatCard
            label="Lookup collisions"
            value={String(hs.lookupStats.collisions)}
            description={hs.strategy === "separate-chaining" ? "Chain misses" : "Slot probes"}
          />
        </div>

        {/* Probe History */}
        {showCollisionPath && hs.history.length > 0 && (
          <div style={{ maxWidth: "100%", overflowX: "auto" }}>
            <Table label="Hash Construction & Lookup History">
              <TableHeader>
                <TableRow>
                  <TableCell header>Phase</TableCell>
                  <TableCell header>Key / Target</TableCell>
                  <TableCell header>h(k)</TableCell>
                  <TableCell header>Bucket</TableCell>
                  <TableCell header>Step detail</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {hs.history.slice(-10).map((entry) => (
                  <TableRow
                    key={entry.id}
                    onClick={onSeekStep ? () => onSeekStep(entry.stepIndex) : undefined}
                    style={onSeekStep ? { cursor: "pointer" } : undefined}
                  >
                    <TableCell>
                      <Badge tone={entry.phase === "build" ? "note" : "information"}>
                        {entry.phase}
                      </Badge>
                    </TableCell>
                    <TableCell>{entry.key}</TableCell>
                    <TableCell>{entry.hash}</TableCell>
                    <TableCell>{entry.bucketIndex}</TableCell>
                    <TableCell>{entry.detail}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Stack>
    </div>
  )
}

export function HashSearchStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const hs = state.hashSearchState
  if (!hs) return null
  return (
    <InsetPanel>
      <Stack gap={8}>
        <span className="rabit-algo-kicker">Hash Table Telemetry</span>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.45rem", fontSize: "0.8rem" }}>
          <div>Capacity (m): <strong>{hs.capacity}</strong></div>
          <div>Load factor (α): <strong>{hs.loadFactor.toFixed(2)}</strong></div>
          <div>Build inserts: <strong>{hs.buildStats.insertions}</strong></div>
          <div>Lookup checks: <strong>{hs.lookupStats.comparisons}</strong></div>
        </div>
      </Stack>
    </InsetPanel>
  )
}

export function HashSearchExplanation({
  onLoadScenario,
}: {
  onLoadScenario?: (
    values: number[],
    target: number,
    strategy?: "separate-chaining" | "linear-probing",
  ) => void
}) {
  return (
    <Stack gap={12}>
      <InsetPanel>
        <Stack gap={8}>
          <strong>Two-Phase Execution: Table Construction vs. Lookup</strong>
          <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
            Unlike sorting-dependent search algorithms, Hash-based Search scans the unsorted input once during table construction (O(n) expected) and maps keys via h(k) = ((k mod m) + m) mod m so repeated exact-match queries inspect Θ(1 + α) expected entries.
          </Text>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
            {HASH_SEARCH_SCENARIO_PRESETS.slice(0, 4).map((preset) => (
              <Button
                key={preset.id}
                size="sm"
                variant="secondary"
                onClick={() =>
                  onLoadScenario?.(preset.values, preset.target, preset.strategy)
                }
              >
                Load: {preset.label}
              </Button>
            ))}
          </div>
        </Stack>
      </InsetPanel>
    </Stack>
  )
}

export function HashSearchComplexityExplorer({
  arrayLength = HASH_SEARCH_CLASSIC_VALUES.length,
}: {
  arrayLength?: number
}) {
  const [capacity, setCapacity] = useState(7)
  const alpha = capacity > 0 ? (arrayLength / capacity).toFixed(2) : "0"
  return (
    <InsetPanel>
      <Stack gap={12}>
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
          <strong>Load Factor &amp; Cost Explorer (n = {arrayLength})</strong>
          <div style={{ display: "flex", gap: "0.35rem" }}>
            {[5, 7, 11, 17].map((m) => (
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
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: "0.5rem" }}>
          <StatCard label="Load factor α = n/m" value={alpha} />
          <StatCard label="Build cost" value={`Θ(${arrayLength})`} description="One-time O(n)" />
          <StatCard label="Expected lookup" value={`~${(1 + Number(alpha) / 2).toFixed(2)}`} description="Θ(1 + α)" />
          <StatCard label="Total storage" value={`${arrayLength + capacity}`} description="Θ(n + m) slots" />
        </div>
      </Stack>
    </InsetPanel>
  )
}

export function HashSearchChallenge({
  onLoadScenario,
}: {
  onLoadScenario?: (values: number[], target: number) => void
}) {
  const [selected, setSelected] = useState<number | null>(null)
  const options = ["Bucket 0 (earliest key index 0)", "Bucket 3 (colliding key index 3)", "Returns -1 without probing", "Shifts remaining array indices"]
  const correctIdx = 0
  return (
    <InsetPanel>
      <Stack gap={8}>
        <strong>Quick Check — Collision Cluster Bucket Mapping</strong>
        <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
          With m = 7 and keys [7, 14, 21, 28, 10, 17, 3], where does key 28 hash cleanly?
        </Text>
        <div style={{ display: "grid", gap: "0.4rem" }}>
          {options.map((opt, idx) => (
            <Button
              key={opt}
              size="sm"
              variant={selected === idx ? (idx === correctIdx ? "primary" : "outline") : "secondary"}
              onClick={() => setSelected(idx)}
              style={{ justifyContent: "flex-start" }}
            >
              {opt}
            </Button>
          ))}
        </div>
        {selected !== null && (
          <Text variant="small" style={{ margin: 0, color: selected === correctIdx ? "var(--viz-state-done, #22c55e)" : "var(--danger, #ef4444)" }}>
            {selected === correctIdx
              ? "Correct: 28 mod 7 = 0, so lookup checks bucket 0 (entries 7 -> 14 -> 21 -> 28 at index 3)."
              : "Check again: 28 is divisible by 7, so h(28) = 0."}
          </Text>
        )}
        <div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onLoadScenario?.([7, 14, 21, 28, 10, 17, 3], 28)}
          >
            Load collision cluster in Lab
          </Button>
        </div>
      </Stack>
    </InsetPanel>
  )
}
