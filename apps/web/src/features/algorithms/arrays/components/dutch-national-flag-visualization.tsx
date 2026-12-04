"use client"

import type {
  DNFVisualizationState,
  UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import { DNF_COMPLEXITY_TABLE } from "@rabit/algorithm-engine"
import { Badge, Button, Card, InsetPanel, Stack, Text } from "@rabit/ui"
import { useState } from "react"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"

export interface DutchNationalFlagVisualizationProps {
  state: UniversalVisualizationState
  rendererMode?: "dutch-national-flag" | "array-bars" | "array-memory"
  onSeekStep?: (stepIndex: number) => void
}

type RegionKind = "less" | "equal" | "unknown" | "greater"

function getRegionForIndex(
  idx: number,
  low: number,
  mid: number,
  high: number,
  phase: DNFVisualizationState["phase"],
): RegionKind {
  if (idx < low) return "less"
  if (idx < mid) return "equal"
  if (idx <= high && phase !== "completed") return "unknown"
  return "greater"
}

const REGION_META: Record<
  RegionKind,
  {
    shortLabel: string
    name: string
    border: string
    bg: string
    badgeTone: "information" | "success" | "note" | "warning"
  }
> = {
  less: {
    shortLabel: "< p",
    name: "Less than pivot",
    border: "var(--accent, #2563eb)",
    bg: "color-mix(in srgb, var(--accent, #2563eb) 11%, var(--surface-elevated, #15171c))",
    badgeTone: "information",
  },
  equal: {
    shortLabel: "= p",
    name: "Equal to pivot",
    border: "#16a34a",
    bg: "color-mix(in srgb, #16a34a 11%, var(--surface-elevated, #15171c))",
    badgeTone: "success",
  },
  unknown: {
    shortLabel: "?",
    name: "Unclassified",
    border: "var(--border-strong, #52525b)",
    bg: "var(--surface-elevated, #181a20)",
    badgeTone: "note",
  },
  greater: {
    shortLabel: "> p",
    name: "Greater than pivot",
    border: "#d97706",
    bg: "color-mix(in srgb, #d97706 11%, var(--surface-elevated, #15171c))",
    badgeTone: "warning",
  },
}

function getPointerGroupings(low: number, mid: number, high: number, n: number) {
  const groups = new Map<number, string[]>()
  const add = (idx: number, label: string) => {
    const existing = groups.get(idx) ?? []
    existing.push(label)
    groups.set(idx, existing)
  }
  add(low, "low")
  add(mid, "mid")
  add(high, "high")

  const beforeStart = groups.get(-1) ?? []
  const afterEnd = groups.get(n) ?? []

  return { groups, beforeStart, afterEnd }
}

export function DutchNationalFlagVisualization({
  state,
  rendererMode = "dutch-national-flag",
}: DutchNationalFlagVisualizationProps) {
  const dnf = state.dnfState
  const opts = useResolvedVisualizationOptions("dutch-national-flag")
  const showIndices = opts.showIndices !== false
  const showElementIds = opts.showElementIds !== false
  const showBoundaryMarkers = opts.showBoundaryMarkers !== false
  const showUnknownProgress = opts.showUnknownProgress !== false
  const showSwapArcs = opts.showSwapArcs !== false
  const showSelfSwapSkips = opts.showSelfSwapSkips !== false
  const showClassificationDecision = opts.showClassificationDecision !== false
  const showOperationMetrics = opts.showOperationMetrics !== false
  const showInvariant = opts.showInvariant !== false

  if (!dnf) {
    return (
      <InsetPanel style={{ padding: "0.75rem" }}>
        <Text variant="body" style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
          No Dutch National Flag state initialized.
        </Text>
      </InsetPanel>
    )
  }

  const n = dnf.elements.length
  const unknownCount =
    dnf.phase === "completed" ? 0 : Math.max(0, dnf.high - dnf.mid + 1)
  const classifiedCount = Math.max(0, n - unknownCount)
  const lessCount = dnf.low
  const equalCount = Math.max(0, dnf.mid - dnf.low)
  const greaterCount =
    dnf.phase === "completed"
      ? Math.max(0, n - dnf.mid)
      : Math.max(0, n - (dnf.high + 1))

  const { groups, beforeStart, afterEnd } = getPointerGroupings(
    dnf.low,
    dnf.mid,
    dnf.high,
    n,
  )

  return (
    <Stack gap={12} data-testid="dnf-visualization">
      <Card>
        <div style={{ padding: "0.95rem", display: "grid", gap: "0.85rem" }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "0.5rem",
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
              <span className="rabit-algo-kicker">
                Three-Way Partition · Pivot = {dnf.pivot}
              </span>
              <Badge tone="information">
                {dnf.variant === "canonical"
                  ? "Canonical In-Place"
                  : dnf.variant === "counting-overwrite"
                    ? "Counting 2-Pass"
                    : "Stable 3-Bucket"}
              </Badge>
              <Badge tone={dnf.phase === "completed" ? "success" : "note"}>
                {dnf.phase === "completed"
                  ? "Completed"
                  : rendererMode === "array-bars"
                    ? "Bar View"
                    : "Scanning"}
              </Badge>
            </div>
            <Text variant="caption" style={{ fontSize: "0.8rem" }}>
              Pointers: low={dnf.low} · mid={dnf.mid} · high={dnf.high}
            </Text>
          </div>

          {showBoundaryMarkers && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
                gap: "0.45rem",
              }}
            >
              {[
                {
                  kind: "less" as RegionKind,
                  range: `[0, ${dnf.low})`,
                  count: lessCount,
                },
                {
                  kind: "equal" as RegionKind,
                  range: `[${dnf.low}, ${dnf.mid})`,
                  count: equalCount,
                },
                {
                  kind: "unknown" as RegionKind,
                  range:
                    dnf.phase === "completed"
                      ? `[${dnf.mid}, ${dnf.mid})`
                      : `[${dnf.mid}, ${dnf.high + 1})`,
                  count: unknownCount,
                },
                {
                  kind: "greater" as RegionKind,
                  range:
                    dnf.phase === "completed"
                      ? `[${dnf.mid}, ${n})`
                      : `[${dnf.high + 1}, ${n})`,
                  count: greaterCount,
                },
              ].map((reg) => {
                const meta = REGION_META[reg.kind]
                return (
                  <div
                    key={reg.kind}
                    style={{
                      padding: "0.45rem 0.6rem",
                      borderRadius: "8px",
                      border: `1px solid ${meta.border}`,
                      background: meta.bg,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.4rem",
                    }}
                  >
                    <div style={{ display: "grid", gap: "0.1rem" }}>
                      <span style={{ fontSize: "0.73rem", fontWeight: 700 }}>
                        {meta.name}
                      </span>
                      <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                        {meta.shortLabel} · {reg.range}
                      </span>
                    </div>
                    <Badge tone={reg.count === 0 ? "note" : meta.badgeTone}>
                      {reg.count === 0 ? "Empty" : reg.count}
                    </Badge>
                  </div>
                )
              })}
            </div>
          )}

          {showUnknownProgress && n > 0 && (
            <div style={{ display: "grid", gap: "0.3rem" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.78rem",
                  color: "var(--text-secondary)",
                }}
              >
                <span>
                  Classified: <strong>{classifiedCount}</strong> / {n}
                </span>
                <span>
                  Remaining unknown U = high - mid + 1 ={" "}
                  <strong>{unknownCount}</strong>
                </span>
              </div>
              <div
                style={{
                  height: "8px",
                  borderRadius: "999px",
                  background: "var(--surface-inset, #262933)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${Math.round((classifiedCount / Math.max(1, n)) * 100)}%`,
                    height: "100%",
                    background: "#16a34a",
                    transition: "width 180ms ease",
                  }}
                />
              </div>
            </div>
          )}

          {n === 0 ? (
            <InsetPanel style={{ padding: "0.85rem" }}>
              <Text variant="body" style={{ fontSize: "0.875rem" }}>
                Empty array [] — low = 0, mid = 0, high = -1. Condition mid &le; high is false immediately, so zero elements are read or swapped.
              </Text>
            </InsetPanel>
          ) : (
            <div
              style={{
                overflowX: "auto",
                paddingBottom: "0.25rem",
              }}
            >
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "flex-end",
                  gap: "0.5rem",
                  minWidth: "100%",
                  paddingTop: "0.35rem",
                }}
              >
                {beforeStart.length > 0 && (
                  <div
                    style={{
                      display: "grid",
                      justifyItems: "center",
                      gap: "0.25rem",
                      padding: "0.35rem",
                    }}
                  >
                    <Badge tone="warning">{beforeStart.join("=")} = -1</Badge>
                    <span style={{ fontSize: "0.7rem", color: "var(--text-secondary)" }}>
                      index -1
                    </span>
                  </div>
                )}

                {dnf.elements.map((el, idx) => {
                  const region = getRegionForIndex(
                    idx,
                    dnf.low,
                    dnf.mid,
                    dnf.high,
                    dnf.phase,
                  )
                  const meta = REGION_META[region]
                  const isSwapped =
                    showSwapArcs &&
                    dnf.swapInfo &&
                    !dnf.swapInfo.skipped &&
                    (dnf.swapInfo.a === idx || dnf.swapInfo.b === idx)
                  const isActive = dnf.activeIndex === idx
                  const ptrs = groups.get(idx) ?? []
                  const tag = dnf.elementTags[el.id] ?? `${el.value}`

                  return (
                    <div
                      key={`${el.id}-${idx}`}
                      data-testid={`dnf-cell-${idx}`}
                      style={{
                        minWidth: "60px",
                        display: "grid",
                        justifyItems: "center",
                        gap: "0.3rem",
                      }}
                    >
                      {rendererMode === "array-bars" && (
                        <div
                          style={{
                            width: "24px",
                            height: `${Math.max(18, Math.min(72, Math.abs(el.value) * 14 + 22))}px`,
                            borderRadius: "4px 4px 0 0",
                            background: meta.border,
                            opacity: 0.85,
                          }}
                        />
                      )}
                      <div
                        style={{
                          width: "100%",
                          padding: "0.5rem 0.4rem",
                          borderRadius: "8px",
                          border: `${isActive || isSwapped ? "2px" : "1px"} solid ${
                            isSwapped ? "#e11d48" : isActive ? "#0ea5e9" : meta.border
                          }`,
                          background: meta.bg,
                          display: "grid",
                          justifyItems: "center",
                          gap: "0.18rem",
                          boxShadow: isSwapped
                            ? "0 0 0 2px color-mix(in srgb, #e11d48 28%, transparent)"
                            : undefined,
                        }}
                      >
                        <span
                          style={{
                            fontSize: "0.66rem",
                            fontWeight: 700,
                            letterSpacing: "0.02em",
                            color: "var(--text-secondary)",
                          }}
                        >
                          {meta.shortLabel}
                        </span>
                        <strong style={{ fontSize: "1.02rem" }}>{el.value}</strong>
                        {showElementIds && (
                          <span
                            style={{
                              fontSize: "0.68rem",
                              fontFamily: "var(--font-mono, monospace)",
                              color: "var(--text-secondary)",
                            }}
                          >
                            {tag}
                          </span>
                        )}
                      </div>
                      {showIndices && (
                        <span
                          style={{
                            fontSize: "0.72rem",
                            color: "var(--text-secondary)",
                          }}
                        >
                          [{idx}]
                        </span>
                      )}
                      <div
                        style={{
                          minHeight: "1.55rem",
                          display: "flex",
                          flexWrap: "wrap",
                          justifyContent: "center",
                          gap: "0.2rem",
                        }}
                      >
                        {ptrs.length > 0 && (
                          <Badge
                            tone={
                              ptrs.includes("mid")
                                ? "information"
                                : ptrs.includes("low")
                                  ? "success"
                                  : "warning"
                            }
                          >
                            {ptrs.join("=")}
                          </Badge>
                        )}
                      </div>
                    </div>
                  )
                })}

                {afterEnd.length > 0 && (
                  <div
                    style={{
                      display: "grid",
                      justifyItems: "center",
                      gap: "0.25rem",
                      padding: "0.35rem",
                    }}
                  >
                    <Badge tone="success">{afterEnd.join("=")} = {n}</Badge>
                    <span style={{ fontSize: "0.7rem", color: "var(--text-secondary)" }}>
                      index {n}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {showClassificationDecision && dnf.lastOperationDetails && (
            <InsetPanel style={{ padding: "0.7rem 0.85rem" }}>
              <div style={{ display: "grid", gap: "0.35rem" }}>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.4rem",
                  }}
                >
                  <strong style={{ fontSize: "0.9rem" }}>
                    {dnf.lastOperationDetails.title}
                  </strong>
                  <Badge
                    tone={
                      dnf.classification === "less"
                        ? "information"
                        : dnf.classification === "equal"
                          ? "success"
                          : dnf.classification === "greater"
                            ? "warning"
                            : "note"
                    }
                  >
                    {dnf.lastOperationDetails.formula}
                  </Badge>
                </div>
                <Text variant="body" style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                  {dnf.lastOperationDetails.detail}
                </Text>
                {showSelfSwapSkips && dnf.swapInfo && (
                  <Text
                    variant="caption"
                    style={{
                      fontSize: "0.78rem",
                      color: dnf.swapInfo.skipped
                        ? "var(--text-secondary)"
                        : "var(--accent, #2563eb)",
                    }}
                  >
                    {dnf.swapInfo.skipped ? "Self-swap skipped: " : "Swap executed: "}
                    {dnf.swapInfo.note}
                  </Text>
                )}
              </div>
            </InsetPanel>
          )}
        </div>
      </Card>

      {dnf.variant === "counting-overwrite" && dnf.countingBuckets && (
        <Card>
          <div style={{ padding: "0.85rem", display: "grid", gap: "0.6rem" }}>
            <span className="rabit-algo-kicker">
              Counting 2-Pass Frequency Buckets (Identity Overwrite)
            </span>
            <div className="rabit-algo-stat-grid">
              {([0, 1, 2] as const).map((val) => (
                <div key={val} className="rabit-algo-stat-card">
                  <span className="rabit-algo-kicker">count[{val}]</span>
                  <strong>{dnf.countingBuckets![val]}</strong>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}

      {dnf.variant === "stable-buckets" && dnf.stableBuckets && (
        <Card>
          <div style={{ padding: "0.85rem", display: "grid", gap: "0.6rem" }}>
            <span className="rabit-algo-kicker">
              Stable 3-Bucket Reference Storage (Θ(n) Aux Space)
            </span>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "0.5rem",
              }}
            >
              {(["less", "equal", "greater"] as const).map((bKey) => {
                const list = dnf.stableBuckets![bKey]
                return (
                  <InsetPanel key={bKey} style={{ padding: "0.6rem" }}>
                    <div style={{ display: "grid", gap: "0.3rem" }}>
                      <span className="rabit-algo-kicker">
                        {bKey} ({list.length})
                      </span>
                      <Text variant="caption" style={{ fontSize: "0.8rem" }}>
                        {list.length === 0
                          ? "[]"
                          : list
                              .map((el) => dnf.elementTags[el.id] ?? `${el.value}`)
                              .join(", ")}
                      </Text>
                    </div>
                  </InsetPanel>
                )
              })}
            </div>
          </div>
        </Card>
      )}

      {showOperationMetrics && (
        <div className="rabit-algo-stat-grid">
          <div className="rabit-algo-stat-card">
            <span className="rabit-algo-kicker">Iterations</span>
            <strong>{dnf.metrics.iterations}</strong>
          </div>
          <div className="rabit-algo-stat-card">
            <span className="rabit-algo-kicker">Value cmp</span>
            <strong>{dnf.metrics.totalValueComparisons}</strong>
          </div>
          <div className="rabit-algo-stat-card">
            <span className="rabit-algo-kicker">Phys swaps</span>
            <strong>{dnf.metrics.physicalSwaps}</strong>
          </div>
          <div className="rabit-algo-stat-card">
            <span className="rabit-algo-kicker">Self skips</span>
            <strong>{dnf.metrics.skippedSelfSwaps}</strong>
          </div>
          <div className="rabit-algo-stat-card">
            <span className="rabit-algo-kicker">Reads / Writes</span>
            <strong>
              {dnf.metrics.totalReads} / {dnf.metrics.writes}
            </strong>
          </div>
        </div>
      )}

      {showInvariant && dnf.invariant && (
        <Card>
          <div style={{ padding: "0.85rem", display: "grid", gap: "0.55rem" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "0.5rem",
              }}
            >
              <span className="rabit-algo-kicker">Loop Invariant Status</span>
              <Badge tone={dnf.invariant.holds ? "success" : "danger"}>
                {dnf.invariant.holds ? "Holds" : "Violated"}
              </Badge>
            </div>
            <Text variant="body" style={{ fontSize: "0.84rem" }}>
              {dnf.invariant.label} — {dnf.invariant.detail}
            </Text>
            <div style={{ display: "grid", gap: "0.3rem" }}>
              {dnf.invariant.checks.map((chk) => (
                <div
                  key={chk.label}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.5rem",
                    fontSize: "0.78rem",
                  }}
                >
                  <span>{chk.label}</span>
                  <Badge tone={chk.holds ? "success" : "danger"}>
                    {chk.holds ? chk.detail : "Failed"}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}
    </Stack>
  )
}

export function DutchNationalFlagStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const dnf = state.dnfState
  if (!dnf) return null
  return (
    <Card>
      <div style={{ padding: "0.75rem", display: "grid", gap: "0.45rem" }}>
        <span className="rabit-algo-kicker">DNF Execution Status</span>
        <Text variant="caption" style={{ fontSize: "0.8rem" }}>
          Mode: <strong>{dnf.mode}</strong> · Variant: <strong>{dnf.variant}</strong> · Pivot:{" "}
          <strong>{dnf.pivot}</strong>
        </Text>
        <Text variant="caption" style={{ fontSize: "0.8rem" }}>
          low={dnf.low} · mid={dnf.mid} · high={dnf.high} · remaining unknown=
          {dnf.metrics.remainingUnknown}
        </Text>
        {dnf.summary && (
          <Text variant="caption" style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
            {dnf.summary}
          </Text>
        )}
      </div>
    </Card>
  )
}

export function DutchNationalFlagExplanation() {
  return (
    <Stack gap={12}>
      <Text variant="body" style={{ fontSize: "0.875rem" }}>
        <strong>Dijkstra&apos;s Dutch National Flag Algorithm</strong> partitions an array into
        four regions in a single linear pass using three coordinated pointers{" "}
        <code>low</code>, <code>mid</code>, and <code>high</code> and <code>Θ(1)</code>{" "}
        auxiliary space.
      </Text>
      <InsetPanel style={{ padding: "0.75rem" }}>
        <ul
          style={{
            margin: 0,
            paddingLeft: "1.1rem",
            display: "grid",
            gap: "0.35rem",
            fontSize: "0.875rem",
          }}
        >
          <li>
            <strong>Region invariant:</strong> <code>[0, low) &lt; pivot</code>,{" "}
            <code>[low, mid) == pivot</code>, <code>[mid, high]</code> unknown, and{" "}
            <code>(high, n) &gt; pivot</code>.
          </li>
          <li>
            <strong>Why mid stays put on A[mid] &gt; pivot:</strong> Swapping{" "}
            <code>A[mid]</code> with <code>A[high]</code> pulls an uninspected element from{" "}
            <code>high</code>, so advancing <code>mid</code> would skip classifying it (for example
            turning <code>[1, 2, 0]</code> into <code>[1, 0, 2]</code>).
          </li>
          <li>
            <strong>Exact counts:</strong> Exactly <code>n</code> iterations,{" "}
            <code>2n - L</code> value comparisons, and at most <code>L + G</code> physical swaps.
          </li>
        </ul>
      </InsetPanel>
    </Stack>
  )
}

export function DutchNationalFlagComplexityExplorer() {
  return (
    <div style={{ overflowX: "auto" }}>
      <table className="rabit-tp-candidate-table">
        <thead>
          <tr>
            <th>Approach</th>
            <th>Time</th>
            <th>Aux Space</th>
            <th>Stable</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          {DNF_COMPLEXITY_TABLE.map((row) => (
            <tr key={row.approach}>
              <td>{row.approach}</td>
              <td>{row.timeComplexity}</td>
              <td>{row.auxiliarySpace}</td>
              <td>{row.stable}</td>
              <td>{row.notes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function DutchNationalFlagChallenge() {
  const [choice, setChoice] = useState<string | null>(null)
  return (
    <Card>
      <div style={{ padding: "0.85rem", display: "grid", gap: "0.65rem" }}>
        <span className="rabit-algo-kicker">Quick Check · Mid Pointer Rule</span>
        <Text variant="body" style={{ fontSize: "0.875rem" }}>
          On <code>[1, 2, 0]</code> with <code>pivot = 1</code>, after <code>mid</code> advances
          past <code>1</code>, we inspect <code>A[1] = 2 &gt; 1</code> and swap with{" "}
          <code>A[high] = 0</code>. What should happen to <code>mid</code> and <code>high</code>?
        </Text>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <Button
            size="sm"
            variant={choice === "keep" ? "primary" : "outline"}
            onClick={() => setChoice("keep")}
          >
            high--, keep mid unchanged
          </Button>
          <Button
            size="sm"
            variant={choice === "advance" ? "primary" : "outline"}
            onClick={() => setChoice("advance")}
          >
            high--, mid++
          </Button>
        </div>
        {choice && (
          <InsetPanel style={{ padding: "0.65rem" }}>
            <Text variant="body" style={{ fontSize: "0.875rem" }}>
              {choice === "keep"
                ? "Correct: keeping mid at 1 lets the next iteration classify the incoming 0 -> swapping A[0] and A[1] to produce [0, 1, 2]."
                : "Incorrect: advancing mid past the incoming 0 skips inspecting it and leaves [1, 0, 2] unsorted!"}
            </Text>
          </InsetPanel>
        )}
      </div>
    </Card>
  )
}
