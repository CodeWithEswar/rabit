"use client"

import type {
  KadaneVisualizationState,
  UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import {
  formatKadaneRange,
  getKadanePhaseLabel,
  KADANE_COMPLEXITY_RECORDS,
} from "@rabit/algorithm-engine"
import { Badge, Button, Card, InsetPanel, Stack, Text } from "@rabit/ui"
import { useState } from "react"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"
import { CircularArrayView } from "./circular-array-view"
import { DPStateTable } from "./dp-state-table"

export interface KadaneVisualizationProps {
  state: UniversalVisualizationState
  rendererMode?: "kadane" | "array-bars" | "array-memory"
  onSeekStep?: (stepIndex: number) => void
}

function isInRange(
  idx: number,
  range: { start: number; endExclusive: number } | null,
): boolean {
  if (!range) return false
  return idx >= range.start && idx < range.endExclusive
}

function isInSegments(
  idx: number,
  segments: readonly { start: number; endExclusive: number }[],
): boolean {
  return segments.some((seg) => isInRange(idx, seg))
}

function SignedSubarrayBars({
  kd,
  showIndices,
  showZeroBaseline,
  showBestRange,
  showCurrentRange,
}: {
  kd: KadaneVisualizationState
  showIndices: boolean
  showZeroBaseline: boolean
  showBestRange: boolean
  showCurrentRange: boolean
}) {
  const vals = kd.values
  if (vals.length === 0) {
    return (
      <InsetPanel style={{ padding: "0.75rem" }}>
        <Text variant="body" style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
          Empty array [] —{" "}
          {kd.subarrayPolicy === "allow-empty"
            ? "allow-empty policy selects [0, 0) (sum = 0)."
            : "nonempty policy returns null without reading A[0]."}
        </Text>
      </InsetPanel>
    )
  }

  const maxAbs = Math.max(1, ...vals.map((v) => Math.abs(v)))
  const width = Math.max(460, Math.min(940, vals.length * 64))
  const height = 228
  const topPad = 24
  const bottomPad = 42
  const plotH = height - topPad - bottomPad
  const zeroY = topPad + plotH / 2
  const halfScale = plotH / 2 - 8
  const slotW = width / vals.length
  const barW = Math.max(10, Math.min(44, slotW * 0.62))

  const winningSegs =
    kd.mode === "maximum-circular-subarray" &&
    kd.circularState &&
    kd.circularState.complementSegments.length > 0 &&
    !kd.circularState.complementRejected &&
    kd.circularState.complementSum !== null &&
    kd.circularState.linearMaxSum !== null &&
    kd.circularState.complementSum > kd.circularState.linearMaxSum
      ? kd.circularState.complementSegments
      : kd.bestRange
        ? [kd.bestRange]
        : []

  const excludedRange =
    kd.mode === "maximum-circular-subarray" ? kd.circularState?.excludedRange ?? null : null

  return (
    <div style={{ display: "grid", gap: "0.45rem" }}>
      <div
        className="rabit-algo-row"
        style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "0.4rem" }}
      >
        <span className="rabit-algo-kicker">Signed Array Bars ({vals.length})</span>
        <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
          {showCurrentRange && kd.currentRange && (
            <Badge tone="information">
              Current {formatKadaneRange(kd.currentRange)} ({kd.currentSum})
            </Badge>
          )}
          {showBestRange && winningSegs.length > 0 && (
            <Badge tone="success">
              Best {winningSegs.map((s) => formatKadaneRange(s)).join(" -> ")} ({kd.bestSum})
            </Badge>
          )}
        </div>
      </div>

      <div className="rabit-prefix-cells-scroll">
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Kadane signed array bar chart"
          style={{ display: "block", overflow: "visible" }}
        >
          {showZeroBaseline && (
            <line
              x1={0}
              x2={width}
              y1={zeroY}
              y2={zeroY}
              stroke="var(--border-strong, var(--border))"
              strokeDasharray="4 4"
              strokeWidth={1.25}
            />
          )}

          {vals.map((val, idx) => {
            const x = idx * slotW + (slotW - barW) / 2
            const barH = Math.max(val === 0 ? 4 : 6, (Math.abs(val) / maxAbs) * halfScale)
            const y = val >= 0 ? zeroY - barH : zeroY
            const inCur = showCurrentRange && isInRange(idx, kd.currentRange)
            const inBest = showBestRange && isInSegments(idx, winningSegs)
            const isExcluded = isInRange(idx, excludedRange) && !inBest
            const isActive = kd.activeIndex === idx

            const role = isActive
              ? "active"
              : inBest
                ? "best"
                : inCur
                  ? "current"
                  : isExcluded
                    ? "excluded"
                    : val >= 0
                      ? "positive"
                      : "negative"

            const fill =
              val === 0
                ? "var(--text-tertiary)"
                : inBest
                  ? "var(--viz-state-done)"
                  : inCur
                    ? "var(--viz-state-active)"
                    : val > 0
                      ? "color-mix(in srgb, var(--accent-primary) 55%, var(--surface))"
                      : "color-mix(in srgb, var(--destructive) 55%, var(--surface))"

            const stroke = isActive
              ? "var(--viz-state-key)"
              : inBest
                ? "var(--viz-state-done)"
                : inCur
                  ? "var(--viz-state-active)"
                  : isExcluded
                    ? "var(--destructive)"
                    : "var(--border)"

            return (
              <g key={idx} data-bar-role={role}>
                {val === 0 ? (
                  <circle
                    cx={x + barW / 2}
                    cy={zeroY}
                    r={4.5}
                    fill={inBest ? "var(--viz-state-done)" : "var(--text-secondary)"}
                    stroke={stroke}
                    strokeWidth={isActive || inBest ? 2 : 1}
                  />
                ) : (
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={barH}
                    rx={5}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isActive || inBest || inCur ? 2.2 : 1}
                    strokeDasharray={isExcluded ? "3 2" : undefined}
                  />
                )}

                <text
                  x={x + barW / 2}
                  y={val >= 0 ? y - 6 : y + barH + 14}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={isActive || inBest ? "700" : "500"}
                  fill="var(--text-primary)"
                >
                  {val}
                </text>

                {showIndices && (
                  <text
                    x={x + barW / 2}
                    y={height - 10}
                    textAnchor="middle"
                    fontSize="10"
                    fill={isActive ? "var(--viz-state-key)" : "var(--text-secondary)"}
                    fontWeight={isActive ? "700" : "500"}
                  >
                    [{idx}]{isActive ? " i" : ""}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

function CurrentVsBestChart({ kd }: { kd: KadaneVisualizationState }) {
  const pts = kd.historyPoints
  if (pts.length === 0) return null

  const n = kd.values.length
  const w = Math.max(360, Math.min(840, Math.max(1, n) * 56))
  const h = 152
  const padX = 28
  const padY = 18
  const minVal = Math.min(0, ...pts.flatMap((p) => [p.currentSum, p.bestSum]))
  const maxVal = Math.max(1, ...pts.flatMap((p) => [p.currentSum, p.bestSum]))
  const span = Math.max(1, maxVal - minVal)
  const mapX = (idx: number) =>
    n <= 1 ? w / 2 : padX + (idx / (n - 1)) * (w - padX * 2)
  const mapY = (val: number) => padY + ((maxVal - val) / span) * (h - padY * 2)

  const curPath = pts
    .map((p, k) => `${k === 0 ? "M" : "L"}${mapX(p.index)},${mapY(p.currentSum)}`)
    .join(" ")
  const bestPath = pts
    .map((p, k) => `${k === 0 ? "M" : "L"}${mapX(p.index)},${mapY(p.bestSum)}`)
    .join(" ")

  return (
    <Card>
      <div style={{ padding: "0.85rem", display: "grid", gap: "0.45rem" }}>
        <div
          className="rabit-algo-row"
          style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "0.4rem" }}
        >
          <span className="rabit-algo-kicker">Current Sum vs Global Best</span>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            <Badge tone="information">Current sum</Badge>
            <Badge tone="success">Global best</Badge>
          </div>
        </div>
        <div className="rabit-prefix-cells-scroll">
          <svg
            width={w}
            height={h}
            viewBox={`0 0 ${w} ${h}`}
            role="img"
            aria-label="Current sum versus global best chart"
            style={{ display: "block" }}
          >
            <line
              x1={padX}
              x2={w - padX}
              y1={mapY(0)}
              y2={mapY(0)}
              stroke="var(--border)"
              strokeDasharray="3 3"
            />
            {pts.length > 1 && (
              <>
                <path
                  d={curPath}
                  fill="none"
                  stroke="var(--viz-state-active)"
                  strokeWidth={2}
                />
                <path
                  d={bestPath}
                  fill="none"
                  stroke="var(--viz-state-done)"
                  strokeWidth={2.2}
                />
              </>
            )}
            {pts.map((p) => (
              <g key={p.index}>
                <circle
                  cx={mapX(p.index)}
                  cy={mapY(p.currentSum)}
                  r={3.5}
                  fill="var(--viz-state-active)"
                />
                <circle
                  cx={mapX(p.index)}
                  cy={mapY(p.bestSum)}
                  r={3.5}
                  fill="var(--viz-state-done)"
                />
              </g>
            ))}
          </svg>
        </div>
      </div>
    </Card>
  )
}

export function KadaneVisualization({ state }: KadaneVisualizationProps) {
  const kd = state.kadaneState
  const opts = useResolvedVisualizationOptions("kadane")
  if (!kd) return null

  const showIndices = opts.showIndices ?? true
  const showZeroBaseline = opts.showZeroBaseline ?? true
  const showBestRange = opts.showSelectedRange ?? true
  const showCurrentRange = opts.showCurrentRange ?? true
  const showDpTable = opts.showDpTable ?? true
  const showStartTable = opts.showStartTable ?? true
  const showChart = opts.showCurrentBestChart ?? true
  const showCircularRing = opts.showCircularRing ?? true
  const showMetrics = opts.showOperationMetrics ?? true
  const showInvariant = opts.showInvariant ?? true

  return (
    <div data-testid="kadane-visualization">
      <Stack gap={12}>
        <Card>
          <div style={{ padding: "0.85rem", display: "grid", gap: "0.75rem" }}>
            <div
              className="rabit-algo-row"
              style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}
            >
              <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap", alignItems: "center" }}>
                <Badge tone="information">{kd.mode}</Badge>
                <Badge tone="note">{kd.variant}</Badge>
                <Badge tone="note">{kd.subarrayPolicy}</Badge>
                <Badge tone={kd.phase === "COMPLETED" ? "success" : "information"}>
                  {getKadanePhaseLabel(kd.phase)}
                </Badge>
              </div>
              {showMetrics && (
                <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                  <Badge tone="note">Reads {kd.metrics.elementReads}</Badge>
                  <Badge tone="note">Adds {kd.metrics.additions}</Badge>
                  <Badge tone="note">
                    Restarts/Ext {kd.metrics.restartDecisions}/{kd.metrics.extensionDecisions}
                  </Badge>
                </div>
              )}
            </div>

            {kd.lastOperationDetails && (
              <InsetPanel style={{ padding: "0.75rem 0.9rem" }}>
                <div style={{ display: "grid", gap: "0.3rem" }}>
                  <div
                    className="rabit-algo-row"
                    style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "0.4rem" }}
                  >
                    <strong>{kd.lastOperationDetails.title}</strong>
                    <code style={{ fontSize: "0.85rem" }}>{kd.lastOperationDetails.formula}</code>
                  </div>
                  {(kd.restartCandidate !== null || kd.extendCandidate !== null) && (
                    <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                      {kd.restartCandidate !== null && (
                        <Badge tone={kd.decision === "restart" ? "success" : "note"}>
                          Restart candidate: {kd.restartCandidate}
                        </Badge>
                      )}
                      {kd.extendCandidate !== null && (
                        <Badge tone={kd.decision === "extend" ? "success" : "note"}>
                          Extend candidate: {kd.extendCandidate}
                        </Badge>
                      )}
                      {kd.decision && (
                        <Badge tone={kd.decision === "restart" ? "warning" : "information"}>
                          Decision: {kd.decision}
                        </Badge>
                      )}
                    </div>
                  )}
                  <Text variant="body" style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                    {kd.lastOperationDetails.reason ?? kd.lastOperationDetails.detail}
                  </Text>
                </div>
              </InsetPanel>
            )}

            <SignedSubarrayBars
              kd={kd}
              showIndices={showIndices}
              showZeroBaseline={showZeroBaseline}
              showBestRange={showBestRange}
              showCurrentRange={showCurrentRange}
            />

            {showInvariant && kd.invariant && (
              <InsetPanel style={{ padding: "0.6rem 0.8rem" }}>
                <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
                  <Badge tone={kd.invariant.holds ? "success" : "danger"}>
                    {kd.invariant.label}
                  </Badge>
                  <Text variant="body" style={{ fontSize: "0.83rem", color: "var(--text-secondary)" }}>
                    {kd.invariant.detail}
                  </Text>
                </div>
              </InsetPanel>
            )}
          </div>
        </Card>

        {showDpTable && kd.variant === "dp-table" && kd.dpTable.length > 0 && (
          <DPStateTable
            values={kd.values}
            dpTable={kd.dpTable}
            startsTable={kd.startsTable}
            activeIndex={kd.activeIndex}
            dependencyIndex={kd.dependencyIndex}
            bestRange={kd.bestRange}
            showStartRow={showStartTable}
          />
        )}

        {kd.mode === "maximum-circular-subarray" && kd.circularState && (
          <Card>
            <div style={{ padding: "0.85rem", display: "grid", gap: "0.7rem" }}>
              <span className="rabit-algo-kicker">Circular Complement Analysis</span>
              <div className="rabit-algo-stat-grid">
                <div className="rabit-algo-stat-card">
                  <span className="rabit-algo-kicker">Total sum (T)</span>
                  <strong>{kd.circularState.totalSum ?? "—"}</strong>
                </div>
                <div className="rabit-algo-stat-card">
                  <span className="rabit-algo-kicker">Linear max (M)</span>
                  <strong>{kd.circularState.linearMaxSum ?? "—"}</strong>
                </div>
                <div className="rabit-algo-stat-card">
                  <span className="rabit-algo-kicker">Excluded min (m)</span>
                  <strong>{kd.circularState.linearMinSum ?? "—"}</strong>
                </div>
                <div className="rabit-algo-stat-card">
                  <span className="rabit-algo-kicker">Complement (T - m)</span>
                  <strong>
                    {kd.circularState.complementRejected
                      ? "Rejected (empty)"
                      : (kd.circularState.complementSum ?? "—")}
                  </strong>
                </div>
              </div>

              {showCircularRing && kd.values.length > 0 && (
                <CircularArrayView
                  items={state.items}
                  logicalLength={kd.values.length}
                  direction="right"
                  requestedDistance={0}
                  normalizedDistance={0}
                  effectiveLeftDistance={0}
                  activeSegment={
                    kd.circularResult?.segments[0]
                      ? [
                          kd.circularResult.segments[0].start,
                          Math.max(
                            kd.circularResult.segments[0].start,
                            kd.circularResult.segments[0].endExclusive - 1,
                          ),
                        ]
                      : null
                  }
                  finalizedIndices={kd.values
                    .map((_, i) => i)
                    .filter((i) =>
                      kd.circularResult
                        ? isInSegments(i, kd.circularResult.segments)
                        : false,
                    )}
                  showDirection={false}
                  showCyclePaths={false}
                  showMovementArrows={false}
                  showElementIds={false}
                />
              )}
            </div>
          </Card>
        )}

        {kd.recursionState && (
          <Card>
            <div style={{ padding: "0.85rem", display: "grid", gap: "0.5rem" }}>
              <span className="rabit-algo-kicker">Divide &amp; Conquer Call Stack</span>
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                {kd.recursionState.callStack.map((frame, i) => (
                  <Badge key={i} tone="information">
                    [{frame.lo}, {frame.hi}) depth {frame.depth}
                  </Badge>
                ))}
                {kd.recursionState.crossingResult && (
                  <Badge tone="success">
                    Crossing: {kd.recursionState.crossingResult.sum} at{" "}
                    {formatKadaneRange(kd.recursionState.crossingResult)}
                  </Badge>
                )}
              </div>
            </div>
          </Card>
        )}

        {showChart && kd.historyPoints.length > 0 && <CurrentVsBestChart kd={kd} />}

        {(kd.linearResult !== null || kd.circularResult !== null || kd.summary) && (
          <Card>
            <div style={{ padding: "0.85rem", display: "grid", gap: "0.35rem" }}>
              <div
                className="rabit-algo-row"
                style={{ justifyContent: "space-between", flexWrap: "wrap" }}
              >
                <span className="rabit-algo-kicker">Execution Result</span>
                <Badge tone="success">{kd.mode}</Badge>
              </div>
              {kd.linearResult ? (
                <strong style={{ fontVariantNumeric: "tabular-nums" }}>
                  sum = {kd.linearResult.sum}, range = {formatKadaneRange(kd.linearResult)} (len{" "}
                  {kd.linearResult.length})
                </strong>
              ) : kd.circularResult ? (
                <strong style={{ fontVariantNumeric: "tabular-nums" }}>
                  sum = {kd.circularResult.sum}, segments ={" "}
                  {kd.circularResult.segments.map((s) => formatKadaneRange(s)).join(", ")},
                  wraps = {String(kd.circularResult.wraps)}
                </strong>
              ) : (
                <strong>result = null</strong>
              )}
              {kd.summary && (
                <Text variant="body" style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                  {kd.summary}
                </Text>
              )}
            </div>
          </Card>
        )}
      </Stack>
    </div>
  )
}

export function KadaneStatusPanel({ state }: { state: UniversalVisualizationState }) {
  const kd = state.kadaneState
  if (!kd) return null

  return (
    <div style={{ display: "grid", gap: "0.65rem" }}>
      <div className="rabit-algo-stat-grid">
        <div className="rabit-algo-stat-card">
          <span className="rabit-algo-kicker">Current sum</span>
          <strong>{kd.currentSum ?? "—"}</strong>
        </div>
        <div className="rabit-algo-stat-card">
          <span className="rabit-algo-kicker">Best sum</span>
          <strong>{kd.bestSum ?? "—"}</strong>
        </div>
        <div className="rabit-algo-stat-card">
          <span className="rabit-algo-kicker">Best range</span>
          <strong>
            {kd.circularResult
              ? kd.circularResult.segments.map((s) => formatKadaneRange(s)).join(" -> ")
              : formatKadaneRange(kd.bestRange)}
          </strong>
        </div>
        <div className="rabit-algo-stat-card">
          <span className="rabit-algo-kicker">Best length</span>
          <strong>
            {kd.circularResult
              ? kd.circularResult.length
              : kd.bestRange
                ? kd.bestRange.endExclusive - kd.bestRange.start
                : 0}
          </strong>
        </div>
      </div>
    </div>
  )
}

export function KadaneExplanation() {
  return (
    <Stack gap={12}>
      <Text variant="body" style={{ fontSize: "0.875rem" }}>
        <strong>Kadane&apos;s Algorithm</strong> computes the optimal subarray ending at each index{" "}
        <code>i</code> via <code>dp[i] = max(A[i], dp[i - 1] + A[i])</code>, discarding any
        strictly harmful prefix in <code>Θ(n)</code> time and <code>Θ(1)</code> scalar space.
      </Text>
      <InsetPanel style={{ padding: "0.75rem" }}>
        <ul style={{ margin: 0, paddingLeft: "1.1rem", display: "grid", gap: "0.35rem", fontSize: "0.875rem" }}>
          <li>
            <strong>All-negative safety:</strong> Always initialize both <code>current</code> and{" "}
            <code>best</code> from <code>A[0]</code>, never <code>0</code>.
          </li>
          <li>
            <strong>Deterministic ties:</strong> Use strict <code>&gt;</code> (max) or{" "}
            <code>&lt;</code> (min) so ties keep the earlier starting index.
          </li>
          <li>
            <strong>Circular maximum:</strong> Subtract the proper minimum subarray from total
            sum (<code>T - m</code>) and reject empty complements when <code>len(m) === n</code>.
          </li>
        </ul>
      </InsetPanel>
    </Stack>
  )
}

export function KadaneComplexityExplorer() {
  return (
    <div style={{ overflowX: "auto" }}>
      <table className="rabit-tp-candidate-table">
        <thead>
          <tr>
            <th>Approach</th>
            <th>Time</th>
            <th>Aux Space</th>
            <th>Key Invariant</th>
          </tr>
        </thead>
        <tbody>
          {KADANE_COMPLEXITY_RECORDS.map((r) => (
            <tr key={r.key}>
              <td>{r.label}</td>
              <td>{r.timeComplexity}</td>
              <td>{r.auxiliarySpace}</td>
              <td>{r.notes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function KadaneChallenge() {
  const [choice, setChoice] = useState<string | null>(null)
  return (
    <Card>
      <div style={{ padding: "0.85rem", display: "grid", gap: "0.65rem" }}>
        <span className="rabit-algo-kicker">Quick Check · All-Negative Circular Safeguard</span>
        <Text variant="body" style={{ fontSize: "0.875rem" }}>
          On <code>A = [-3, -2, -5]</code> in Circular Maximum Subarray mode,{" "}
          <code>total = -10</code> and <code>linearMin = -10</code> over <code>[0, 3)</code>.
          What must the kernel return?
        </Text>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <Button
            size="sm"
            variant={choice === "reject" ? "primary" : "outline"}
            onClick={() => setChoice("reject")}
          >
            Reject empty complement &rarr; return -2 at [1, 2)
          </Button>
          <Button
            size="sm"
            variant={choice === "zero" ? "primary" : "outline"}
            onClick={() => setChoice("zero")}
          >
            Return T - m = -10 - (-10) = 0
          </Button>
        </div>
        {choice && (
          <InsetPanel style={{ padding: "0.65rem" }}>
            <Text variant="body" style={{ fontSize: "0.875rem" }}>
              {choice === "reject"
                ? "Correct: Excluding all n elements leaves a 0-element subarray, which is invalid under nonempty circular semantics; linear maximum -2 at [1, 2) wins."
                : "Total - min = 0 corresponds to excluding the entire array, producing an empty complement. You must check excludedLength === n and select linear max (-2)."}
            </Text>
          </InsetPanel>
        )}
      </div>
    </Card>
  )
}
