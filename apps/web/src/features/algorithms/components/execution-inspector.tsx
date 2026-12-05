"use client"

import type {
  AlgorithmCapabilities,
  ComplexityDefinition,
  ExecutionEvent,
  UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@rabit/ui"

const HISTORY_WINDOW_SIZE = 80

export function ExecutionInspector({
  state,
  events,
  currentStep,
  capabilities,
  complexity,
  onSeekStep,
}: {
  state: UniversalVisualizationState | null
  events: readonly ExecutionEvent[]
  currentStep: number
  capabilities: AlgorithmCapabilities
  complexity: ComplexityDefinition
  onSeekStep: (step: number) => void
}) {
  const variables = state ? Object.values(state.variables) : []
  const pointers = state ? Object.values(state.pointers) : []
  const callStack = state?.callStack ?? []
  const memoryBlocks = state?.memoryBlocks ?? []

  // Windowed history slice so 100k events never mount thousands of DOM nodes simultaneously
  const totalEvents = events.length
  const windowStart = Math.max(
    0,
    Math.min(
      Math.max(0, totalEvents - HISTORY_WINDOW_SIZE),
      Math.max(0, currentStep - Math.floor(HISTORY_WINDOW_SIZE / 2)),
    ),
  )
  const visibleEvents = events.slice(
    windowStart,
    windowStart + HISTORY_WINDOW_SIZE,
  )

  return (
    <div className="rabit-algo-frame">
      <div className="rabit-algo-surface">
        <Tabs defaultValue="variables" className="rabit-execution-inspector">
          <TabsList
            className="rabit-inspector-tabs"
            data-native-scrollbar="compact"
          >
            <TabsTrigger value="variables" aria-label="Vars (variables)">
              Vars
            </TabsTrigger>
            <TabsTrigger value="history">
              History ({totalEvents})
            </TabsTrigger>
            {(capabilities.supportsCallStack ||
              capabilities.supportsMemoryInspection) && (
              <TabsTrigger value="runtime" aria-label="Stack & Memory">
                Memory
              </TabsTrigger>
            )}
            <TabsTrigger value="complexity" aria-label="Cost (complexity)">
              Cost
            </TabsTrigger>
          </TabsList>

          <TabsContent value="variables" style={{ paddingTop: "0.75rem" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <div>
                <span className="rabit-algo-kicker">Current operation</span>
                <p
                  style={{
                    margin: "0.2rem 0 0",
                    fontSize: "0.85rem",
                    color: "var(--foreground)",
                  }}
                >
                  {state?.lastExplanation ?? "Run or step through execution."}
                </p>
              </div>

              {(pointers.length > 0 || state?.heldKey || state?.holeIndex !== null) && (
                <div>
                  <span className="rabit-algo-kicker">Pointers &amp; conceptual state</span>
                  <div className="rabit-algo-row" style={{ marginTop: "0.35rem", flexWrap: "wrap" }}>
                    {pointers.map((ptr) => (
                      <span
                        key={ptr.name}
                        className="rabit-cell-pointer-chip"
                      >
                        {ptr.name} = [{ptr.index}]
                      </span>
                    ))}
                    {state?.heldKey && (
                      <span
                        className="rabit-cell-pointer-chip"
                        style={{ borderColor: "var(--viz-state-key, var(--border-strong))" }}
                      >
                        held key = {state.heldKey.value} (#{state.heldKey.initialIndex})
                      </span>
                    )}
                    {state?.holeIndex !== null && state?.holeIndex !== undefined && (
                      <span className="rabit-cell-pointer-chip">
                        conceptual hole = [{state.holeIndex}]
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div>
                <span className="rabit-algo-kicker">Variable inspector</span>
                {variables.length === 0 ? (
                  <p
                    style={{
                      margin: "0.35rem 0 0",
                      fontSize: "0.8125rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    No active local variables at step {Math.max(0, currentStep + 1)}.
                  </p>
                ) : (
                  <div
                    className="rabit-var-grid"
                    style={{ marginTop: "0.35rem" }}
                  >
                    {variables.map((variable) => {
                      const updatedThisStep =
                        variable.changedAtStep === currentStep
                      return (
                        <div
                          key={variable.name}
                          className="rabit-var-chip"
                          data-updated={updatedThisStep ? "true" : undefined}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: "0.45rem",
                              fontSize: "0.72rem",
                              color: "var(--text-secondary)",
                            }}
                          >
                            <strong
                              style={{
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                              title={variable.name}
                            >
                              {variable.name}
                            </strong>
                            <span style={{ flexShrink: 0 }}>{variable.valueType}</span>
                          </div>
                          <span
                            style={{
                              fontSize: "0.95rem",
                              fontWeight: 650,
                              fontVariantNumeric: "tabular-nums",
                              fontFamily: "var(--studio-font-code, monospace)",
                            }}
                          >
                            {Array.isArray(variable.value)
                              ? `[${variable.value.join(", ")}]`
                              : String(variable.value)}
                          </span>
                          {variable.previousValue !== undefined &&
                            updatedThisStep && (
                              <span
                                style={{
                                  fontSize: "0.68rem",
                                  color: "var(--text-secondary)",
                                }}
                              >
                                prev: {String(variable.previousValue)}
                              </span>
                            )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="history" style={{ paddingTop: "0.75rem" }}>
            {state?.differenceArrayState && state.differenceArrayState.historyRows.length > 0 ? (
              <div
                className="rabit-history-viewport"
                role="list"
                style={{ overflowX: "auto" }}
              >
                <div style={{ minWidth: "560px", display: "grid", gap: "0.25rem" }}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "42px 110px 46px 140px minmax(140px, 1fr)",
                      gap: "0.4rem",
                      padding: "0.25rem 0.45rem",
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      color: "var(--text-secondary)",
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    <span>Step</span>
                    <span>Phase</span>
                    <span>Idx</span>
                    <span>Operation</span>
                    <span>Explanation</span>
                  </div>
                  {state.differenceArrayState.historyRows.map((entry, idx) => (
                    <button
                      key={`${entry.stepIndex}-${entry.operation}-${idx}`}
                      type="button"
                      className="rabit-history-row"
                      data-current={
                        entry.stepIndex === currentStep ? "true" : undefined
                      }
                      onClick={() => onSeekStep(entry.stepIndex)}
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "42px 110px 46px 140px minmax(140px, 1fr)",
                        gap: "0.4rem",
                        textAlign: "left",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      <span style={{ color: "var(--text-secondary)" }}>
                        #{entry.stepIndex + 1}
                      </span>
                      <span>{entry.phase.replaceAll("_", " ")}</span>
                      <span>{entry.activeIndex ?? "—"}</span>
                      <span>{entry.operation}</span>
                      <span>{entry.explanation}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : state?.suffixSumState && state.suffixSumState.history.length > 0 ? (
              <div
                className="rabit-history-viewport"
                role="list"
                style={{ overflowX: "auto" }}
              >
                <div style={{ minWidth: "560px", display: "grid", gap: "0.25rem" }}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "42px 92px 46px 46px 86px minmax(120px, 1fr)",
                      gap: "0.4rem",
                      padding: "0.25rem 0.45rem",
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      color: "var(--text-secondary)",
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    <span>Step</span>
                    <span>Phase</span>
                    <span>In</span>
                    <span>S</span>
                    <span>Op</span>
                    <span>Explanation</span>
                  </div>
                  {state.suffixSumState.history.map((entry, idx) => (
                    <button
                      key={`${entry.stepIndex}-${entry.operation}-${idx}`}
                      type="button"
                      className="rabit-history-row"
                      data-current={
                        entry.stepIndex === currentStep ? "true" : undefined
                      }
                      onClick={() => onSeekStep(entry.stepIndex)}
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "42px 92px 46px 46px 86px minmax(120px, 1fr)",
                        gap: "0.4rem",
                        textAlign: "left",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      <span style={{ color: "var(--text-secondary)" }}>
                        #{entry.stepIndex + 1}
                      </span>
                      <span>{entry.phase.replaceAll("_", " ")}</span>
                      <span>{entry.inputIndex ?? "—"}</span>
                      <span>{entry.suffixIndex ?? "—"}</span>
                      <span>{entry.operation}</span>
                      <span>{entry.explanation}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : state?.prefixSumState &&
            state.prefixSumState.history.length > 0 ? (
              <div
                className="rabit-history-viewport"
                role="list"
                style={{ overflowX: "auto" }}
              >
                <div style={{ minWidth: "560px", display: "grid", gap: "0.25rem" }}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "42px 92px 46px 46px 86px minmax(120px, 1fr)",
                      gap: "0.4rem",
                      padding: "0.25rem 0.45rem",
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      color: "var(--text-secondary)",
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    <span>Step</span>
                    <span>Phase</span>
                    <span>In</span>
                    <span>P</span>
                    <span>Op</span>
                    <span>Explanation</span>
                  </div>
                  {state.prefixSumState.history.map((entry, idx) => (
                    <button
                      key={`${entry.stepIndex}-${entry.operation}-${idx}`}
                      type="button"
                      className="rabit-history-row"
                      data-current={
                        entry.stepIndex === currentStep ? "true" : undefined
                      }
                      onClick={() => onSeekStep(entry.stepIndex)}
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "42px 92px 46px 46px 86px minmax(120px, 1fr)",
                        gap: "0.4rem",
                        textAlign: "left",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      <span style={{ color: "var(--text-secondary)" }}>
                        #{entry.stepIndex + 1}
                      </span>
                      <span>{entry.phase.replaceAll("_", " ")}</span>
                      <span>{entry.inputIndex ?? "—"}</span>
                      <span>{entry.prefixIndex ?? "—"}</span>
                      <span>{entry.operation}</span>
                      <span>{entry.explanation}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : state?.arrayRotationState &&
            state.arrayRotationState.history.length > 0 ? (
              <div
                className="rabit-history-viewport"
                role="list"
                style={{ overflowX: "auto" }}
              >
                <div style={{ minWidth: "580px", display: "grid", gap: "0.25rem" }}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "42px 86px 52px 46px 46px 86px minmax(120px, 1fr)",
                      gap: "0.4rem",
                      padding: "0.25rem 0.45rem",
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      color: "var(--text-secondary)",
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    <span>Step</span>
                    <span>Phase</span>
                    <span>Cycle</span>
                    <span>Src</span>
                    <span>Dst</span>
                    <span>Op</span>
                    <span>Explanation</span>
                  </div>
                  {state.arrayRotationState.history.map((entry, idx) => (
                    <button
                      key={`${entry.stepIndex}-${entry.operation}-${idx}`}
                      type="button"
                      className="rabit-history-row"
                      data-current={
                        entry.stepIndex === currentStep ? "true" : undefined
                      }
                      onClick={() => onSeekStep(entry.stepIndex)}
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "42px 86px 52px 46px 46px 86px minmax(120px, 1fr)",
                        gap: "0.4rem",
                        textAlign: "left",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      <span style={{ color: "var(--text-secondary)" }}>
                        #{entry.stepIndex + 1}
                      </span>
                      <span>{entry.phase.replaceAll("_", " ")}</span>
                      <span>{entry.cycle}</span>
                      <span>{entry.source}</span>
                      <span>{entry.destination}</span>
                      <span>{entry.operation}</span>
                      <span>{entry.explanation}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : state?.arrayReversalState &&
            state.arrayReversalState.history.length > 0 ? (
              <div
                className="rabit-history-viewport"
                role="list"
                style={{ overflowX: "auto" }}
              >
                <div style={{ minWidth: "560px", display: "grid", gap: "0.25rem" }}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "42px 92px 46px 46px 52px 72px 86px minmax(120px, 1fr)",
                      gap: "0.4rem",
                      padding: "0.25rem 0.45rem",
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      color: "var(--text-secondary)",
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    <span>Step</span>
                    <span>Phase</span>
                    <span>L</span>
                    <span>R</span>
                    <span>Temp</span>
                    <span>Range</span>
                    <span>Op</span>
                    <span>Explanation</span>
                  </div>
                  {state.arrayReversalState.history.map((entry, idx) => (
                    <button
                      key={`${entry.stepIndex}-${entry.operation}-${idx}`}
                      type="button"
                      className="rabit-history-row"
                      data-current={
                        entry.stepIndex === currentStep ? "true" : undefined
                      }
                      onClick={() => onSeekStep(entry.stepIndex)}
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "42px 92px 46px 46px 52px 72px 86px minmax(120px, 1fr)",
                        gap: "0.4rem",
                        textAlign: "left",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      <span style={{ color: "var(--text-secondary)" }}>
                        #{entry.stepIndex + 1}
                      </span>
                      <span>{entry.phase.replaceAll("_", " ")}</span>
                      <span>{entry.leftPointer}</span>
                      <span>{entry.rightPointer}</span>
                      <span>{entry.tempValue}</span>
                      <span>{entry.activeRange}</span>
                      <span>{entry.operation}</span>
                      <span>{entry.explanation}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : state?.arrayDeletionState &&
            state.arrayDeletionState.history.length > 0 ? (
              <div
                className="rabit-history-viewport"
                role="list"
                style={{ overflowX: "auto" }}
              >
                <div style={{ minWidth: "540px", display: "grid", gap: "0.25rem" }}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "42px 92px 58px 58px 58px 82px minmax(120px, 1fr)",
                      gap: "0.4rem",
                      padding: "0.25rem 0.45rem",
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      color: "var(--text-secondary)",
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    <span>Step</span>
                    <span>Phase</span>
                    <span>Read</span>
                    <span>Write</span>
                    <span>Value</span>
                    <span>Op</span>
                    <span>Explanation</span>
                  </div>
                  {state.arrayDeletionState.history.map((entry) => (
                    <button
                      key={`${entry.stepIndex}-${entry.operation}-${entry.writeIndex}`}
                      type="button"
                      className="rabit-history-row"
                      data-current={
                        entry.stepIndex === currentStep ? "true" : undefined
                      }
                      onClick={() => onSeekStep(entry.stepIndex)}
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "42px 92px 58px 58px 58px 82px minmax(120px, 1fr)",
                        gap: "0.4rem",
                        textAlign: "left",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      <span style={{ color: "var(--text-secondary)" }}>
                        #{entry.stepIndex + 1}
                      </span>
                      <span>{entry.phase.replaceAll("_", " ")}</span>
                      <span>{entry.readIndex}</span>
                      <span>{entry.writeIndex}</span>
                      <span>{entry.value}</span>
                      <span>{entry.operation}</span>
                      <span>{entry.explanation}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : state?.arrayInsertionState &&
            state.arrayInsertionState.history.length > 0 ? (
              <div
                className="rabit-history-viewport"
                role="list"
                style={{ overflowX: "auto" }}
              >
                <div style={{ minWidth: "520px", display: "grid", gap: "0.25rem" }}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "42px 92px 58px 64px 54px 76px minmax(120px, 1fr)",
                      gap: "0.4rem",
                      padding: "0.25rem 0.45rem",
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      color: "var(--text-secondary)",
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    <span>Step</span>
                    <span>Phase</span>
                    <span>Source</span>
                    <span>Dest</span>
                    <span>Value</span>
                    <span>Op</span>
                    <span>Explanation</span>
                  </div>
                  {state.arrayInsertionState.history.map((entry) => (
                    <button
                      key={`${entry.stepIndex}-${entry.operation}-${entry.destination}`}
                      type="button"
                      className="rabit-history-row"
                      data-current={
                        entry.stepIndex === currentStep ? "true" : undefined
                      }
                      onClick={() => onSeekStep(entry.stepIndex)}
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "42px 92px 58px 64px 54px 76px minmax(120px, 1fr)",
                        gap: "0.4rem",
                        textAlign: "left",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      <span style={{ color: "var(--text-secondary)" }}>
                        #{entry.stepIndex + 1}
                      </span>
                      <span>{entry.phase.replaceAll("_", " ")}</span>
                      <span>{entry.source}</span>
                      <span>{entry.destination}</span>
                      <span>{entry.value}</span>
                      <span>{entry.operation}</span>
                      <span>{entry.explanation}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : state?.arrayTraversalState &&
            state.arrayTraversalState.history.length > 0 ? (
              <div
                className="rabit-history-viewport"
                role="list"
                style={{ overflowX: "auto" }}
              >
                <div style={{ minWidth: "430px", display: "grid", gap: "0.25rem" }}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "42px 44px 48px 72px 104px minmax(120px, 1fr)",
                      gap: "0.4rem",
                      padding: "0.25rem 0.45rem",
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      color: "var(--text-secondary)",
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    <span>Step</span>
                    <span>Index</span>
                    <span>Value</span>
                    <span>Op</span>
                    <span>Accumulator</span>
                    <span>Explanation</span>
                  </div>
                  {state.arrayTraversalState.history.map((entry) => (
                    <button
                      key={`${entry.stepIndex}-${entry.index ?? "end"}`}
                      type="button"
                      className="rabit-history-row"
                      data-current={
                        entry.stepIndex === currentStep ? "true" : undefined
                      }
                      onClick={() => onSeekStep(entry.stepIndex)}
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "42px 44px 48px 72px 104px minmax(120px, 1fr)",
                        gap: "0.4rem",
                        textAlign: "left",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      <span style={{ color: "var(--text-secondary)" }}>
                        #{entry.stepIndex + 1}
                      </span>
                      <span>
                        {entry.index !== null ? `[${entry.index}]` : "—"}
                      </span>
                      <span>{entry.value !== null ? entry.value : "—"}</span>
                      <span>{entry.operation}</span>
                      <span>{entry.accumulatorSummary}</span>
                      <span>{entry.explanation}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : state?.linkedListState &&
              state.linkedListState.history.length > 0 ? (
              <div
                className="rabit-history-viewport"
                role="list"
                style={{ overflowX: "auto" }}
              >
                <div style={{ minWidth: "460px", display: "grid", gap: "0.25rem" }}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "42px 48px 46px 78px 110px minmax(120px, 1fr)",
                      gap: "0.4rem",
                      padding: "0.25rem 0.45rem",
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      color: "var(--text-secondary)",
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    <span>Step</span>
                    <span>Node</span>
                    <span>Val</span>
                    <span>Ref</span>
                    <span>Accumulator</span>
                    <span>Explanation</span>
                  </div>
                  {state.linkedListState.history.map((entry) => (
                    <button
                      key={`${entry.stepIndex}-${entry.nodeId ?? "term"}`}
                      type="button"
                      className="rabit-history-row"
                      data-current={
                        entry.stepIndex === currentStep ? "true" : undefined
                      }
                      onClick={() => onSeekStep(entry.stepIndex)}
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "42px 48px 46px 78px 110px minmax(120px, 1fr)",
                        gap: "0.4rem",
                        textAlign: "left",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      <span style={{ color: "var(--text-secondary)" }}>
                        #{entry.stepIndex + 1}
                      </span>
                      <span>{entry.nodeId ?? "null"}</span>
                      <span>{entry.value !== null ? entry.value : "—"}</span>
                      <span>
                        {entry.referenceField
                          ? `${entry.referenceField}→${entry.nextTargetId ?? "null"}`
                          : "—"}
                      </span>
                      <span>{entry.accumulatorSummary}</span>
                      <span>{entry.explanation}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : totalEvents === 0 ? (
              <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                Generate a trace to inspect step history.
              </p>
            ) : (
              <>
                {totalEvents > HISTORY_WINDOW_SIZE && (
                  <p
                    style={{
                      margin: "0 0 0.45rem",
                      fontSize: "0.75rem",
                      color: "var(--text-secondary)",
                    }}
                  >
                    Showing windowed steps {windowStart + 1}–
                    {Math.min(totalEvents, windowStart + HISTORY_WINDOW_SIZE)} of{" "}
                    {totalEvents.toLocaleString()}.
                  </p>
                )}
                <div className="rabit-history-viewport" role="list">
                  {visibleEvents.map((evt) => (
                    <button
                      key={evt.id}
                      type="button"
                      className="rabit-history-row"
                      data-current={evt.stepIndex === currentStep ? "true" : undefined}
                      onClick={() => onSeekStep(evt.stepIndex)}
                    >
                      <span
                        style={{
                          fontVariantNumeric: "tabular-nums",
                          minWidth: "46px",
                          color: "var(--text-secondary)",
                        }}
                      >
                        #{evt.stepIndex + 1}
                      </span>
                      <span style={{ flex: 1 }}>{evt.explanation.summary}</span>
                      <span
                        style={{
                          fontSize: "0.7rem",
                          color: "var(--text-secondary)",
                          fontFamily: "var(--studio-font-code, monospace)",
                        }}
                      >
                        {evt.type}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </TabsContent>

          {(capabilities.supportsCallStack ||
            capabilities.supportsMemoryInspection) && (
            <TabsContent value="runtime" style={{ paddingTop: "0.75rem" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {capabilities.supportsCallStack && (
                  <div>
                    <span className="rabit-algo-kicker">Call stack</span>
                    {callStack.length === 0 ? (
                      <p style={{ margin: "0.25rem 0 0", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                        Stack empty.
                      </p>
                    ) : (
                      <div className="rabit-var-grid" style={{ marginTop: "0.35rem" }}>
                        {callStack.map((frame) => (
                          <div key={frame.frameId} className="rabit-var-chip">
                            <strong>
                              {frame.functionName}() · depth {frame.depth}
                            </strong>
                            <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                              {JSON.stringify(frame.args)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {capabilities.supportsMemoryInspection && (
                  <div>
                    <span className="rabit-algo-kicker">
                      Conceptual auxiliary storage
                    </span>
                    {state?.linkedListState ? (
                      <div className="rabit-var-grid" style={{ marginTop: "0.35rem" }}>
                        <div className="rabit-var-chip">
                          <strong>
                            {state.linkedListState.algorithmKind === "traversal"
                              ? "Traversal workspace"
                              : state.linkedListState.algorithmKind === "find-middle-node" ||
                                  state.linkedListState.algorithmKind === "cycle-detection"
                                ? "Pointer-analysis workspace"
                                : state.linkedListState.algorithmKind === "cycle-removal"
                                  ? "Cycle-repair workspace"
                                  : state.linkedListState.algorithmKind === "merge-sorted-linked-lists"
                                    ? "Multi-list stable merge workspace"
                                    : state.linkedListState.algorithmKind === "remove-nth-node-from-end"
                                      ? "Fixed-gap Nth-from-end workspace"
                                      : state.linkedListState.algorithmKind === "intersection-of-linked-lists"
                                        ? "Read-only Y-intersection identity workspace"
                                        : "Linked list mutation workspace"}
                          </strong>
                          <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                            {state.linkedListState.operation === "recursive-singly" ||
                            state.linkedListState.operation === "recursive"
                              ? `Θ(n) call-stack frames (depth ${state.metrics.maxRecursionDepth}) · ${state.metrics.nodeAllocations} alloc(s)`
                              : state.metrics.maxSetSize > 0
                                ? `Θ(m) visited NodeId set (${state.metrics.maxSetSize} entries) · ${state.metrics.identityComparisons} identity cmp(s)`
                                : state.metrics.maxVisitedMapSize > 0
                                  ? `Θ(n) visited NodeId map (${state.metrics.maxVisitedMapSize} entries) · ${state.metrics.nextReferenceReads} link reads`
                                  : `Θ(1) pointer workspace · ${state.metrics.nodeAllocations} alloc(s) · ${state.metrics.nodeReleases} release(s)`}
                          </span>
                        </div>
                        <div className="rabit-var-chip">
                          <strong>Illustrative node storage</strong>
                          <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                            {state.linkedListState.memoryModel.formula}
                          </span>
                        </div>
                      </div>
                    ) : memoryBlocks.length === 0 ? (
                      <p style={{ margin: "0.25rem 0 0", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                        No active logical allocations.
                      </p>
                    ) : (
                      <div className="rabit-var-grid" style={{ marginTop: "0.35rem" }}>
                        {memoryBlocks.map((block) => (
                          <div key={block.blockId} className="rabit-var-chip">
                            <strong>{block.label}</strong>
                            <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                              {block.units} unit(s) · {block.category}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </TabsContent>
          )}

          <TabsContent value="complexity" style={{ paddingTop: "0.75rem" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem", fontSize: "0.82rem" }}>
              <div className="rabit-algo-row">
                {complexity.bestTime && (
                  <span>Best: <strong>{complexity.bestTime}</strong></span>
                )}
                {complexity.averageTime && (
                  <span>Avg: <strong>{complexity.averageTime}</strong></span>
                )}
                {complexity.worstTime && (
                  <span>Worst: <strong>{complexity.worstTime}</strong></span>
                )}
                {complexity.auxiliarySpace && (
                  <span>Space: <strong>{complexity.auxiliarySpace}</strong></span>
                )}
              </div>
              <div className="rabit-algo-row" style={{ color: "var(--text-secondary)" }}>
                <span>Stable: {complexity.stable ? "Yes" : "No"}</span>
                <span>In-place: {complexity.inPlace ? "Yes" : "No"}</span>
                <span>Adaptive: {complexity.adaptive ? "Yes" : "No"}</span>
                <span>Recursive: {complexity.recursive ? "Yes" : "No"}</span>
              </div>
              {complexity.explanation && (
                <p style={{ margin: 0, color: "var(--text-secondary)" }}>
                  {complexity.explanation}
                </p>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
