"use client"

import type {
  DequeEntryView,
  FrequencyEntryState,
  SlidingWindowVisualizationState,
  UniversalVisualizationState,
  WindowRange,
} from "@rabit/algorithm-engine"
import {
  SLIDING_WINDOW_MODE_COMPLEXITIES,
  formatHalfOpenRange,
  getSlidingWindowPhaseLabel,
} from "@rabit/algorithm-engine"
import { Badge, Button, Card, InsetPanel, Stack, Text } from "@rabit/ui"
import { useState } from "react"
import { useResolvedVisualizationOptions } from "../../stores/algorithm-session-store"

export interface SlidingWindowVisualizationProps {
  state: UniversalVisualizationState
  rendererMode?: "sliding-window" | "array-memory" | "array-bars"
  onSeekStep?: (stepIndex: number) => void
}

function isIndexInRange(idx: number, range: WindowRange | null): boolean {
  if (!range) return false
  return idx >= range.start && idx < range.endExclusive
}

function WindowSequenceView({
  sw,
  showIndices,
  showBestWindow,
  showIncomingOutgoing,
}: {
  sw: SlidingWindowVisualizationState
  showIndices: boolean
  showBestWindow: boolean
  showIncomingOutgoing: boolean
}) {
  const elements: Array<number | string> = sw.isTextMode ? sw.symbols : sw.values
  const activeLen = Math.max(0, sw.activeRange.endExclusive - sw.activeRange.start)

  return (
    <div style={{ display: "grid", gap: "0.45rem" }}>
      <div
        className="rabit-algo-row"
        style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "0.4rem" }}
      >
        <span className="rabit-algo-kicker">
          {sw.isTextMode
            ? `Code points (${elements.length})`
            : `Array A (${elements.length})`}
        </span>
        <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
          <Badge tone={sw.windowValid ? "information" : "warning"}>
            Active {formatHalfOpenRange(sw.activeRange)} · len {activeLen}
          </Badge>
          {showBestWindow && sw.bestRange && (
            <Badge tone="success">
              Best {formatHalfOpenRange(sw.bestRange)} (len {sw.bestRange.endExclusive - sw.bestRange.start})
            </Badge>
          )}
        </div>
      </div>

      <div className="rabit-prefix-cells-scroll">
        <div
          className="rabit-prefix-cells-row"
          role="list"
          aria-label="Sliding window sequence"
        >
          {elements.length === 0 ? (
            <InsetPanel style={{ padding: "0.55rem 0.85rem" }}>
              <Text variant="body" style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                Empty sequence ([])
              </Text>
            </InsetPanel>
          ) : (
            elements.map((item, idx) => {
              const inActive = isIndexInRange(idx, sw.activeRange)
              const inBest = showBestWindow && isIndexInRange(idx, sw.bestRange)
              const isIncoming = showIncomingOutgoing && sw.incomingIndex === idx
              const isOutgoing = showIncomingOutgoing && sw.outgoingIndex === idx
              const isLeft = idx === sw.activeRange.start && activeLen > 0
              const isRight = idx === sw.activeRange.endExclusive - 1 && activeLen > 0

              const markers: Array<{ key: string; label: string; tone: string }> = []
              if (isLeft) markers.push({ key: "L", label: "L", tone: "primary" })
              if (isRight) markers.push({ key: "R", label: "R", tone: "secondary" })
              if (isIncoming) markers.push({ key: "in", label: "+in", tone: "accent" })
              if (isOutgoing) markers.push({ key: "out", label: "-out", tone: "warning" })

              return (
                <div
                  key={`sw-cell-${idx}`}
                  role="listitem"
                  className="rabit-prefix-cell rabit-sw-cell"
                  data-sw-active={inActive ? "true" : undefined}
                  data-sw-invalid={inActive && !sw.windowValid ? "true" : undefined}
                  data-sw-best={inBest ? "true" : undefined}
                  data-sw-incoming={isIncoming ? "true" : undefined}
                  data-sw-outgoing={isOutgoing ? "true" : undefined}
                  aria-label={`[${idx}] = ${String(item)}${inActive ? ", inside active window" : ""}${inBest ? ", inside best window" : ""}`}
                >
                  {markers.length > 0 && (
                    <div className="rabit-tp-pointer-stack">
                      {markers.map((m) => (
                        <span
                          key={m.key}
                          className="rabit-sw-marker"
                          data-tone={m.tone}
                        >
                          {m.label}
                        </span>
                      ))}
                    </div>
                  )}
                  {showIndices && (
                    <span className="rabit-prefix-cell-idx">[{idx}]</span>
                  )}
                  <span className="rabit-prefix-cell-val">{String(item)}</span>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}

export function FrequencyMapView({
  entries,
  title = "Live Frequency Map",
  requiredKinds,
  satisfiedKinds,
}: {
  entries: readonly FrequencyEntryState[]
  title?: string
  requiredKinds?: number | null
  satisfiedKinds?: number | null
}) {
  return (
    <Card>
      <div style={{ padding: "0.85rem", display: "grid", gap: "0.55rem" }}>
        <div
          className="rabit-algo-row"
          style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "0.4rem" }}
        >
          <span className="rabit-algo-kicker">{title}</span>
          <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
            <Badge tone="information">Live keys {entries.length}</Badge>
            {requiredKinds !== null && requiredKinds !== undefined && (
              <Badge
                tone={
                  satisfiedKinds === requiredKinds ? "success" : "warning"
                }
              >
                Satisfied {satisfiedKinds ?? 0} / {requiredKinds} kinds
              </Badge>
            )}
          </div>
        </div>
        {entries.length === 0 ? (
          <Text variant="body" style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
            No active frequency entries.
          </Text>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="rabit-tp-candidate-table">
              <thead>
                <tr>
                  <th>Key</th>
                  {requiredKinds !== null && requiredKinds !== undefined && (
                    <th>Required</th>
                  )}
                  <th>Count</th>
                  <th>State</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={`freq-${entry.key}`}>
                    <td>
                      <code>{entry.key}</code>
                    </td>
                    {requiredKinds !== null && requiredKinds !== undefined && (
                      <td>{entry.required ?? 0}</td>
                    )}
                    <td>{entry.count}</td>
                    <td>
                      <Badge
                        tone={
                          entry.status === "satisfied"
                            ? "success"
                            : entry.status === "required-missing"
                              ? "warning"
                              : entry.status === "excess"
                                ? "note"
                                : "information"
                        }
                      >
                        {entry.status ?? "active"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Card>
  )
}

export function MonotonicDequeView({
  entries,
  capacity,
  recentRemoval,
  label,
}: {
  entries: readonly DequeEntryView[]
  capacity: number
  recentRemoval: SlidingWindowVisualizationState["recentDequeRemoval"]
  label: string
}) {
  return (
    <Card>
      <div style={{ padding: "0.85rem", display: "grid", gap: "0.55rem" }}>
        <div
          className="rabit-algo-row"
          style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "0.4rem" }}
        >
          <span className="rabit-algo-kicker">{label}</span>
          <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
            <Badge tone="information">
              Size {entries.length} / cap {capacity}
            </Badge>
            {recentRemoval && (
              <Badge
                tone={recentRemoval.reason === "expired" ? "warning" : "note"}
              >
                Popped [{recentRemoval.index}]:{recentRemoval.value} ({recentRemoval.reason})
              </Badge>
            )}
          </div>
        </div>

        <div className="rabit-sw-deque-strip" role="list" aria-label="Bounded circular deque">
          <span className="rabit-sw-deque-end">Front →</span>
          {entries.length === 0 ? (
            <Badge tone="note">Empty</Badge>
          ) : (
            entries.map((entry) => (
              <div
                key={`dq-${entry.index}`}
                role="listitem"
                className="rabit-sw-deque-node"
                data-role={entry.role}
              >
                <span className="rabit-sw-deque-idx">[{entry.index}]</span>
                <strong>{entry.value}</strong>
              </div>
            ))
          )}
          <span className="rabit-sw-deque-end">← Back</span>
        </div>
      </div>
    </Card>
  )
}

export function SlidingWindowVisualization({
  state,
}: SlidingWindowVisualizationProps) {
  const options = useResolvedVisualizationOptions("sliding-window")
  const sw = state.slidingWindowState
  if (!sw) return null

  const op = sw.lastOperationDetails
  const hasFreqMap =
    sw.mode === "distinct-count" ||
    sw.mode === "longest-unique-substring" ||
    sw.mode === "at-most-k-distinct" ||
    sw.mode === "exactly-k-distinct" ||
    sw.mode === "permutation-in-string" ||
    sw.mode === "find-anagrams" ||
    sw.mode === "minimum-window-substring" ||
    sw.mode === "character-replacement"

  const hasDeque =
    sw.mode === "first-negative" ||
    sw.mode === "sliding-maximum" ||
    sw.mode === "sliding-minimum"

  return (
    <div data-testid="sliding-window-visualization">
      <Stack gap={12}>
        <Card>
          <div style={{ padding: "0.85rem", display: "grid", gap: "0.75rem" }}>
            <div
              className="rabit-algo-row"
              style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}
            >
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center" }}>
                <Badge tone="information">{sw.mode}</Badge>
                {sw.variant !== "canonical" && (
                  <Badge tone="note">{sw.variant}</Badge>
                )}
                <Badge tone={sw.phase === "COMPLETED" ? "success" : "note"}>
                  {getSlidingWindowPhaseLabel(sw.phase)}
                </Badge>
                {sw.currentSum !== null && (
                  <Badge tone="information">Sum = {sw.currentSum}</Badge>
                )}
                {sw.bestSum !== null && (
                  <Badge tone="success">Best sum = {sw.bestSum}</Badge>
                )}
                {sw.zeroCount !== null && (
                  <Badge tone={sw.zeroCount <= sw.budgetK ? "success" : "warning"}>
                    Zeroes = {sw.zeroCount} / {sw.budgetK}
                  </Badge>
                )}
              </div>
              {options.showOperationMetrics && (
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  <Badge tone="note">
                    Reads {sw.isTextMode ? sw.metrics.characterReads : sw.metrics.elementReads}
                  </Badge>
                  <Badge tone="note">Windows {sw.metrics.evaluatedWindows}</Badge>
                  <Badge tone="note">Best upd {sw.metrics.bestUpdates}</Badge>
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

            {sw.mode === "character-replacement" && (
              <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                <Badge tone="note">
                  Historical Max Frequency: {sw.historicalMaxFrequency ?? 0}
                </Badge>
                <Badge tone="information">
                  Actual Current Window Max: {sw.actualMaxFrequency ?? 0}
                </Badge>
                <Badge tone={sw.windowValid ? "success" : "warning"}>
                  {sw.windowValid
                    ? "Genuinely valid under actualMax"
                    : "Stale window (historicalMax > actualMax)"}
                </Badge>
              </div>
            )}

            <WindowSequenceView
              sw={sw}
              showIndices={options.showIndices}
              showBestWindow={options.showBestWindow}
              showIncomingOutgoing={options.showIncomingOutgoing}
            />

            {sw.patternSymbols.length > 0 && (
              <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap" }}>
                <span className="rabit-algo-kicker">Pattern:</span>
                {sw.patternSymbols.map((c, idx) => (
                  <Badge key={`pat-${idx}`} tone="information">
                    {c}
                  </Badge>
                ))}
              </div>
            )}

            {options.showInvariant && sw.invariant && (
              <InsetPanel style={{ padding: "0.6rem 0.85rem" }}>
                <div style={{ display: "grid", gap: "0.2rem" }}>
                  <div style={{ display: "flex", gap: "0.45rem", alignItems: "center", flexWrap: "wrap" }}>
                    <Badge tone={sw.invariant.holds ? "success" : "warning"}>
                      {sw.invariant.holds ? "Invariant holds" : "Transitioning"}
                    </Badge>
                    <strong style={{ fontSize: "0.84rem" }}>{sw.invariant.label}</strong>
                  </div>
                  <Text variant="body" style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                    {sw.invariant.detail}
                  </Text>
                </div>
              </InsetPanel>
            )}
          </div>
        </Card>

        {options.showFrequencyMap && hasFreqMap && (
          <FrequencyMapView
            entries={sw.frequencies}
            requiredKinds={sw.requiredKinds}
            satisfiedKinds={sw.satisfiedKinds}
            title={
              sw.mode === "minimum-window-substring" ||
              sw.mode === "permutation-in-string" ||
              sw.mode === "find-anagrams"
                ? "Pattern vs Window Frequencies"
                : "Active Window Frequency Map"
            }
          />
        )}

        {options.showDequeView && hasDeque && (
          <MonotonicDequeView
            entries={sw.dequeEntries}
            capacity={sw.dequeCapacity}
            recentRemoval={sw.recentDequeRemoval}
            label={
              sw.mode === "first-negative"
                ? "Bounded Negative Index Queue"
                : sw.mode === "sliding-minimum"
                  ? "Increasing Monotonic Deque"
                  : "Decreasing Monotonic Deque"
            }
          />
        )}

        {sw.windowOutputs.length > 0 && (
          <Card>
            <div style={{ padding: "0.85rem", display: "grid", gap: "0.45rem" }}>
              <span className="rabit-algo-kicker">
                Emitted Window Outputs ({sw.windowOutputs.length})
              </span>
              <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                {sw.windowOutputs.map((outVal, idx) => (
                  <Badge key={`sw-out-${idx}`} tone="information">
                    #{idx + 1}: {outVal === null ? "null" : outVal}
                  </Badge>
                ))}
              </div>
            </div>
          </Card>
        )}

        {sw.result && (
          <Card>
            <div style={{ padding: "0.85rem", display: "grid", gap: "0.35rem" }}>
              <div className="rabit-algo-row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
                <span className="rabit-algo-kicker">Execution Result</span>
                <Badge tone={sw.result.found ? "success" : "note"}>
                  {sw.mode}
                </Badge>
              </div>
              <strong style={{ fontVariantNumeric: "tabular-nums" }}>
                {sw.result.formula}
              </strong>
              <Text variant="body" style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                {sw.result.summary}
              </Text>
            </div>
          </Card>
        )}
      </Stack>
    </div>
  )
}

export function SlidingWindowStatusPanel({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const sw = state.slidingWindowState
  if (!sw) return null

  return (
    <div style={{ display: "grid", gap: "0.65rem" }}>
      <div className="rabit-algo-stat-grid">
        <div className="rabit-algo-stat-card">
          <span className="rabit-algo-kicker">Active range</span>
          <strong>{formatHalfOpenRange(sw.activeRange)}</strong>
        </div>
        {sw.currentSum !== null && (
          <div className="rabit-algo-stat-card">
            <span className="rabit-algo-kicker">Current sum</span>
            <strong>{sw.currentSum}</strong>
          </div>
        )}
        {sw.bestSum !== null && (
          <div className="rabit-algo-stat-card">
            <span className="rabit-algo-kicker">Best sum</span>
            <strong>{sw.bestSum}</strong>
          </div>
        )}
        {sw.bestAverage !== null && (
          <div className="rabit-algo-stat-card">
            <span className="rabit-algo-kicker">Best average</span>
            <strong>{sw.bestAverage}</strong>
          </div>
        )}
        <div className="rabit-algo-stat-card">
          <span className="rabit-algo-kicker">Evaluated</span>
          <strong>{sw.metrics.evaluatedWindows}</strong>
        </div>
      </div>
    </div>
  )
}

export function SlidingWindowExplanation() {
  return (
    <Stack gap={12}>
      <Text variant="body" style={{ fontSize: "0.875rem" }}>
        <strong>Sliding Window</strong> maintains a contiguous half-open range{" "}
        <code>[left, endExclusive)</code> and updates only incoming and outgoing
        boundaries in <code>O(1)</code> or amortized <code>O(1)</code> per step.
      </Text>
      <InsetPanel style={{ padding: "0.75rem" }}>
        <ul style={{ margin: 0, paddingLeft: "1.1rem", display: "grid", gap: "0.35rem", fontSize: "0.875rem" }}>
          <li>
            <strong>Fixed-size rolling sum:</strong>{" "}
            <code>S(i+1) = S(i) - A[i] + A[i+k]</code> reads only <code>2n - k</code>{" "}
            elements in <code>Θ(1)</code> auxiliary space.
          </li>
          <li>
            <strong>Variable-size &amp; frequency maps:</strong> Right and left each
            advance monotonically at most <code>n</code> times across valid invariants.
          </li>
          <li>
            <strong>Monotonic circular deque:</strong> Expires front indices{" "}
            <code>&lt; left</code> and pops dominated back entries in bounded{" "}
            <code>O(k)</code> memory.
          </li>
        </ul>
      </InsetPanel>
    </Stack>
  )
}

export function SlidingWindowComplexityExplorer() {
  const rows = Object.values(SLIDING_WINDOW_MODE_COMPLEXITIES)
  return (
    <div style={{ overflowX: "auto" }}>
      <table className="rabit-tp-candidate-table">
        <thead>
          <tr>
            <th>Mode</th>
            <th>Time</th>
            <th>Aux Space</th>
            <th>Output Space</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.mode}>
              <td><code>{r.mode}</code></td>
              <td>{r.timeComplexity}</td>
              <td>{r.auxiliarySpace}</td>
              <td>{r.outputSpace}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function SlidingWindowChallenge() {
  const [choice, setChoice] = useState<string | null>(null)
  return (
    <Card>
      <div style={{ padding: "0.85rem", display: "grid", gap: "0.65rem" }}>
        <span className="rabit-algo-kicker">Quick Check · Rolling Update Formula</span>
        <Text variant="body" style={{ fontSize: "0.875rem" }}>
          Given <code>A = [2, 1, 5, 1, 3, 2]</code> and window size <code>k = 3</code>,
          window <code>[1, 4)</code> (<code>[1, 5, 1]</code>) has sum <code>7</code>.
          When sliding right to <code>[2, 5)</code> (<code>[5, 1, 3]</code>), which
          elements does rolling update touch?
        </Text>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <Button
            size="sm"
            variant={choice === "rolling" ? "primary" : "outline"}
            onClick={() => setChoice("rolling")}
          >
            Subtract A[1]=1, Add A[4]=3 (7 - 1 + 3 = 9)
          </Button>
          <Button
            size="sm"
            variant={choice === "rescan" ? "primary" : "outline"}
            onClick={() => setChoice("rescan")}
          >
            Re-read all 3 elements 5 + 1 + 3 = 9
          </Button>
        </div>
        {choice && (
          <InsetPanel style={{ padding: "0.65rem" }}>
            <Text variant="body" style={{ fontSize: "0.875rem" }}>
              {choice === "rolling"
                ? "Correct: Overlapping elements 5 and 1 stay in the accumulator, so rolling sum needs only 2 reads, 1 subtraction, and 1 addition."
                : "Rolling updates avoid rescanning overlapping elements [5, 1]; subtracting A[1]=1 and adding A[4]=3 computes 9 in O(1)."}
            </Text>
          </InsetPanel>
        )}
      </div>
    </Card>
  )
}
