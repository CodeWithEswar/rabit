"use client"

import type {
  CandidateEliminationEntry,
  TwoPointersVisualizationState,
  UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import {
  TWO_POINTERS_MODE_COMPLEXITIES,
  getTwoPointersPhaseLabel,
} from "@rabit/algorithm-engine"
import { Badge, Button, Card, InsetPanel, Stack, Text } from "@rabit/ui"
import { useState } from "react"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"

export interface TwoPointersVisualizationProps {
  state: UniversalVisualizationState
  rendererMode?: "two-pointers" | "array-memory" | "array-bars"
  onSeekStep?: (stepIndex: number) => void
}

function resolveCellPointers(
  tp: TwoPointersVisualizationState,
  target: "primary" | "arrayB" | "output",
  index: number,
): Array<{ key: string; label: string; tone: "primary" | "secondary" | "accent" | "success" }> {
  const badges: Array<{
    key: string
    label: string
    tone: "primary" | "secondary" | "accent" | "success"
  }> = []
  const p = tp.pointers
  if (target === "primary") {
    if (p.anchor === index) badges.push({ key: "anchor", label: "i (anchor)", tone: "accent" })
    if (p.left === index) badges.push({ key: "left", label: "L", tone: "primary" })
    if (p.right === index) badges.push({ key: "right", label: "R", tone: "secondary" })
    if (p.slow === index) badges.push({ key: "slow", label: "slow", tone: "primary" })
    if (p.fast === index) badges.push({ key: "fast", label: "fast", tone: "secondary" })
    if (p.write === index) badges.push({ key: "write", label: "W", tone: "primary" })
    if (p.read === index) badges.push({ key: "read", label: "R", tone: "secondary" })
    if (
      (tp.mode === "merge-sorted" || tp.mode === "sorted-intersection") &&
      p.sourceA === index
    ) {
      badges.push({ key: "sourceA", label: "i (A)", tone: "primary" })
    }
    if (
      tp.mode === "merge-sorted" &&
      tp.mergeDirection === "backward" &&
      p.destination === index
    ) {
      badges.push({ key: "dest", label: "W", tone: "success" })
    }
  } else if (target === "arrayB") {
    if (p.sourceB === index) badges.push({ key: "sourceB", label: "j (B)", tone: "secondary" })
  } else if (target === "output") {
    if (
      (tp.mode === "sorted-squares" ||
        (tp.mode === "merge-sorted" && tp.mergeDirection === "forward")) &&
      p.destination === index
    ) {
      badges.push({ key: "dest", label: "out", tone: "success" })
    }
  }
  return badges
}

function TwoPointersCellStrip({
  label,
  values,
  tp,
  target,
  showIndices,
  showValues,
  showEliminated,
  originalIndices,
}: {
  label: string
  values: readonly (number | string | null)[]
  tp: TwoPointersVisualizationState
  target: "primary" | "arrayB" | "output"
  showIndices: boolean
  showValues: boolean
  showEliminated: boolean
  originalIndices?: readonly number[]
}) {
  const eliminatedSet = new Set(tp.eliminatedIndices)
  const matchedSet = new Set(tp.matchedIndices)
  const finalizedSet = new Set(tp.finalizedIndices)
  const dupSet = new Set(tp.duplicateSkippedIndices)

  return (
    <div style={{ display: "grid", gap: "0.45rem" }}>
      <div
        className="rabit-algo-row"
        style={{ justifyContent: "space-between", flexWrap: "wrap" }}
      >
        <span className="rabit-algo-kicker">{label}</span>
        {target === "primary" && tp.retainedLength !== null && (
          <Badge tone="success">Retained prefix k = {tp.retainedLength}</Badge>
        )}
      </div>
      <div className="rabit-prefix-cells-scroll">
        <div
          className="rabit-prefix-cells-row"
          role="list"
          aria-label={label}
        >
          {values.length === 0 ? (
            <InsetPanel style={{ padding: "0.55rem 0.85rem" }}>
              <Text variant="body" style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                Empty sequence ([])
              </Text>
            </InsetPanel>
          ) : (
            values.map((val, idx) => {
              const badges = resolveCellPointers(tp, target, idx)
              const isMatched = target === "primary" && matchedSet.has(idx)
              const isFinalized = target === "primary" && finalizedSet.has(idx)
              const isEliminated =
                showEliminated && target === "primary" && eliminatedSet.has(idx)
              const isDupSkipped = target === "primary" && dupSet.has(idx)
              const isBeyondRetained =
                target === "primary" &&
                tp.retainedLength !== null &&
                idx >= tp.retainedLength
              const isActive = badges.length > 0

              return (
                <div
                  key={`${target}-cell-${idx}`}
                  role="listitem"
                  className="rabit-prefix-cell rabit-tp-cell"
                  data-active={isActive ? "true" : undefined}
                  data-tp-matched={isMatched ? "true" : undefined}
                  data-tp-finalized={isFinalized ? "true" : undefined}
                  data-tp-eliminated={isEliminated ? "true" : undefined}
                  data-tp-stale={isBeyondRetained ? "true" : undefined}
                  data-tp-dup={isDupSkipped ? "true" : undefined}
                  aria-label={`${label} [${idx}] = ${val === null ? "empty" : val}${badges.length > 0 ? `, pointers ${badges.map((b) => b.label).join(", ")}` : ""}`}
                >
                  {badges.length > 0 && (
                    <div className="rabit-tp-pointer-stack">
                      {badges.map((badge) => (
                        <span
                          key={badge.key}
                          className="rabit-tp-pointer-chip"
                          data-tone={badge.tone}
                        >
                          {badge.label}
                        </span>
                      ))}
                    </div>
                  )}
                  {showIndices && (
                    <span className="rabit-prefix-cell-idx">
                      [{idx}]
                      {tp.sortedByPreprocessing &&
                      target === "primary" &&
                      originalIndices?.[idx] !== undefined &&
                      originalIndices[idx] !== idx
                        ? ` (orig ${originalIndices[idx]})`
                        : ""}
                    </span>
                  )}
                  <span className="rabit-prefix-cell-val">
                    {val === null ? "∅" : showValues ? String(val) : "•"}
                  </span>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}

function WaterTerrainView({ tp }: { tp: TwoPointersVisualizationState }) {
  const heights = tp.values
  const maxH = Math.max(1, ...heights)
  const left = tp.pointers.left
  const right = tp.pointers.right
  const isContainer = tp.mode === "container-water"

  return (
    <Card>
      <div style={{ padding: "0.85rem", display: "grid", gap: "0.75rem" }}>
        <div
          className="rabit-algo-row"
          style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}
        >
          <span className="rabit-algo-kicker">
            {isContainer ? "Container geometry" : "Elevation & trapped rainwater"}
          </span>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {isContainer ? (
              <>
                <Badge tone="information">
                  Current area: {tp.currentArea ?? 0}
                </Badge>
                <Badge tone="success">
                  Best area: {tp.bestArea}
                  {tp.bestContainer ? ` [${tp.bestContainer[0]}, ${tp.bestContainer[1]}]` : ""}
                </Badge>
              </>
            ) : (
              <>
                <Badge tone="information">leftMax: {tp.leftMax}</Badge>
                <Badge tone="information">rightMax: {tp.rightMax}</Badge>
                <Badge tone="success">Total water: {tp.totalWater}</Badge>
              </>
            )}
          </div>
        </div>

        <div className="rabit-tp-water-chart" role="img" aria-label="Elevation height and water chart">
          {heights.map((h, idx) => {
            const water = isContainer
              ? left !== null &&
                right !== null &&
                idx > left &&
                idx < right
                ? Math.max(0, Math.min(heights[left] ?? 0, heights[right] ?? 0) - h)
                : 0
              : (tp.waterPerPosition[idx] ?? 0)
            const totalUnits = h + water
            const barPct = (h / maxH) * 100
            const waterPct = (water / maxH) * 100
            const isLeftWall = left === idx
            const isRightWall = right === idx
            const isBestWall =
              isContainer &&
              tp.bestContainer !== null &&
              (tp.bestContainer[0] === idx || tp.bestContainer[1] === idx)

            return (
              <div
                key={`water-col-${idx}`}
                className="rabit-tp-water-col"
                data-active={isLeftWall || isRightWall ? "true" : undefined}
                data-best={isBestWall ? "true" : undefined}
              >
                <div className="rabit-tp-water-stack" title={`[${idx}] wall=${h}, water=${water}`}>
                  {water > 0 && (
                    <div
                      className="rabit-tp-water-fill"
                      style={{ height: `${Math.min(100, waterPct)}%` }}
                    >
                      <span>+{water}</span>
                    </div>
                  )}
                  <div
                    className="rabit-tp-wall-bar"
                    data-wall-side={
                      isLeftWall ? "left" : isRightWall ? "right" : undefined
                    }
                    style={{
                      height: `${Math.max(totalUnits > 0 && h > 0 ? 6 : 2, barPct)}%`,
                    }}
                  >
                    <span>{h}</span>
                  </div>
                </div>
                <span className="rabit-tp-water-idx">
                  {isLeftWall ? "L" : isRightWall ? "R" : idx}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </Card>
  )
}

function SuccessorGraphView({ tp }: { tp: TwoPointersVisualizationState }) {
  const next = tp.nextIndices
  const n = next.length
  const svgWidth = Math.max(540, n * 86)
  const svgHeight = 190
  const nodeY = 104
  const spacing = n > 0 ? (svgWidth - 80) / Math.max(1, n - 1) : 80

  const getX = (idx: number) => (n === 1 ? svgWidth / 2 : 40 + idx * spacing)

  return (
    <Card>
      <div style={{ padding: "0.85rem", display: "grid", gap: "0.65rem" }}>
        <div
          className="rabit-algo-row"
          style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}
        >
          <span className="rabit-algo-kicker">
            Floyd Cycle Detection · {getTwoPointersPhaseLabel(tp.phase)}
          </span>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            <Badge tone="information">
              Tortoise: {tp.pointers.tortoise ?? "∅"}
            </Badge>
            <Badge tone="warning">Hare: {tp.pointers.hare ?? "∅"}</Badge>
            {tp.cycleMeetingIndex !== null && (
              <Badge tone="note">Meeting: {tp.cycleMeetingIndex}</Badge>
            )}
            {tp.cycleEntryIndex !== null && (
              <Badge tone="success">Entry: {tp.cycleEntryIndex}</Badge>
            )}
            {tp.cycleLength !== null && (
              <Badge tone="success">Length: {tp.cycleLength}</Badge>
            )}
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <svg
            width={svgWidth}
            height={svgHeight}
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="rabit-tp-cycle-svg"
            role="img"
            aria-label="Successor pointer graph"
          >
            <defs>
              <marker
                id="tp-cycle-arrow"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <polygon points="0 0, 8 4, 0 8" fill="currentColor" />
              </marker>
            </defs>

            {next.map((target, idx) => {
              if (target === -1) return null
              const x1 = getX(idx)
              const x2 = getX(target)
              const isSelf = idx === target
              const isBackEdge = target < idx
              if (isSelf) {
                return (
                  <path
                    key={`edge-${idx}`}
                    d={`M ${x1 - 10} ${nodeY - 22} C ${x1 - 24} ${nodeY - 68}, ${x1 + 24} ${nodeY - 68}, ${x1 + 10} ${nodeY - 22}`}
                    fill="none"
                    className="rabit-tp-cycle-edge"
                    data-backedge="true"
                    markerEnd="url(#tp-cycle-arrow)"
                  />
                )
              }
              if (isBackEdge) {
                const arcHeight = 42 + Math.min(48, (idx - target) * 9)
                return (
                  <path
                    key={`edge-${idx}`}
                    d={`M ${x1} ${nodeY - 22} Q ${(x1 + x2) / 2} ${nodeY - arcHeight - 28} ${x2} ${nodeY - 22}`}
                    fill="none"
                    className="rabit-tp-cycle-edge"
                    data-backedge="true"
                    markerEnd="url(#tp-cycle-arrow)"
                  />
                )
              }
              return (
                <path
                  key={`edge-${idx}`}
                  d={`M ${x1 + 22} ${nodeY} L ${x2 - 24} ${nodeY}`}
                  fill="none"
                  className="rabit-tp-cycle-edge"
                  markerEnd="url(#tp-cycle-arrow)"
                />
              )
            })}

            {next.map((target, idx) => {
              const cx = getX(idx)
              const hasT = tp.pointers.tortoise === idx
              const hasH = tp.pointers.hare === idx
              const isEntry = tp.cycleEntryIndex === idx
              const isMeet = tp.cycleMeetingIndex === idx
              const visited = tp.visitedCycleIndices.includes(idx)

              return (
                <g
                  key={`node-${idx}`}
                  className="rabit-tp-cycle-node"
                  data-entry={isEntry ? "true" : undefined}
                  data-meeting={isMeet ? "true" : undefined}
                  data-visited={visited ? "true" : undefined}
                >
                  {(hasT || hasH) && (
                    <text
                      x={cx}
                      y={nodeY + 42}
                      textAnchor="middle"
                      className="rabit-tp-cycle-ptr-label"
                    >
                      {hasT && hasH ? "T + H" : hasT ? "T" : "H"}
                    </text>
                  )}
                  <circle cx={cx} cy={nodeY} r={20} />
                  <text x={cx} y={nodeY + 4} textAnchor="middle" className="rabit-tp-cycle-id">
                    {idx}
                  </text>
                  <text
                    x={cx}
                    y={nodeY + 60}
                    textAnchor="middle"
                    className="rabit-tp-cycle-next-label"
                  >
                    next={target === -1 ? "∅" : target}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      </div>
    </Card>
  )
}

function CandidateEliminationTable({
  entries,
}: {
  entries: readonly CandidateEliminationEntry[]
}) {
  if (entries.length === 0) return null
  const recent = entries.slice(-8)
  return (
    <Card>
      <div style={{ padding: "0.85rem", display: "grid", gap: "0.55rem" }}>
        <div
          className="rabit-algo-row"
          style={{ justifyContent: "space-between", flexWrap: "wrap" }}
        >
          <span className="rabit-algo-kicker">Candidate pair checks</span>
          <Badge tone="note">{entries.length} comparisons</Badge>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table className="rabit-tp-candidate-table">
            <thead>
              <tr>
                <th>#</th>
                <th>L</th>
                <th>R</th>
                <th>Value</th>
                <th>Decision</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((row) => (
                <tr key={`cand-${row.step}`}>
                  <td>#{row.step}</td>
                  <td>
                    [{row.left}]={row.leftValue}
                  </td>
                  <td>
                    [{row.right}]={row.rightValue}
                  </td>
                  <td>{row.combinedValue}</td>
                  <td>
                    <Badge
                      tone={
                        row.outcome === "match"
                          ? "success"
                          : row.outcome === "water-check"
                            ? "information"
                            : "note"
                      }
                    >
                      {row.outcome} ({row.eliminatedSide})
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  )
}

export function TwoPointersVisualization({
  state,
}: TwoPointersVisualizationProps) {
  const options = useResolvedVisualizationOptions("two-pointers")
  const tp = state.twoPointersState
  if (!tp) return null

  const op = tp.lastOperationDetails

  return (
    <div data-testid="two-pointers-visualization">
    <Stack gap={12}>
      <Card>
        <div style={{ padding: "0.85rem", display: "grid", gap: "0.75rem" }}>
          <div
            className="rabit-algo-row"
            style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}
          >
            <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
              <Badge tone="information">{tp.mode}</Badge>
              <Badge tone={tp.phase === "COMPLETED" ? "success" : "note"}>
                {getTwoPointersPhaseLabel(tp.phase)}
              </Badge>
              {tp.sortedByPreprocessing && (
                <Badge tone="warning">Sorted + Original Index Map</Badge>
              )}
              {tp.mode === "pair-sum" || tp.mode === "triplet-sum" ? (
                <Badge tone="information">Target = {tp.target}</Badge>
              ) : null}
              {tp.mode === "remove-element" && (
                <Badge tone="warning">Remove = {tp.removeTargetValue}</Badge>
              )}
            </div>
            {options.showOperationMetrics && (
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                <Badge tone="note">Reads {tp.metrics.reads}</Badge>
                <Badge tone="note">Writes {tp.metrics.writes}</Badge>
                <Badge tone="note">Swaps {tp.metrics.swaps}</Badge>
                <Badge tone="note">Moves {tp.metrics.pointerMovements}</Badge>
                {tp.metrics.eliminatedElements > 0 && (
                  <Badge tone="note">Pruned {tp.metrics.eliminatedElements}</Badge>
                )}
              </div>
            )}
          </div>

          {op && (
            <InsetPanel style={{ padding: "0.7rem 0.9rem" }}>
              <div style={{ display: "grid", gap: "0.28rem" }}>
                <div
                  className="rabit-algo-row"
                  style={{ justifyContent: "space-between", flexWrap: "wrap" }}
                >
                  <strong>{op.title}</strong>
                  {options.showFormulas && (
                    <code style={{ fontSize: "0.85rem", fontVariantNumeric: "tabular-nums" }}>
                      {op.formula}
                    </code>
                  )}
                </div>
                <Text variant="body" style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                  {op.detail}
                </Text>
              </div>
            </InsetPanel>
          )}

          {tp.mode === "palindrome" ? (
            <TwoPointersCellStrip
              label={`Normalized Unicode codepoints (${tp.normalizedChars.length})`}
              values={tp.normalizedChars}
              tp={tp}
              target="primary"
              showIndices={options.showIndices}
              showValues={options.showValues}
              showEliminated={options.showEliminated}
            />
          ) : tp.mode === "cycle-detection" ? (
            <SuccessorGraphView tp={tp} />
          ) : (
            <TwoPointersCellStrip
              label={
                tp.mode === "merge-sorted" && tp.mergeDirection === "backward"
                  ? `In-place array A + capacity (${tp.values.length})`
                  : `Array A (${tp.values.length})`
              }
              values={tp.values}
              tp={tp}
              target="primary"
              showIndices={options.showIndices}
              showValues={options.showValues}
              showEliminated={options.showEliminated}
              originalIndices={tp.originalIndices}
            />
          )}

          {(tp.mode === "merge-sorted" || tp.mode === "sorted-intersection") && (
            <TwoPointersCellStrip
              label={`Sorted Array B (${tp.arrayB.length})`}
              values={tp.arrayB}
              tp={tp}
              target="arrayB"
              showIndices={options.showIndices}
              showValues={options.showValues}
              showEliminated={false}
            />
          )}

          {(tp.mode === "sorted-squares" ||
            tp.mode === "sorted-intersection" ||
            (tp.mode === "merge-sorted" && tp.mergeDirection === "forward")) && (
            <TwoPointersCellStrip
              label={`Output Buffer (${tp.outputValues.length})`}
              values={tp.outputValues}
              tp={tp}
              target="output"
              showIndices={options.showIndices}
              showValues={options.showValues}
              showEliminated={false}
            />
          )}

          {options.showInvariant && tp.invariant && (
            <InsetPanel style={{ padding: "0.6rem 0.85rem" }}>
              <div style={{ display: "grid", gap: "0.2rem" }}>
                <div style={{ display: "flex", gap: "0.45rem", alignItems: "center", flexWrap: "wrap" }}>
                  <Badge tone={tp.invariant.holds ? "success" : "warning"}>
                    {tp.invariant.holds ? "Invariant holds" : "Mismatch detected"}
                  </Badge>
                  <strong style={{ fontSize: "0.84rem" }}>{tp.invariant.label}</strong>
                </div>
                <Text variant="body" style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                  {tp.invariant.detail}
                </Text>
              </div>
            </InsetPanel>
          )}
        </div>
      </Card>

      {(tp.mode === "container-water" || tp.mode === "trapping-rain-water") && (
        <WaterTerrainView tp={tp} />
      )}

      {options.showCandidateGrid && tp.candidateGrid.length > 0 && (
        <CandidateEliminationTable entries={tp.candidateGrid} />
      )}

      {tp.result && (
        <Card>
          <div style={{ padding: "0.85rem", display: "grid", gap: "0.35rem" }}>
            <div className="rabit-algo-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
              <span className="rabit-algo-kicker">Execution Result</span>
              <Badge tone={tp.result.foundMatch || tp.result.outputValues.length > 0 ? "success" : "note"}>
                {tp.mode}
              </Badge>
            </div>
            <strong style={{ fontVariantNumeric: "tabular-nums" }}>
              {tp.result.formula}
            </strong>
            <Text variant="body" style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
              {tp.result.summary}
            </Text>
          </div>
        </Card>
      )}
    </Stack>
    </div>
  )
}

export function TwoPointersStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const tp = state.twoPointersState
  if (!tp) return null

  const activePointerEntries = Object.entries(tp.pointers).filter(
    ([, idx]) => idx !== null,
  )

  return (
    <div style={{ display: "grid", gap: "0.65rem" }}>
      <div className="rabit-algo-stat-grid">
        {activePointerEntries.map(([name, idx]) => (
          <div key={name} className="rabit-algo-stat-card">
            <span className="rabit-algo-kicker">{name} pointer</span>
            <strong>{idx}</strong>
          </div>
        ))}
        {tp.currentSum !== null && (
          <div className="rabit-algo-stat-card">
            <span className="rabit-algo-kicker">Current sum</span>
            <strong>{tp.currentSum}</strong>
          </div>
        )}
        {tp.mode === "container-water" && (
          <div className="rabit-algo-stat-card">
            <span className="rabit-algo-kicker">Best area</span>
            <strong>{tp.bestArea}</strong>
          </div>
        )}
        {tp.mode === "trapping-rain-water" && (
          <div className="rabit-algo-stat-card">
            <span className="rabit-algo-kicker">Total water</span>
            <strong>{tp.totalWater}</strong>
          </div>
        )}
        {tp.retainedLength !== null && (
          <div className="rabit-algo-stat-card">
            <span className="rabit-algo-kicker">Retained k</span>
            <strong>{tp.retainedLength}</strong>
          </div>
        )}
        {tp.cycleLength !== null && (
          <div className="rabit-algo-stat-card">
            <span className="rabit-algo-kicker">Cycle length</span>
            <strong>{tp.cycleLength}</strong>
          </div>
        )}
      </div>
    </div>
  )
}

export function TwoPointersExplanation() {
  return (
    <Stack gap={12}>
      <Text variant="body" style={{ fontSize: "0.875rem" }}>
        <strong>Two Pointers</strong> eliminates nested <code>O(n^2)</code>{" "}
        loops whenever a monotonic ordering, bounded window property, or fast/slow
        recurrence lets two indices advance without backtracking.
      </Text>
      <InsetPanel style={{ padding: "0.75rem" }}>
        <ul style={{ margin: 0, paddingLeft: "1.1rem", display: "grid", gap: "0.35rem", fontSize: "0.875rem" }}>
          <li>
            <strong>Opposite-direction:</strong> Pair sum, 3Sum inner loop, palindrome
            checks, reversal, sorted squares, container area, and O(1) rain water.
          </li>
          <li>
            <strong>Same-direction (Read / Write):</strong> In-place sorted deduplication,
            element removal, and move zeroes preserving relative non-zero order.
          </li>
          <li>
            <strong>Fast & Slow (Floyd):</strong> Cycle detection, entry node localization,
            and exact cycle length using only O(1) auxiliary pointers.
          </li>
        </ul>
      </InsetPanel>
    </Stack>
  )
}

export function TwoPointersComplexityExplorer() {
  const modes = Object.values(TWO_POINTERS_MODE_COMPLEXITIES)
  return (
    <div style={{ overflowX: "auto" }}>
      <table className="rabit-tp-candidate-table">
        <thead>
          <tr>
            <th>Mode</th>
            <th>Time</th>
            <th>Space</th>
            <th>Precondition</th>
          </tr>
        </thead>
        <tbody>
          {modes.map((m) => (
            <tr key={m.mode}>
              <td><code>{m.mode}</code></td>
              <td>{m.timeComplexity}</td>
              <td>{m.spaceComplexity}</td>
              <td>{m.precondition}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function TwoPointersChallenge() {
  const [selected, setSelected] = useState<string | null>(null)
  const correct = "left++"
  return (
    <Card>
      <div style={{ padding: "0.85rem", display: "grid", gap: "0.65rem" }}>
        <span className="rabit-algo-kicker">Quick Check · Monotonic Elimination</span>
        <Text variant="body" style={{ fontSize: "0.875rem" }}>
          In sorted array <code>A = [1, 2, 4, 6, 9, 11, 14]</code> with{" "}
          <code>target = 13</code>, currently <code>left = 0 (1)</code> and{" "}
          <code>right = 5 (11)</code>. Their sum is <code>12 &lt; 13</code>. Which
          pointer must move next and why?
        </Text>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <Button
            size="sm"
            variant={selected === "left++" ? "primary" : "outline"}
            onClick={() => setSelected("left++")}
          >
            Advance left++
          </Button>
          <Button
            size="sm"
            variant={selected === "right--" ? "primary" : "outline"}
            onClick={() => setSelected("right--")}
          >
            Decrement right--
          </Button>
          <Button
            size="sm"
            variant={selected === "both" ? "primary" : "outline"}
            onClick={() => setSelected("both")}
          >
            Move both inward
          </Button>
        </div>
        {selected && (
          <InsetPanel style={{ padding: "0.65rem" }}>
            <Text variant="body" style={{ fontSize: "0.875rem" }}>
              {selected === correct
                ? "Correct: Because A is ascending, moving right-- would only make the sum smaller. Every pair containing index 0 is too small, so left++ safely advances to [1]=2, hitting 2 + 11 = 13."
                : "Not quite: A[0] + A[5] = 12 is already smaller than 13, so decrementing right decreases the sum further. Only advancing left++ can increase the sum."}
            </Text>
          </InsetPanel>
        )}
      </div>
    </Card>
  )
}
