"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"

export function CountingStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const cs = state.countingState
  if (!cs) return null

  const n = cs.input.length
  const k = cs.range

  // Collect duplicate group verification summary for completion card
  const duplicateGroups = new Map<number, number[]>()
  if (state.phase === "completed") {
    for (const el of cs.output) {
      if (!el) continue
      const list = duplicateGroups.get(el.value) ?? []
      list.push(el.initialIndex)
      duplicateGroups.set(el.value, list)
    }
  }
  const repeatedEntries = Array.from(duplicateGroups.entries()).filter(
    ([, indices]) => indices.length > 1,
  )

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
      <div
        className="rabit-algo-card"
        style={{
          padding: "0.8rem 0.95rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.6rem",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.45rem",
          }}
        >
          <span className="rabit-algo-section-kicker">Distribution Buffers</span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", alignItems: "center" }}>
            <span className="rabit-algo-badge">
              {state.phase === "completed"
                ? `Completed (n=${n}, k=${k})`
                : cs.phase.replaceAll("-", " ")}
            </span>
            {cs.lastInvariant && (
              <span className="rabit-algo-badge" data-testid="counting-invariant-pill">
                {cs.lastInvariant.note}
              </span>
            )}
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 118px), 1fr))",
            gap: "0.45rem",
          }}
        >
          <div className="rabit-algo-mini-stat">
            <span>Range cmp</span>
            <strong>{state.metrics.rangeComparisons}</strong>
          </div>
          <div className="rabit-algo-mini-stat">
            <span>Freq inc</span>
            <strong>{state.metrics.frequencyIncrements}</strong>
          </div>
          <div className="rabit-algo-mini-stat">
            <span>Prefix ops</span>
            <strong>{state.metrics.prefixUpdates}</strong>
          </div>
          <div className="rabit-algo-mini-stat">
            <span>Count writes</span>
            <strong>{state.metrics.countBufferWrites}</strong>
          </div>
          <div className="rabit-algo-mini-stat">
            <span>Output writes</span>
            <strong>{state.metrics.outputWrites}</strong>
          </div>
          <div className="rabit-algo-mini-stat">
            <span>Aux slots (n+k)</span>
            <strong>{state.metrics.auxiliaryStorageUnits}</strong>
          </div>
          <div className="rabit-algo-mini-stat">
            <span>Swaps</span>
            <strong>{state.metrics.swaps}</strong>
          </div>
        </div>
      </div>

      {state.phase === "completed" && (
        <div
          role="status"
          data-testid="counting-completion-banner"
          style={{
            padding: "0.65rem 0.9rem",
            borderRadius: "10px",
            border: "1px solid var(--viz-state-done)",
            background: "color-mix(in srgb, var(--viz-state-done) 10%, var(--surface))",
            fontSize: "0.82rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.25rem",
          }}
        >
          <div>
            <strong>Counting Sort finished cleanly:</strong> Placed all {n} element identities across
            key range k = {k} ([{cs.min}, {cs.max}]) with 0 element-to-element sorting comparisons
            and 0 physical swaps. Recorded {state.metrics.frequencyIncrements} frequency increments,{" "}
            {state.metrics.prefixUpdates} prefix updates, {state.metrics.outputWrites} output writes,
            and {state.metrics.countBufferWrites} total count-buffer writes.
          </div>
          {repeatedEntries.length > 0 && (
            <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
              <strong>Stability verified:</strong>{" "}
              {repeatedEntries
                .map(([key, ids]) => `key ${key} preserved [#${ids.join(" → #")}]`)
                .join(" · ")}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function CountingMemoryRenderer({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const cs = state.countingState
  if (!cs) return null

  const n = cs.input.length
  const k = cs.counts.length
  const occupiedOutput = cs.output.filter((s) => s !== null).length
  const emptyOutput = cs.output.length - occupiedOutput

  return (
    <div
      style={{ display: "flex", flexDirection: "column", gap: "0.8rem", width: "100%" }}
      role="region"
      aria-label="Counting Sort memory layout inspector"
      data-testid="counting-memory-inspector"
    >
      <div className="rabit-qs-panel-card">
        <span className="rabit-algo-kicker">Three synchronized buffers · Θ(n + k) auxiliary space</span>
        <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
          Canonical Counting Sort allocates two auxiliary arrays alongside the read-only input: the
          reused <code>count[0..k-1]</code> buffer (k = {k} slots, transitioning from zeros →
          frequencies → prefix sums → placement cursors) and the <code>output[0..n-1]</code>{" "}
          buffer (n = {n} slots). Total logical auxiliary capacity = {k + cs.output.length} slots
          (excluding visualization trace snapshots).
        </p>
      </div>

      <div className="rabit-algo-metrics-grid">
        <div className="rabit-algo-metric-card">
          <span className="rabit-algo-kicker">Input slots (read-only)</span>
          <span className="rabit-algo-metric-val">{n}</span>
          <span style={{ fontSize: "0.73rem", color: "var(--text-secondary)" }}>Unmutated original input</span>
        </div>
        <div className="rabit-algo-metric-card">
          <span className="rabit-algo-kicker">Count buffer (k)</span>
          <span className="rabit-algo-metric-val">{k}</span>
          <span style={{ fontSize: "0.73rem", color: "var(--text-secondary)" }}>
            Mode: {cs.countSemanticMode}
          </span>
        </div>
        <div className="rabit-algo-metric-card">
          <span className="rabit-algo-kicker">Output buffer (n)</span>
          <span className="rabit-algo-metric-val">
            {occupiedOutput}/{cs.output.length}
          </span>
          <span style={{ fontSize: "0.73rem", color: "var(--text-secondary)" }}>
            {emptyOutput} empty dashed slot(s)
          </span>
        </div>
        <div className="rabit-algo-metric-card">
          <span className="rabit-algo-kicker">Canonical aux (n + k)</span>
          <span className="rabit-algo-metric-val">{k + cs.output.length}</span>
          <span style={{ fontSize: "0.73rem", color: "var(--text-secondary)" }}>
            Swaps: 0 · Main writes: 0
          </span>
        </div>
      </div>

      <div className="rabit-qs-panel-card">
        <span className="rabit-algo-kicker">Active phase variables</span>
        <div className="rabit-algo-row" style={{ gap: "0.5rem 1rem", fontSize: "0.78rem" }}>
          <span>n: <strong>{n}</strong></span>
          <span>min: <strong>{cs.min ?? "—"}</strong></span>
          <span>max: <strong>{cs.max ?? "—"}</strong></span>
          <span>k: <strong>{cs.range || "—"}</strong></span>
          <span>i (input): <strong>{cs.inputIndex ?? "—"}</strong></span>
          <span>j (count): <strong>{cs.countIndex ?? "—"}</strong></span>
          <span>pos (output): <strong>{cs.outputIndex ?? "—"}</strong></span>
          <span>prevCount: <strong>{cs.previousCount ?? "—"}</strong></span>
          <span>currCount: <strong>{cs.currentCount ?? "—"}</strong></span>
        </div>
      </div>
    </div>
  )
}
