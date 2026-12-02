"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"

export function RadixStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const rs = state.radixState
  if (!rs) return null

  const progressRatio =
    rs.totalPasses > 0
      ? Math.round((rs.completedPasses.length / rs.totalPasses) * 100)
      : rs.phase === "completed"
        ? 100
        : 0

  return (
    <div
      className="rabit-algo-card"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "0.6rem",
        padding: "0.85rem 0.95rem",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
        }}
      >
        <span className="rabit-algo-section-kicker">LSD Radix Pass Status</span>
        <span className="rabit-algo-badge">
          {rs.completedPasses.length}/{rs.totalPasses} passes ({progressRatio}%)
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))",
          gap: "0.5rem",
          fontSize: "0.78rem",
        }}
      >
        <div>
          <span style={{ color: "var(--text-tertiary)" }}>Base / Buckets: </span>
          <strong>b = {rs.base}</strong>
        </div>
        <div>
          <span style={{ color: "var(--text-tertiary)" }}>Max key: </span>
          <strong>{rs.maxValue ?? "scanning..."}</strong>
        </div>
        <div>
          <span style={{ color: "var(--text-tertiary)" }}>Current exponent: </span>
          <strong>
            {rs.base}^{rs.activeDigitPosition} = {rs.exponent}
          </strong>
        </div>
        <div>
          <span style={{ color: "var(--text-tertiary)" }}>Aux space (2n + b): </span>
          <strong>{state.metrics.auxiliaryStorageUnits} slots</strong>
        </div>
      </div>
    </div>
  )
}

export function RadixMemoryRenderer({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const rs = state.radixState
  if (!rs) {
    return (
      <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
        Run Radix Sort to inspect working[0..n-1], output[0..n-1], and count[0..b-1] memory allocations.
      </p>
    )
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
      <div className="rabit-algo-card" style={{ padding: "0.9rem 1rem" }}>
        <span className="rabit-algo-section-kicker">
          Synchronized Auxiliary Memory Footprint (Theta(n + b))
        </span>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
            gap: "0.65rem",
            marginTop: "0.6rem",
          }}
        >
          <div className="rabit-algo-mini-stat">
            <span>working[0..{Math.max(0, rs.working.length - 1)}]</span>
            <strong>{rs.working.length} units</strong>
          </div>
          <div className="rabit-algo-mini-stat">
            <span>output[0..{Math.max(0, rs.output.length - 1)}]</span>
            <strong>{rs.output.length} units</strong>
          </div>
          <div className="rabit-algo-mini-stat">
            <span>count[0..{rs.base - 1}]</span>
            <strong>{rs.counts.length || rs.base} units</strong>
          </div>
          <div className="rabit-algo-mini-stat">
            <span>Peak allocated</span>
            <strong>{state.metrics.auxiliaryStorageUnits} units</strong>
          </div>
        </div>
      </div>

      <div className="rabit-algo-card" style={{ padding: "0.9rem 1rem" }}>
        <span className="rabit-algo-section-kicker">
          Count Buffer Values ({rs.countSemanticMode})
        </span>
        <div className="rabit-radix-memory-cells" style={{ marginTop: "0.55rem" }}>
          {(rs.counts.length > 0 ? rs.counts : new Array<number>(rs.base).fill(0)).map(
            (val, digit) => (
              <div
                key={digit}
                className="rabit-radix-memory-cell"
                data-active={rs.countIndex === digit ? "true" : "false"}
              >
                <span>[{digit.toString(16).toUpperCase()}]</span>
                <strong>{val}</strong>
              </div>
            ),
          )}
        </div>
      </div>
    </div>
  )
}
