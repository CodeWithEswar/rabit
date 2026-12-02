"use client"

import {
  computeDistributionAnalysis,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"

export function BucketStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const bs = state.bucketState
  if (!bs) return null

  const analysis = computeDistributionAnalysis(bs.buckets, bs.distributedCount)

  return (
    <div
      className="rabit-algo-card"
      style={{
        padding: "0.85rem 0.95rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.55rem",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.45rem",
        }}
      >
        <span className="rabit-algo-section-kicker">
          Bucket Sort Execution Status
        </span>
        <span className="rabit-algo-badge">
          {bs.completedBuckets}/{bs.bucketCount} buckets sorted ·{" "}
          {bs.collectedCount}/{bs.input.length} collected
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
          gap: "0.5rem",
          fontSize: "0.78rem",
        }}
      >
        <div>
          <span style={{ color: "var(--text-tertiary)" }}>Buckets (k): </span>
          <strong>
            {bs.bucketCount} ({bs.configMode})
          </strong>
        </div>
        <div>
          <span style={{ color: "var(--text-tertiary)" }}>Range [min..max]: </span>
          <strong>
            {bs.rangeSize !== null
              ? `${bs.minValue}..${bs.maxValue} (${bs.rangeSize})`
              : "pending scan"}
          </strong>
        </div>
        <div>
          <span style={{ color: "var(--text-tertiary)" }}>Max occupancy: </span>
          <strong>{analysis.maxOccupancy} items</strong>
        </div>
        <div>
          <span style={{ color: "var(--text-tertiary)" }}>Peak aux space: </span>
          <strong>{state.metrics.auxiliaryStorageUnits} units (2n + k)</strong>
        </div>
      </div>
    </div>
  )
}

export function BucketMemoryRenderer({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const bs = state.bucketState
  if (!bs) {
    return (
      <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
        Run Bucket Sort to inspect algorithm auxiliary allocations vs trace storage.
      </p>
    )
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
      <div className="rabit-algo-card" style={{ padding: "0.9rem 1rem" }}>
        <span className="rabit-algo-section-kicker">
          Algorithm Logical Memory Footprint (Theta(n + k))
        </span>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
            gap: "0.6rem",
            marginTop: "0.6rem",
          }}
        >
          <div className="rabit-algo-mini-stat">
            <span>Original input (read-only)</span>
            <strong>{bs.input.length} items</strong>
          </div>
          <div className="rabit-algo-mini-stat">
            <span>Bucket descriptors</span>
            <strong>{bs.bucketCount} slots</strong>
          </div>
          <div className="rabit-algo-mini-stat">
            <span>Bucket element refs</span>
            <strong>{bs.distributedCount} refs</strong>
          </div>
          <div className="rabit-algo-mini-stat">
            <span>Output buffer refs</span>
            <strong>{bs.input.length} slots</strong>
          </div>
          <div className="rabit-algo-mini-stat">
            <span>Temporary held key</span>
            <strong>
              {bs.nestedExecution?.heldKey
                ? `${bs.nestedExecution.heldKey.value}#${bs.nestedExecution.heldKey.initialIndex}`
                : "O(1) slot"}
            </strong>
          </div>
        </div>
      </div>

      <div className="rabit-algo-card" style={{ padding: "0.9rem 1rem" }}>
        <span className="rabit-algo-section-kicker">
          Bucket Occupancies & Range Boundaries
        </span>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
            gap: "0.45rem",
            marginTop: "0.55rem",
          }}
        >
          {bs.buckets.map((b) => (
            <div key={b.id} className="rabit-algo-mini-stat">
              <span>
                {b.id} ({b.emptyDomain ? "empty" : `${b.lowerBound}..${b.upperBound}`})
              </span>
              <strong>{b.elements.length} item(s)</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
