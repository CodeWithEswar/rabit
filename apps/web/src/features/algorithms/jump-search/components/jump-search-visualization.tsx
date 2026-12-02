"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Checkbox,
  InsetPanel,
  Stack,
  Text,
} from "@rabit/ui"
import { useEffect, useMemo, useRef, useState } from "react"
import { ArrayBarRenderer } from "../../components/renderers/array-bar-renderer"

interface JumpSearchVisualizationProps {
  state: UniversalVisualizationState
  rendererMode?: "cells" | "bars"
  onSeekStep?: (stepIndex: number) => void
  onSelectMode?: (strategy: "automatic" | "custom") => void
}

function phaseLabel(phase: string): {
  label: string
  tone: "information" | "success" | "warning" | "note"
} {
  switch (phase) {
    case "jumping":
      return { label: "Phase 1 · Block jumping", tone: "information" }
    case "scanning":
      return { label: "Phase 2 · Sequential scan", tone: "warning" }
    case "found":
      return { label: "Match confirmed", tone: "success" }
    case "not-found":
      return { label: "Target absent (-1)", tone: "note" }
    case "completed":
      return { label: "Execution complete", tone: "note" }
    default:
      return { label: "Ready", tone: "note" }
  }
}

export function JumpSearchVisualization({
  state,
  rendererMode = "cells",
  onSeekStep,
}: JumpSearchVisualizationProps) {
  const [showBoundaries, setShowBoundaries] = useState(true)
  const [showJumpPaths, setShowJumpPaths] = useState(true)
  const [showEliminated, setShowEliminated] = useState(true)
  const [showIndices, setShowIndices] = useState(true)
  const [autoScrollActive, setAutoScrollActive] = useState(false)

  const scrollRef = useRef<HTMLDivElement | null>(null)
  const cellRefs = useRef<Record<number, HTMLDivElement | null>>({})

  const js = state.jumpSearchState
  const n = state.items.length

  const activeFocusIndex = js?.scanIndex ?? js?.endpointIndex ?? null

  useEffect(() => {
    if (!autoScrollActive || activeFocusIndex === null) return
    const targetEl = cellRefs.current[activeFocusIndex]
    const container = scrollRef.current
    if (!targetEl || !container) return
    const cRect = container.getBoundingClientRect()
    const tRect = targetEl.getBoundingClientRect()
    const delta = tRect.left - cRect.left - cRect.width / 2 + tRect.width / 2
    container.scrollTo({
      left: Math.max(0, container.scrollLeft + delta),
      behavior: "smooth",
    })
  }, [activeFocusIndex, autoScrollActive])

  const blocksToRender = useMemo(() => {
    if (!js) return []
    if (js.blocks.length > 0) return js.blocks
    const step = js.jumpSize
    if (!step || n === 0) return []
    const count = Math.ceil(n / step)
    return Array.from({ length: count }, (_, index) => {
      const start = index * step
      const end = Math.min(start + step, n)
      return {
        index,
        start,
        end,
        endpoint: end - 1,
        length: end - start,
        status: "unvisited" as const,
      }
    })
  }, [js, n])

  if (!js) {
    return (
      <InsetPanel>
        <Text variant="small">
          Initializing Jump Search block visualization state.
        </Text>
      </InsetPanel>
    )
  }

  const badgeInfo = phaseLabel(js.phase)
  const eliminatedSet = new Set(js.eliminatedIndices)
  const endpointProbeSet = new Set(js.endpointProbedIndices)
  const scanProbeSet = new Set(js.scanProbedIndices)
  const candidateStart = js.candidateBlock?.start ?? null
  const candidateEnd = js.candidateBlock?.end ?? null
  const sqrtFloor = n > 0 ? Math.max(1, Math.floor(Math.sqrt(n))) : 0
  const lastBlock = blocksToRender[blocksToRender.length - 1]
  const arcWidth = Math.max(100, n * 100)

  if (rendererMode === "bars") {
    return <ArrayBarRenderer state={state} />
  }

  return (
    <Stack gap={12} data-testid="jump-search-visualization">
      {/* Header & Display Controls */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.55rem",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "0.45rem",
          }}
        >
          <Badge tone={badgeInfo.tone}>{badgeInfo.label}</Badge>
          <Badge tone="note">
            {js.strategy === "custom" ? "Custom jump" : "Automatic (floor √n)"}
          </Badge>
          <span
            style={{
              fontSize: "0.8rem",
              color: "var(--text-secondary)",
              fontFamily: "var(--font-mono)",
            }}
          >
            Target: <strong>{js.target}</strong> · Step:{" "}
            <strong>{js.jumpSize ?? "n/a"}</strong>
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "0.65rem",
            fontSize: "0.75rem",
            color: "var(--text-secondary)",
          }}
        >
          <label style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", cursor: "pointer" }}>
            <Checkbox
              checked={showBoundaries}
              onCheckedChange={(c) => setShowBoundaries(c === true)}
              aria-label="Show block boundaries"
            />
            <span>Show blocks</span>
          </label>
          <label style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", cursor: "pointer" }}>
            <Checkbox
              checked={showJumpPaths}
              onCheckedChange={(c) => setShowJumpPaths(c === true)}
              aria-label="Show jump paths"
            />
            <span>Show jump paths</span>
          </label>
          <label style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", cursor: "pointer" }}>
            <Checkbox
              checked={showEliminated}
              onCheckedChange={(c) => setShowEliminated(c === true)}
              aria-label="Show eliminated blocks"
            />
            <span>Show eliminated</span>
          </label>
          <label style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", cursor: "pointer" }}>
            <Checkbox
              checked={showIndices}
              onCheckedChange={(c) => setShowIndices(c === true)}
              aria-label="Show indices"
            />
            <span>Show indices</span>
          </label>
          <label style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", cursor: "pointer" }}>
            <Checkbox
              checked={autoScrollActive}
              onCheckedChange={(c) => setAutoScrollActive(c === true)}
              aria-label="Auto-scroll active endpoint"
            />
            <span>Auto-scroll</span>
          </label>
        </div>
      </div>

      {/* Unified Coordinate Block + Jump Arc + Stationary Array Canvas */}
      <InsetPanel>
        {n === 0 ? (
          <div style={{ padding: "0.75rem", textAlign: "center" }} data-testid="js-empty-banner">
            <Text variant="small">
              Empty sorted array ([]): returns -1 without calculating block boundaries.
            </Text>
          </div>
        ) : (
          <div className="rabit-js-scroll-viewport" ref={scrollRef}>
            <div
              className="rabit-js-coordinate-grid"
              style={{
                gridTemplateColumns: `repeat(${n}, minmax(3.25rem, 1fr))`,
              }}
            >
              {/* Layer 1: Synchronized SVG Jump Arc Overlay */}
              {showJumpPaths && (
                <div className="rabit-js-arc-layer" aria-hidden="true">
                  <svg
                    className="rabit-js-arc-svg"
                    viewBox={`0 0 ${arcWidth} 56`}
                    preserveAspectRatio="none"
                  >
                    <defs>
                      <marker
                        id="rabit-js-arrow-active"
                        viewBox="0 0 10 10"
                        refX="8"
                        refY="5"
                        markerWidth="6"
                        markerHeight="6"
                        orient="auto-start-reverse"
                      >
                        <path
                          d="M 0 1.5 L 9 5 L 0 8.5 z"
                          fill="var(--viz-state-pivot, #8b5cf6)"
                        />
                      </marker>
                      <marker
                        id="rabit-js-arrow-past"
                        viewBox="0 0 10 10"
                        refX="8"
                        refY="5"
                        markerWidth="5"
                        markerHeight="5"
                        orient="auto-start-reverse"
                      >
                        <path
                          d="M 0 1.5 L 9 5 L 0 8.5 z"
                          fill="var(--text-muted, #71717a)"
                        />
                      </marker>
                    </defs>

                    {/* Past endpoint-to-endpoint hops */}
                    {js.endpointProbedIndices.slice(1).map((toIdx, hopOffset) => {
                      const fromIdx = js.endpointProbedIndices[hopOffset]!
                      const x1 = fromIdx * 100 + 50
                      const x2 = toIdx * 100 + 50
                      const midX = (x1 + x2) / 2
                      const isCurrentArc =
                        js.jumpArc?.fromIndex === fromIdx &&
                        js.jumpArc?.toIndex === toIdx
                      return (
                        <path
                          key={`hop-${fromIdx}-${toIdx}`}
                          d={`M ${x1} 50 Q ${midX} 6 ${x2} 50`}
                          fill="none"
                          stroke={
                            isCurrentArc
                              ? "var(--viz-state-pivot, #8b5cf6)"
                              : "var(--text-muted, #71717a)"
                          }
                          strokeWidth={isCurrentArc ? 2.5 : 1.75}
                          strokeDasharray={isCurrentArc ? undefined : "5 4"}
                          opacity={isCurrentArc ? 1 : 0.65}
                          vectorEffect="non-scaling-stroke"
                          markerEnd={
                            isCurrentArc
                              ? "url(#rabit-js-arrow-active)"
                              : "url(#rabit-js-arrow-past)"
                          }
                        />
                      )
                    })}

                    {/* Entry indicator above Block 0 endpoint */}
                    {js.endpointProbedIndices[0] !== undefined && (
                      <circle
                        cx={js.endpointProbedIndices[0] * 100 + 50}
                        cy={50}
                        r={4}
                        fill="var(--viz-state-pivot, #8b5cf6)"
                      />
                    )}
                  </svg>
                </div>
              )}

              {/* Layer 2: Half-Open Block Partitions [start, end) */}
              {showBoundaries &&
                blocksToRender.map((blk) => {
                  const status =
                    js.eliminatedBlocks.includes(blk.index)
                      ? "eliminated"
                      : js.candidateBlock?.start === blk.start
                        ? js.phase === "found" || js.phase === "completed"
                          ? "scanned"
                          : "candidate"
                        : js.currentBlockIndex === blk.index
                          ? "active"
                          : "unvisited"
                  const dimmed = status === "eliminated" && showEliminated
                  return (
                    <div
                      key={`blk-${blk.index}`}
                      className="rabit-js-block-header"
                      data-status={dimmed ? "eliminated" : status === "eliminated" ? "unvisited" : status}
                      data-testid={`js-block-${blk.index}`}
                      style={{
                        gridColumn: `${blk.start + 1} / ${blk.end + 1}`,
                      }}
                    >
                      <div className="rabit-js-block-title">
                        <span>B{blk.index}</span>
                        <span>
                          [{blk.start}, {blk.end})
                        </span>
                      </div>
                      <div className="rabit-js-block-meta">
                        <span>end={blk.endpoint}</span>
                        <span>len={blk.length}</span>
                        <span>{status}</span>
                      </div>
                    </div>
                  )
                })}

              {/* Layer 3: Stationary Array Elements + Active Pointers */}
              {state.items.map((item, idx) => {
                const isMatch =
                  js.result?.found && js.result.index === idx
                const isScan = js.scanIndex === idx && !isMatch
                const isEndpoint = js.endpointIndex === idx && !isMatch && !isScan
                const inCandidate =
                  candidateStart !== null &&
                  candidateEnd !== null &&
                  idx >= candidateStart &&
                  idx < candidateEnd
                const isEliminated =
                  showEliminated && eliminatedSet.has(idx) && !isMatch

                const role = isMatch
                  ? "match"
                  : isScan
                    ? "scan"
                    : isEndpoint
                      ? "endpoint"
                      : isEliminated
                        ? "eliminated"
                        : inCandidate
                          ? "candidate"
                          : "unvisited"

                const pointerTags: string[] = []
                if (isMatch) pointerTags.push("MATCH")
                else {
                  if (js.scanIndex === idx) pointerTags.push("SCAN i")
                  if (js.endpointIndex === idx) pointerTags.push("END-1")
                  else if (endpointProbeSet.has(idx) && role !== "eliminated") {
                    pointerTags.push("EP")
                  } else if (scanProbeSet.has(idx) && role !== "eliminated") {
                    pointerTags.push("SCANNED")
                  }
                }

                return (
                  <div
                    key={item.id}
                    ref={(el) => {
                      cellRefs.current[idx] = el
                    }}
                    className="rabit-js-cell-column"
                    style={{ gridColumn: `${idx + 1}` }}
                  >
                    {showIndices && (
                      <span
                        style={{
                          fontSize: "0.66rem",
                          fontFamily: "var(--font-mono)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        [{idx}]
                      </span>
                    )}
                    <div
                      className="rabit-js-cell-tile"
                      data-role={role}
                      data-testid={`js-cell-${idx}`}
                    >
                      <span>{item.value}</span>
                      {pointerTags.length > 0 && (
                        <span className="rabit-js-cell-tag">
                          {pointerTags.join(" · ")}
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </InsetPanel>

      {/* Jump-Size, Endpoint, and Scan Inspectors */}
      <div className="rabit-js-inspector-grid">
        <InsetPanel>
          <Stack gap={4}>
            <span
              style={{
                fontSize: "0.7rem",
                fontWeight: 700,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: "var(--text-secondary)",
              }}
            >
              Jump-size calculation
            </span>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.78rem" }}>
              <div>Array length = {n}</div>
              {js.strategy === "automatic" ? (
                <div>
                  floor(√{n}) = {sqrtFloor}
                </div>
              ) : (
                <div>Custom jump size = {js.jumpSize ?? "n/a"}</div>
              )}
              <div>
                Blocks = {blocksToRender.length}{" "}
                {lastBlock ? `(final len ${lastBlock.length})` : ""}
              </div>
            </div>
          </Stack>
        </InsetPanel>

        <InsetPanel>
          <Stack gap={4}>
            <span
              style={{
                fontSize: "0.7rem",
                fontWeight: 700,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: "var(--text-secondary)",
              }}
            >
              Endpoint inspector
            </span>
            {js.blockStart !== null && js.blockEnd !== null && js.endpointIndex !== null ? (
              <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.78rem" }}>
                <div>
                  Block: [{js.blockStart}, {js.blockEnd}) · end-1 ={" "}
                  {js.endpointIndex}
                </div>
                <div>
                  a[{js.endpointIndex}] ={" "}
                  {state.items[js.endpointIndex]?.value ?? "?"} vs target{" "}
                  {js.target}
                </div>
                <div>
                  {js.activeComparison?.phase === "jump"
                    ? `${js.activeComparison.value} < ${js.activeComparison.target} -> ${js.activeComparison.passed}`
                    : js.candidateBlock
                      ? "Candidate block selected"
                      : "Inspecting block endpoint"}
                </div>
              </div>
            ) : (
              <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                Waiting for block selection.
              </Text>
            )}
          </Stack>
        </InsetPanel>

        <InsetPanel>
          <Stack gap={4}>
            <span
              style={{
                fontSize: "0.7rem",
                fontWeight: 700,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: "var(--text-secondary)",
              }}
            >
              Scan &amp; result inspector
            </span>
            {js.result ? (
              <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.78rem" }}>
                <div>
                  Result:{" "}
                  <strong>
                    {js.result.found ? `Found at [${js.result.index}]` : "Not found (-1)"}
                  </strong>
                </div>
                <div>
                  Candidate block:{" "}
                  {js.result.candidateBlock
                    ? `[${js.result.candidateBlock.start}, ${js.result.candidateBlock.end})`
                    : "none (all blocks < target)"}
                </div>
                <div>
                  Probes: {state.metrics.endpointProbes} jump +{" "}
                  {state.metrics.scanProbes} scan
                </div>
              </div>
            ) : js.candidateBlock ? (
              <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.78rem" }}>
                <div>
                  Candidate: [{js.candidateBlock.start}, {js.candidateBlock.end})
                </div>
                <div>
                  Scan index:{" "}
                  {js.scanIndex !== null
                    ? `${js.scanIndex} (a[${js.scanIndex}] = ${state.items[js.scanIndex]?.value ?? "?"})`
                    : "starting scan"}
                </div>
                <div>
                  {js.activeComparison?.phase === "scan"
                    ? `${js.activeComparison.value} ${js.activeComparison.operator} ${js.activeComparison.target} -> ${js.activeComparison.passed}`
                    : "Scanning left to right"}
                </div>
              </div>
            ) : (
              <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                Sequential scan starts once candidate block is detected.
              </Text>
            )}
          </Stack>
        </InsetPanel>
      </div>

      {/* Clickable Execution History */}
      {js.history.length > 0 && (
        <InsetPanel>
          <Stack gap={8}>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.4rem",
              }}
            >
              <span
                style={{
                  fontSize: "0.7rem",
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: "var(--text-secondary)",
                }}
              >
                Probe &amp; scan history
              </span>
              <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                Click any entry to seek trace
              </span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
              {js.history.map((entry, idx) => (
                <Button
                  key={`${entry.id}-${idx}`}
                  size="sm"
                  variant={entry.kind === "result" ? "primary" : "outline"}
                  onClick={() => onSeekStep?.(entry.stepIndex)}
                >
                  {entry.kind === "jump"
                    ? `B${entry.blockIndex} [${entry.endpointIndex}]=${entry.value}`
                    : entry.note}
                </Button>
              ))}
            </div>
          </Stack>
        </InsetPanel>
      )}
    </Stack>
  )
}

export function JumpSearchStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const js = state.jumpSearchState
  if (!js) return null
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(7.5rem, 1fr))",
        gap: "0.5rem",
      }}
    >
      <InsetPanel>
        <div style={{ fontSize: "0.68rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>
          Block probes
        </div>
        <div style={{ fontSize: "1.15rem", fontWeight: 700, fontFamily: "var(--font-mono)" }}>
          {state.metrics.endpointProbes}
        </div>
      </InsetPanel>
      <InsetPanel>
        <div style={{ fontSize: "0.68rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>
          Scan probes
        </div>
        <div style={{ fontSize: "1.15rem", fontWeight: 700, fontFamily: "var(--font-mono)" }}>
          {state.metrics.scanProbes}
        </div>
      </InsetPanel>
      <InsetPanel>
        <div style={{ fontSize: "0.68rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>
          Jump size
        </div>
        <div style={{ fontSize: "1.15rem", fontWeight: 700, fontFamily: "var(--font-mono)" }}>
          {js.jumpSize ?? "n/a"}
        </div>
      </InsetPanel>
      <InsetPanel>
        <div style={{ fontSize: "0.68rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>
          Comparisons
        </div>
        <div style={{ fontSize: "1.15rem", fontWeight: 700, fontFamily: "var(--font-mono)" }}>
          {state.metrics.comparisons}
        </div>
      </InsetPanel>
    </div>
  )
}
