"use client"

import type {
  MatrixCornerDetail,
  MatrixDifferenceConstructionOperand,
  MatrixOperandBreakdown,
  RectangleUpdateSpec,
} from "@rabit/algorithm-engine"
import { Badge, InsetPanel, Stack, Text } from "@rabit/ui"
import { useState } from "react"

export interface MatrixMemoryViewProps {
  matrixInput: readonly (readonly number[])[]
  matrixDifference: readonly (readonly (number | null)[])[]
  matrixOutput: readonly (readonly (number | null)[])[]
  matrixOutputIsCurrent: boolean
  activeCoord?: readonly [number, number] | null
  activeRectangle?: RectangleUpdateSpec | null
  cornerMarkers?: readonly MatrixCornerDetail[]
  reconstructOperand?: MatrixOperandBreakdown | null
  constructOperand?: MatrixDifferenceConstructionOperand | null
  rowZeroSumsValid?: boolean | null
  colZeroSumsValid?: boolean | null
  showCoordinates?: boolean
  showSentinels?: boolean
  showCornerMarkers?: boolean
  showSelectedRectangle?: boolean
  showStaleIndicator?: boolean
  onSelectCell?: (row: number, col: number) => void
}

export function MatrixMemoryView({
  matrixInput,
  matrixDifference,
  matrixOutput,
  matrixOutputIsCurrent,
  activeCoord = null,
  activeRectangle = null,
  cornerMarkers = [],
  reconstructOperand = null,
  constructOperand = null,
  rowZeroSumsValid = null,
  colZeroSumsValid = null,
  showCoordinates = true,
  showSentinels = true,
  showCornerMarkers = true,
  showSelectedRectangle = true,
  showStaleIndicator = true,
  onSelectCell,
}: MatrixMemoryViewProps) {
  const [inspectedCoord, setInspectedCoord] = useState<readonly [number, number] | null>(
    null,
  )
  const rows = matrixInput.length
  const cols = rows === 0 ? 0 : (matrixInput[0]?.length ?? 0)

  if (rows === 0 || cols === 0) {
    return (
      <InsetPanel data-testid="matrix-memory-view">
        <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
          Empty matrix (0 × 0). Zero-extended padded difference matrix requires at least 1 × 1 input.
        </Text>
      </InsetPanel>
    )
  }

  const cornerByCoord = new Map<string, MatrixCornerDetail>()
  for (const c of cornerMarkers) {
    cornerByCoord.set(`${c.row},${c.col}`, c)
  }

  const isInsideRect = (r: number, c: number) =>
    Boolean(
      showSelectedRectangle &&
        activeRectangle &&
        r >= activeRectangle.r1 &&
        r <= activeRectangle.r2 &&
        c >= activeRectangle.c1 &&
        c <= activeRectangle.c2,
    )

  const getReconOperandRole = (r: number, c: number) => {
    if (!reconstructOperand) return null
    if (reconstructOperand.row - 1 === r && reconstructOperand.col === c) {
      return { role: "above" as const, sign: "+" as const, label: "top" }
    }
    if (reconstructOperand.row === r && reconstructOperand.col - 1 === c) {
      return { role: "left" as const, sign: "+" as const, label: "left" }
    }
    if (reconstructOperand.row - 1 === r && reconstructOperand.col - 1 === c) {
      return { role: "overlap" as const, sign: "-" as const, label: "diag" }
    }
    return null
  }

  const inspectedR = inspectedCoord?.[0] ?? activeCoord?.[0] ?? null
  const inspectedC = inspectedCoord?.[1] ?? activeCoord?.[1] ?? null

  return (
    <div className="rabit-matrix-dual" data-testid="matrix-memory-view">
      {/* Original input matrix A */}
      <div className="rabit-matrix-panel">
        <div className="rabit-matrix-panel-head">
          <span className="rabit-algo-kicker">
            Original matrix A ({rows} × {cols})
          </span>
          {activeRectangle && (
            <Badge tone="information">
              Rect ({activeRectangle.r1},{activeRectangle.c1})..({activeRectangle.r2},
              {activeRectangle.c2}) ·{" "}
              {activeRectangle.delta >= 0
                ? `+${activeRectangle.delta}`
                : activeRectangle.delta}
            </Badge>
          )}
        </div>
        <div className="rabit-matrix-scroll">
          <div
            role="grid"
            aria-label="Original input matrix A"
            className="rabit-matrix-grid"
            style={{
              gridTemplateColumns: `${showCoordinates ? "2rem " : ""}repeat(${cols}, minmax(46px, 1fr))`,
            }}
          >
            {showCoordinates && (
              <>
                <div className="rabit-matrix-coord" aria-hidden="true">
                  r\c
                </div>
                {Array.from({ length: cols }, (_, c) => (
                  <div key={`m-in-col-${c}`} className="rabit-matrix-coord">
                    [{c}]
                  </div>
                ))}
              </>
            )}
            {matrixInput.map((rowVals, r) => (
              <div key={`m-in-row-${r}`} style={{ display: "contents" }}>
                {showCoordinates && (
                  <div className="rabit-matrix-coord">[{r}]</div>
                )}
                {rowVals.map((val, c) => {
                  const selected = isInsideRect(r, c)
                  const isActiveSrc =
                    constructOperand !== null &&
                    constructOperand.row === r &&
                    constructOperand.col === c
                  return (
                    <button
                      key={`m-in-${r}-${c}`}
                      type="button"
                      role="gridcell"
                      aria-label={`Original A[${r}][${c}] = ${val}${selected ? " inside selected rectangle" : ""}`}
                      className="rabit-matrix-cell"
                      data-selected={selected ? "true" : undefined}
                      data-active={isActiveSrc ? "true" : undefined}
                      onClick={() => {
                        setInspectedCoord([r, c])
                        onSelectCell?.(r, c)
                      }}
                    >
                      <span className="rabit-matrix-cell-val">{val}</span>
                      {showCoordinates && (
                        <span className="rabit-matrix-cell-sub">
                          {r},{c}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Padded Difference Matrix D (m+1) x (n+1) */}
      <div className="rabit-matrix-panel">
        <div className="rabit-matrix-panel-head">
          <span className="rabit-algo-kicker">
            Padded difference D ({rows + 1} × {cols + 1})
          </span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
            <Badge
              tone={
                rowZeroSumsValid && colZeroSumsValid
                  ? "success"
                  : rowZeroSumsValid === false || colZeroSumsValid === false
                    ? "danger"
                    : "note"
              }
            >
              {rowZeroSumsValid && colZeroSumsValid
                ? "Rows & cols sum to 0"
                : rowZeroSumsValid === null
                  ? "Building padded diff"
                  : "Sum check mismatch"}
            </Badge>
          </div>
        </div>
        <div className="rabit-matrix-scroll">
          <div
            role="grid"
            aria-label="Padded difference matrix D"
            className="rabit-matrix-grid"
            style={{
              gridTemplateColumns: `${showCoordinates ? "2rem " : ""}repeat(${cols + (showSentinels ? 1 : 0)}, minmax(52px, 1fr))`,
            }}
          >
            {showCoordinates && (
              <>
                <div className="rabit-matrix-coord" aria-hidden="true">
                  r\c
                </div>
                {Array.from(
                  { length: cols + (showSentinels ? 1 : 0) },
                  (_, c) => (
                    <div key={`m-d-col-${c}`} className="rabit-matrix-coord">
                      [{c}]
                    </div>
                  ),
                )}
              </>
            )}
            {matrixDifference.map((rowVals, r) => {
              const isSentinelRow = r === rows
              if (isSentinelRow && !showSentinels) return null
              return (
                <div key={`m-d-row-${r}`} style={{ display: "contents" }}>
                  {showCoordinates && (
                    <div className="rabit-matrix-coord">
                      [{r}]{isSentinelRow ? "*" : ""}
                    </div>
                  )}
                  {rowVals.map((val, c) => {
                    const isSentinelCol = c === cols
                    if (isSentinelCol && !showSentinels) return null
                    const isSentinel = isSentinelRow || isSentinelCol
                    const corner = showCornerMarkers
                      ? cornerByCoord.get(`${r},${c}`)
                      : undefined
                    const isActive =
                      activeCoord !== null &&
                      activeCoord[0] === r &&
                      activeCoord[1] === c
                    const uncomputed = val === null
                    const boundaryTone = corner
                      ? corner.sign === "+"
                        ? "positive"
                        : "negative"
                      : undefined
                    return (
                      <button
                        key={`m-d-${r}-${c}`}
                        type="button"
                        role="gridcell"
                        aria-label={`Difference D[${r}][${c}] = ${uncomputed ? "uncomputed" : val}${isSentinel ? " sentinel" : ""}${corner ? ` corner ${corner.label} ${corner.sign}` : ""}`}
                        className="rabit-matrix-cell"
                        data-sentinel={isSentinel ? "true" : undefined}
                        data-active={isActive ? "true" : undefined}
                        data-uncomputed={uncomputed ? "true" : undefined}
                        data-boundary-tone={boundaryTone}
                        onClick={() => {
                          setInspectedCoord([r, c])
                          onSelectCell?.(r, c)
                        }}
                      >
                        <span className="rabit-matrix-cell-val">
                          {uncomputed ? "—" : val}
                        </span>
                        <span className="rabit-matrix-cell-sub">
                          {corner
                            ? `${corner.sign}${Math.abs(corner.effectiveDelta)} (${corner.effectiveDelta >= 0 ? "+" : "-"}${Math.abs(corner.effectiveDelta)})`
                            : isSentinel
                              ? `sent ${r},${c}`
                              : showCoordinates
                                ? `${r},${c}`
                                : ""}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Reconstructed Matrix A' */}
      <div className="rabit-matrix-panel">
        <div className="rabit-matrix-panel-head">
          <span className="rabit-algo-kicker">
            Reconstructed matrix A&apos; ({rows} × {cols})
          </span>
          {showStaleIndicator && (
            <Badge tone={matrixOutputIsCurrent ? "success" : "warning"}>
              {matrixOutputIsCurrent
                ? "Output current"
                : "Stale output — reconstruction deferred"}
            </Badge>
          )}
        </div>
        <div className="rabit-matrix-scroll">
          <div
            role="grid"
            aria-label="Reconstructed matrix A prime"
            className="rabit-matrix-grid"
            style={{
              gridTemplateColumns: `${showCoordinates ? "2rem " : ""}repeat(${cols}, minmax(48px, 1fr))`,
            }}
          >
            {showCoordinates && (
              <>
                <div className="rabit-matrix-coord" aria-hidden="true">
                  r\c
                </div>
                {Array.from({ length: cols }, (_, c) => (
                  <div key={`m-out-col-${c}`} className="rabit-matrix-coord">
                    [{c}]
                  </div>
                ))}
              </>
            )}
            {matrixOutput.map((rowVals, r) => (
              <div key={`m-out-row-${r}`} style={{ display: "contents" }}>
                {showCoordinates && (
                  <div className="rabit-matrix-coord">[{r}]</div>
                )}
                {rowVals.map((val, c) => {
                  const selected = isInsideRect(r, c)
                  const opRole = getReconOperandRole(r, c)
                  const isReconTarget =
                    reconstructOperand !== null &&
                    reconstructOperand.row === r &&
                    reconstructOperand.col === c
                  const uncomputed = val === null
                  return (
                    <button
                      key={`m-out-${r}-${c}`}
                      type="button"
                      role="gridcell"
                      aria-label={`Output A'[${r}][${c}] = ${uncomputed ? "uncomputed" : val}${opRole ? ` ${opRole.sign} ${opRole.label}` : ""}`}
                      className="rabit-matrix-cell"
                      data-selected={selected && matrixOutputIsCurrent ? "true" : undefined}
                      data-active={isReconTarget ? "true" : undefined}
                      data-operand={opRole?.role}
                      data-uncomputed={uncomputed ? "true" : undefined}
                      onClick={() => setInspectedCoord([r, c])}
                    >
                      <span className="rabit-matrix-cell-val">
                        {uncomputed ? "—" : val}
                      </span>
                      <span className="rabit-matrix-cell-sub">
                        {opRole
                          ? `${opRole.sign} ${opRole.label}`
                          : showCoordinates
                            ? `${r},${c}`
                            : ""}
                      </span>
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Operand or Corner Inspector */}
      {(cornerMarkers.length > 0 || reconstructOperand || constructOperand || (inspectedR !== null && inspectedC !== null)) && (
        <InsetPanel data-testid="matrix-difference-inspector">
          <Stack gap={8}>
            {cornerMarkers.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                {cornerMarkers.map((corner) => (
                  <Badge
                    key={`${corner.role}-${corner.row}-${corner.col}`}
                    tone={corner.sign === "+" ? "success" : "warning"}
                  >
                    {corner.label}: D[{corner.row}][{corner.col}] {corner.sign}= {Math.abs(corner.effectiveDelta)} ({corner.before} → {corner.after})
                  </Badge>
                ))}
              </div>
            )}
            {reconstructOperand && (
              <div style={{ display: "grid", gap: "0.35rem" }}>
                <span className="rabit-algo-kicker">
                  Cell Reconstruction ({reconstructOperand.row}, {reconstructOperand.col})
                </span>
                <code style={{ fontSize: "0.82rem", overflowX: "auto" }}>
                  {reconstructOperand.formula}
                </code>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                  <Badge tone="note">Diff D: {reconstructOperand.currentDiff}</Badge>
                  <Badge tone="information">
                    Top:{" "}
                    {reconstructOperand.topValue !== null
                      ? reconstructOperand.topValue
                      : "0 (conceptual)"}
                  </Badge>
                  <Badge tone="information">
                    Left:{" "}
                    {reconstructOperand.leftValue !== null
                      ? reconstructOperand.leftValue
                      : "0 (conceptual)"}
                  </Badge>
                  <Badge tone="warning">
                    Diag:{" "}
                    {reconstructOperand.diagonalValue !== null
                      ? reconstructOperand.diagonalValue
                      : "0 (conceptual)"}
                  </Badge>
                </div>
              </div>
            )}
            {constructOperand && !reconstructOperand && cornerMarkers.length === 0 && (
              <div style={{ display: "grid", gap: "0.35rem" }}>
                <span className="rabit-algo-kicker">
                  2D Difference Cell ({constructOperand.row}, {constructOperand.col})
                </span>
                <code style={{ fontSize: "0.82rem", overflowX: "auto" }}>
                  {constructOperand.formula}
                </code>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                  <Badge tone="note">Physical reads: {constructOperand.physicalReadsUsed}</Badge>
                  <Badge tone="note">Conceptual 0s: {constructOperand.conceptualZerosUsed}</Badge>
                </div>
              </div>
            )}
          </Stack>
        </InsetPanel>
      )}
    </div>
  )
}
