"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"
import { useState } from "react"

const PHASE_LABELS: Record<string, string> = {
  entered: "Entered call",
  "base-case": "Base case (len ≤ 1)",
  "left-recursion": "Waiting for left child",
  "right-recursion": "Waiting for right child",
  merging: "Merging halves",
  partitioning: "Partitioning",
  returning: "Returning",
}

export function CallStackRenderer({
  state,
}: {
  state: UniversalVisualizationState
}) {
  // Show frames top-to-bottom (active frame first)
  const framesTopDown = [...state.recursionFrames].reverse()
  const [selectedFrameId, setSelectedFrameId] = useState<string | null>(null)
  const inspected =
    framesTopDown.find((f) => f.id === selectedFrameId) ?? framesTopDown[0]

  if (framesTopDown.length === 0) {
    return (
      <div
        data-testid="call-stack-empty"
        style={{
          padding: "1rem",
          borderRadius: "10px",
          border: "1px dashed var(--border)",
          color: "var(--text-secondary)",
          fontSize: "0.84rem",
          textAlign: "center",
        }}
      >
        Call stack is empty ({state.phase === "completed" ? "root call returned" : "execution not started"}).
      </div>
    )
  }

  return (
    <div
      style={{
        width: "100%",
        display: "grid",
        gap: "0.85rem",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 230px), 1fr))",
      }}
      role="region"
      aria-label="Live call stack frames"
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "0.7rem",
            color: "var(--text-secondary)",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          <span>TOP (Active frame)</span>
          <span>Depth {framesTopDown.length} / {state.metrics.maxRecursionDepth}</span>
        </div>

        {framesTopDown.map((frame, idx) => {
          const isTop = idx === 0
          const isSelected = inspected?.id === frame.id
          return (
            <button
              key={frame.id}
              type="button"
              onClick={() => setSelectedFrameId(frame.id)}
              data-testid={`stack-frame-${frame.depth}-${frame.lo}-${frame.hi}`}
              style={{
                width: "100%",
                textAlign: "left",
                padding: "0.55rem 0.7rem",
                borderRadius: "8px",
                border: isTop
                  ? "1.5px solid var(--viz-state-key, #8b5cf6)"
                  : isSelected
                    ? "1.5px solid var(--border-strong)"
                    : "1px solid var(--border)",
                background: isTop
                  ? "color-mix(in srgb, var(--viz-state-key, #8b5cf6) 14%, var(--surface-elevated))"
                  : "var(--surface)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.5rem",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              <div>
                <div style={{ fontSize: "0.82rem", fontWeight: 650, fontFamily: "var(--font-mono)" }}>
                  {frame.functionName}({frame.lo}, {frame.hi})
                </div>
                <div style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                  {PHASE_LABELS[frame.phase] ?? frame.phase}
                  {frame.mid !== null ? ` · mid = ${frame.mid}` : ""}
                </div>
              </div>
              <span className="rabit-algo-meta-chip">
                d={frame.depth}
              </span>
            </button>
          )
        })}
      </div>

      {inspected && (
        <div
          className="rabit-algo-surface"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.45rem",
            fontSize: "0.78rem",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <span className="rabit-algo-kicker">Selected stack frame inspector</span>
          <div>
            <strong>Function:</strong> {inspected.functionName}
          </div>
          <div>
            <strong>Range [lo, hi):</strong> [{inspected.lo}, {inspected.hi}) (length {inspected.hi - inspected.lo})
          </div>
          <div>
            <strong>
              {inspected.functionName === "quickSort" ? "Pivot:" : "Midpoint:"}
            </strong>{" "}
            {inspected.functionName === "quickSort"
              ? inspected.pivotValue !== undefined && inspected.pivotValue !== null
                ? `${inspected.pivotValue}${
                    inspected.finalizedPivotIndex !== undefined &&
                    inspected.finalizedPivotIndex !== null
                      ? ` (finalized [${inspected.finalizedPivotIndex}])`
                      : ""
                  }`
                : "n/a (base case / pending)"
              : inspected.mid !== null
                ? inspected.mid
                : "n/a (base case)"}
          </div>
          <div>
            <strong>Depth:</strong> {inspected.depth} · <strong>Phase:</strong> {PHASE_LABELS[inspected.phase] ?? inspected.phase}
          </div>
          <div style={{ fontSize: "0.72rem", color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}>
            Frame ID: {inspected.id}
          </div>
          {inspected.parentId && (
            <div style={{ fontSize: "0.72rem", color: "var(--text-secondary)", fontFamily: "var(--font-mono)" }}>
              Parent: {inspected.parentId}
            </div>
          )}

          {state.partitionState &&
            state.partitionState.frameId === inspected.id && (
              <div
                style={{
                  marginTop: "0.25rem",
                  paddingTop: "0.45rem",
                  borderTop: "1px solid var(--border)",
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "0.45rem 0.75rem",
                }}
              >
                <span>i = {state.partitionState.i}</span>
                <span>
                  j ={" "}
                  {state.partitionState.scanExhausted
                    ? "exhausted"
                    : state.partitionState.j ?? "—"}
                </span>
                <span>pivotIndex = {state.partitionState.pivotIndex}</span>
                <span>pivotValue = {state.partitionState.pivotValue}</span>
              </div>
            )}

          {state.mergeState && state.mergeState.frameId === inspected.id && (
            <div
              style={{
                marginTop: "0.25rem",
                paddingTop: "0.45rem",
                borderTop: "1px solid var(--border)",
                display: "flex",
                flexWrap: "wrap",
                gap: "0.45rem 0.75rem",
              }}
            >
              <span>i = {state.mergeState.i} (L={state.mergeState.leftBuffer.length})</span>
              <span>j = {state.mergeState.j} (R={state.mergeState.rightBuffer.length})</span>
              <span>k = {state.mergeState.k}</span>
              <span>
                Remaining:{" "}
                {Math.max(0, state.mergeState.leftBuffer.length - state.mergeState.i) +
                  Math.max(0, state.mergeState.rightBuffer.length - state.mergeState.j)}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
