"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"

/**
 * Displays the active temporary left/right auxiliary buffers, dual local comparison
 * pointers (i, j), global main-array write pointer (k), and written merge prefix.
 */
export function MergeWorkspaceRenderer({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const merge = state.mergeState

  if (!merge) {
    return (
      <div
        data-testid="merge-workspace-idle"
        style={{
          padding: "1.2rem 1rem",
          borderRadius: "10px",
          border: "1px dashed var(--border)",
          textAlign: "center",
          color: "var(--text-secondary)",
          fontSize: "0.84rem",
        }}
      >
        No merge is currently active. Once left and right recursive child calls return for a subrange{" "}
        <code>[lo, hi)</code>, left and right auxiliary buffers will be allocated here.
      </div>
    )
  }

  const allVals = [...merge.leftBuffer, ...merge.rightBuffer].map((x) => x.value)
  const counts = new Map<number, number>()
  for (const v of allVals) counts.set(v, (counts.get(v) ?? 0) + 1)
  const hasDup = Array.from(counts.values()).some((c) => c > 1)

  const cmp = merge.activeComparison

  return (
    <div
      data-testid="merge-workspace-active"
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        gap: "0.85rem",
      }}
      role="region"
      aria-label={`Active merge workspace for range [${merge.lo}, ${merge.hi})`}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
          fontSize: "0.78rem",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <span>
          <strong>Merging [{merge.lo}, {merge.mid}) + [{merge.mid}, {merge.hi})</strong>
        </span>
        <span style={{ color: "var(--text-secondary)" }}>
          i = {merge.i} / {merge.leftBuffer.length} · j = {merge.j} / {merge.rightBuffer.length} · k = {merge.k}
        </span>
      </div>

      {/* Left & Right Auxiliary Buffers */}
      <div className="rabit-merge-buffers-grid">
        {/* Left Buffer */}
        <div className="rabit-merge-buffer-card" data-side="left">
          <div className="rabit-merge-buffer-head">
            <span className="rabit-algo-kicker">
              Left buffer [{merge.lo}, {merge.mid})
            </span>
            <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
              {merge.i >= merge.leftBuffer.length ? "Exhausted" : `Head i = ${merge.i}`}
            </span>
          </div>

          <div className="rabit-merge-buffer-cells">
            {merge.leftBuffer.map((item, idx) => {
              const isHead = idx === merge.i
              const consumed = idx < merge.i
              const selected = isHead && merge.selectedSource === "left"
              return (
                <div
                  key={`L-${item.id}`}
                  className="rabit-merge-slot"
                  data-state={
                    selected
                      ? "selected"
                      : isHead
                        ? "head"
                        : consumed
                          ? "consumed"
                          : "ready"
                  }
                >
                  <span className="rabit-cell-index">i={idx}</span>
                  <div className="rabit-merge-slot-box">
                    <strong>{item.value}</strong>
                    {hasDup && (
                      <span style={{ fontSize: "0.62rem", color: "var(--text-secondary)" }}>
                        #{item.initialIndex}
                      </span>
                    )}
                  </div>
                  {isHead && <span className="rabit-cell-pointer-chip">↑ i</span>}
                </div>
              )
            })}
          </div>
        </div>

        {/* Right Buffer */}
        <div className="rabit-merge-buffer-card" data-side="right">
          <div className="rabit-merge-buffer-head">
            <span className="rabit-algo-kicker">
              Right buffer [{merge.mid}, {merge.hi})
            </span>
            <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
              {merge.j >= merge.rightBuffer.length ? "Exhausted" : `Head j = ${merge.j}`}
            </span>
          </div>

          <div className="rabit-merge-buffer-cells">
            {merge.rightBuffer.map((item, idx) => {
              const isHead = idx === merge.j
              const consumed = idx < merge.j
              const selected = isHead && merge.selectedSource === "right"
              return (
                <div
                  key={`R-${item.id}`}
                  className="rabit-merge-slot"
                  data-state={
                    selected
                      ? "selected"
                      : isHead
                        ? "head"
                        : consumed
                          ? "consumed"
                          : "ready"
                  }
                >
                  <span className="rabit-cell-index">j={idx}</span>
                  <div className="rabit-merge-slot-box">
                    <strong>{item.value}</strong>
                    {hasDup && (
                      <span style={{ fontSize: "0.62rem", color: "var(--text-secondary)" }}>
                        #{item.initialIndex}
                      </span>
                    )}
                  </div>
                  {isHead && <span className="rabit-cell-pointer-chip">↑ j</span>}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Comparison or remainder banner */}
      {cmp ? (
        <div
          data-testid="merge-comparison-decision"
          style={{
            display: "flex",
            justifyContent: "center",
            fontSize: "0.8rem",
            fontWeight: 600,
            padding: "0.35rem 0.7rem",
            borderRadius: "8px",
            border: "1px solid var(--viz-state-compare)",
            background: "var(--surface)",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {cmp.leftValue} ≤ {cmp.rightValue} →{" "}
          {cmp.isTie
            ? "Tie! Select left element to preserve stability"
            : cmp.chooseLeft
              ? `True · Select ${cmp.leftValue} (left)`
              : `False · Select ${cmp.rightValue} (right)`}
        </div>
      ) : merge.exhaustedSide ? (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            fontSize: "0.78rem",
            padding: "0.35rem 0.7rem",
            borderRadius: "8px",
            border: "1px solid var(--border)",
            background: "var(--surface)",
          }}
        >
          {merge.exhaustedSide === "left" ? "Left" : "Right"} buffer exhausted — copying remaining{" "}
          {merge.exhaustedSide === "left" ? "right" : "left"} elements without ordering comparisons.
        </div>
      ) : null}

      {/* Merged Output */}
      <div className="rabit-merge-buffer-card" data-side="output">
        <div className="rabit-merge-buffer-head">
          <span className="rabit-algo-kicker">
            Merged output in main array a[{merge.lo}..{merge.hi - 1}]
          </span>
          <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
            Write index k = {merge.k}
          </span>
        </div>

        <div className="rabit-merge-buffer-cells">
          {merge.writtenOutput.map((slot, offset) => {
            const globalIdx = merge.lo + offset
            const isTargetK = globalIdx === merge.k
            return (
              <div
                key={`out-${globalIdx}`}
                className="rabit-merge-slot"
                data-state={slot ? "written" : "unwritten"}
              >
                <span className="rabit-cell-index">[{globalIdx}]</span>
                <div className="rabit-merge-slot-box">
                  <strong>{slot ? slot.value : "–"}</strong>
                  {slot && hasDup && (
                    <span style={{ fontSize: "0.62rem", color: "var(--text-secondary)" }}>
                      #{slot.initialIndex}
                    </span>
                  )}
                </div>
                {isTargetK && <span className="rabit-cell-pointer-chip">↑ k</span>}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
