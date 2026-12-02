"use client"

import {
  heapLeftChildIndex,
  heapParentIndex,
  heapRightChildIndex,
  verifyHeapProperty,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"

export function HeapStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const heap = state.heapState
  const n = state.items.length
  const mode = heap?.mode ?? state.heapMode ?? "max"
  const activeCount = heap ? heap.heapSize : n
  const liveInvariant = verifyHeapProperty(
    state.items.map((i) => i.value),
    activeCount,
    mode,
    heap?.lastInvariant?.status ?? "idle",
  )

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
      <div
        className="rabit-algo-surface"
        style={{
          padding: "0.65rem 0.9rem",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.6rem",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <div className="rabit-algo-row" style={{ flexWrap: "wrap", gap: "0.5rem 0.75rem" }}>
          <span className="rabit-algo-kicker">Heap &amp; boundary</span>
          <strong style={{ fontSize: "0.84rem" }}>
            {state.phase === "completed"
              ? `Completed (${mode}-heap)`
              : heap?.phase === "building-heap"
                ? `Floyd build node [${heap.buildIndex ?? "—"}]`
                : heap?.phase === "extracting-root"
                  ? `Extract [0] → [${heap.extractionIndex ?? "—"}]`
                  : heap?.phase === "restoring-heap"
                    ? `Sift-down root [${heap.rootIndex ?? 0}]`
                    : `Active heap [0, ${activeCount})`}
          </strong>
          <span className="rabit-algo-meta-chip" data-testid="heap-invariant-pill">
            {state.phase === "completed"
              ? "Execution complete"
              : heap?.phase === "building-heap" && !liveInvariant.valid
                ? `Construction in progress (${liveInvariant.validEdges}/${liveInvariant.checkedEdges} valid)`
                : liveInvariant.valid
                  ? `Heap invariant verified (${liveInvariant.checkedEdges} edges)`
                  : `Restoration needed (${liveInvariant.violations.length} violation)`}
          </span>
        </div>

        <div className="rabit-algo-row" style={{ gap: "0.85rem", fontSize: "0.76rem", flexWrap: "wrap" }}>
          <span>
            <span style={{ color: "var(--text-secondary)" }}>Build cmp/swp: </span>
            <strong>
              {heap?.constructionComparisons ?? 0}/{heap?.constructionSwaps ?? 0}
            </strong>
          </span>
          <span>
            <span style={{ color: "var(--text-secondary)" }}>Extract cmp/swp: </span>
            <strong>
              {heap?.extractionComparisons ?? 0}/{heap?.extractionSwaps ?? 0}
            </strong>
          </span>
          <span>
            <span style={{ color: "var(--text-secondary)" }}>Root extracts: </span>
            <strong>{state.metrics.rootExtractions}</strong>
          </span>
          <span>
            <span style={{ color: "var(--text-secondary)" }}>Heap size: </span>
            <strong>{activeCount}</strong> / {n}
          </span>
          <span>
            <span style={{ color: "var(--text-secondary)" }}>Finalized: </span>
            <strong>{state.completedIndices.length}</strong> / {n}
          </span>
        </div>
      </div>

      {state.phase === "completed" && (
        <div
          role="status"
          data-testid="heap-completion-banner"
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
            <strong>Heap Sort ({mode}-heap) finished cleanly:</strong>{" "}
            {n} positions sorted in {mode === "max" ? "ascending" : "descending"} order. Recorded{" "}
            {state.metrics.comparisons} comparisons ({heap?.constructionComparisons ?? 0} build +{" "}
            {heap?.extractionComparisons ?? 0} extraction/restore), {state.metrics.swaps} swaps (
            {heap?.constructionSwaps ?? 0} build + {heap?.rootExtractionSwaps ?? 0} root extract +{" "}
            {heap?.restorationSwaps ?? 0} restore), and {state.metrics.writes} main-array writes.
          </div>
          <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>
            Note: In-place Θ(1) auxiliary space executes without a second heap data structure; tree nodes reflect the live array indices.
          </div>
        </div>
      )}
    </div>
  )
}

export function HeapPropertyInspector({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const heap = state.heapState
  const mode = heap?.mode ?? state.heapMode ?? "max"
  const activeSize = heap ? heap.heapSize : state.items.length
  const report = verifyHeapProperty(
    state.items.map((x) => x.value),
    activeSize,
    mode,
    heap?.lastInvariant?.status ?? "idle",
  )

  return (
    <div className="rabit-qs-panel-card" data-testid="heap-property-inspector">
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.4rem",
        }}
      >
        <span className="rabit-algo-kicker">Heap property verification ({mode}-heap)</span>
        <span className="rabit-algo-meta-chip">
          {report.valid ? "Valid" : `${report.violations.length} violation(s)`}
        </span>
      </div>
      <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
        Active heap size: <strong>{report.heapSize}</strong> · Valid edges:{" "}
        <strong>
          {report.validEdges}/{report.checkedEdges}
        </strong>
      </div>
      {report.violations.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
          {report.violations.slice(0, 4).map((v) => (
            <span key={`${v.parentIndex}-${v.childIndex}`} className="rabit-algo-meta-chip">
              [{v.parentIndex}]={v.parentValue} → [{v.childIndex}]={v.childValue}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export function HeapMemoryRenderer({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const heap = state.heapState
  const n = state.items.length
  const activeSize = heap ? heap.heapSize : n
  const parentPtr = heap?.rootIndex ?? null
  const leftPtr =
    parentPtr !== null ? heapLeftChildIndex(parentPtr, activeSize) : null
  const rightPtr =
    parentPtr !== null ? heapRightChildIndex(parentPtr, activeSize) : null

  return (
    <div
      style={{ display: "flex", flexDirection: "column", gap: "0.8rem", width: "100%" }}
      role="region"
      aria-label="Heap Sort memory layout inspector"
    >
      <div className="rabit-qs-panel-card">
        <span className="rabit-algo-kicker">O(1) In-place storage architecture</span>
        <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-secondary)" }}>
          The complete binary tree is a purely logical view mapped onto array indices{" "}
          <code>[0, heapSize)</code> via <code>2i + 1</code> and <code>2i + 2</code>. No secondary
          tree nodes or heap arrays are allocated by the canonical algorithm (excluding trace UI infrastructure).
        </p>
      </div>

      <div className="rabit-algo-metrics-grid">
        <div className="rabit-algo-metric-card">
          <span className="rabit-algo-kicker">Working array</span>
          <span className="rabit-algo-metric-val">{n}</span>
          <span style={{ fontSize: "0.73rem", color: "var(--text-secondary)" }}>Total main slots</span>
        </div>
        <div className="rabit-algo-metric-card">
          <span className="rabit-algo-kicker">Active heap</span>
          <span className="rabit-algo-metric-val">[0, {activeSize})</span>
          <span style={{ fontSize: "0.73rem", color: "var(--text-secondary)" }}>
            {activeSize} heap slot(s)
          </span>
        </div>
        <div className="rabit-algo-metric-card">
          <span className="rabit-algo-kicker">Finalized suffix</span>
          <span className="rabit-algo-metric-val">[{activeSize}, {n})</span>
          <span style={{ fontSize: "0.73rem", color: "var(--text-secondary)" }}>
            {n - activeSize} locked slot(s)
          </span>
        </div>
        <div className="rabit-algo-metric-card">
          <span className="rabit-algo-kicker">Auxiliary heap RAM</span>
          <span className="rabit-algo-metric-val">O(1)</span>
          <span style={{ fontSize: "0.73rem", color: "var(--text-secondary)" }}>
            Scalar loop indices only
          </span>
        </div>
      </div>

      <div className="rabit-qs-panel-card">
        <span className="rabit-algo-kicker">Active scalar index pointers</span>
        <div className="rabit-algo-row" style={{ gap: "0.5rem 1rem", fontSize: "0.78rem" }}>
          <span>
            root: <strong>{parentPtr ?? "—"}</strong>
          </span>
          <span>
            parent(root): <strong>{parentPtr !== null ? heapParentIndex(parentPtr) ?? "none" : "—"}</strong>
          </span>
          <span>
            left: <strong>{leftPtr ?? "—"}</strong>
          </span>
          <span>
            right: <strong>{rightPtr ?? "—"}</strong>
          </span>
          <span>
            best: <strong>{heap?.candidateIndex ?? "—"}</strong>
          </span>
          <span>
            extractEnd: <strong>{heap?.extractionIndex ?? "—"}</strong>
          </span>
        </div>
      </div>
    </div>
  )
}
