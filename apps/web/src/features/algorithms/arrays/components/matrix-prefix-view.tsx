"use client"

import type {
  CompletedRectangleResult,
  RectangleQuerySpec,
} from "@rabit/algorithm-engine"
import { Badge, InsetPanel, Stack, Text } from "@rabit/ui"

export interface MatrixPrefixViewProps {
  matrixInput: readonly (readonly number[])[]
  matrixPrefix: readonly (readonly (number | null)[])[]
  activeCell?: readonly [number, number] | null
  activeRectangle?: RectangleQuerySpec | null
  operandCells?: readonly {
    row: number
    col: number
    role: "above" | "left" | "overlap" | "full"
    sign: "+" | "-"
    value: number
  }[]
  rectangleResult?: CompletedRectangleResult | null
  showCoordinates?: boolean
  showSentinels?: boolean
  showOverlapRegions?: boolean
}

export function MatrixPrefixView({
  matrixInput,
  matrixPrefix,
  activeCell = null,
  activeRectangle = null,
  operandCells = [],
  rectangleResult = null,
  showCoordinates = true,
  showSentinels = true,
  showOverlapRegions = true,
}: MatrixPrefixViewProps) {
  const rows = matrixInput.length
  const cols = rows === 0 ? 0 : (matrixInput[0]?.length ?? 0)

  if (rows === 0 || cols === 0) {
    return (
      <InsetPanel data-testid="matrix-prefix-view">
        <Text variant="small" style={{ color: "var(--text-secondary)", margin: 0 }}>
          Empty matrix (0 × 0). Padded prefix matrix has only the zero sentinel row/column.
        </Text>
      </InsetPanel>
    )
  }

  const operandByCoord = new Map<
    string,
    { role: "above" | "left" | "overlap" | "full"; sign: "+" | "-" }
  >()
  for (const op of operandCells) {
    operandByCoord.set(`${op.row},${op.col}`, { role: op.role, sign: op.sign })
  }

  const isSelectedInput = (r: number, c: number) =>
    Boolean(
      activeRectangle &&
        r >= activeRectangle.top &&
        r <= activeRectangle.bottom &&
        c >= activeRectangle.left &&
        c <= activeRectangle.right,
    )

  const isOverlapInput = (r: number, c: number) =>
    Boolean(
      showOverlapRegions &&
        activeRectangle &&
        r < activeRectangle.top &&
        c < activeRectangle.left,
    )

  return (
    <div className="rabit-matrix-dual" data-testid="matrix-prefix-view">
      <div className="rabit-matrix-panel">
        <div className="rabit-matrix-panel-head">
          <span className="rabit-algo-kicker">
            Original matrix A ({rows} × {cols})
          </span>
          {activeRectangle && (
            <Badge tone="information">
              Rect ({activeRectangle.top},{activeRectangle.left})..({activeRectangle.bottom},
              {activeRectangle.right})
            </Badge>
          )}
        </div>
        <div className="rabit-matrix-scroll">
          <div
            role="grid"
            aria-label="Original input matrix"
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
                  <div key={`in-col-${c}`} className="rabit-matrix-coord">
                    [{c}]
                  </div>
                ))}
              </>
            )}
            {matrixInput.map((rowVals, r) => (
              <div key={`in-row-wrap-${r}`} style={{ display: "contents" }}>
                {showCoordinates && (
                  <div className="rabit-matrix-coord">[{r}]</div>
                )}
                {rowVals.map((val, c) => {
                  const selected = isSelectedInput(r, c)
                  const overlap = isOverlapInput(r, c)
                  const isActiveSource =
                    activeCell !== null &&
                    activeCell[0] === r + 1 &&
                    activeCell[1] === c + 1 &&
                    !activeRectangle
                  return (
                    <div
                      key={`in-cell-${r}-${c}`}
                      role="gridcell"
                      aria-label={`A[${r}][${c}] = ${val}${selected ? " selected rectangle" : overlap ? " restored overlap region" : ""}`}
                      className="rabit-matrix-cell"
                      data-selected={selected ? "true" : undefined}
                      data-overlap={overlap ? "true" : undefined}
                      data-active={isActiveSource ? "true" : undefined}
                    >
                      <span className="rabit-matrix-cell-val">{val}</span>
                      {showCoordinates && (
                        <span className="rabit-matrix-cell-sub">
                          {r},{c}
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rabit-matrix-panel">
        <div className="rabit-matrix-panel-head">
          <span className="rabit-algo-kicker">
            Padded prefix P ({rows + 1} × {cols + 1})
          </span>
          {rectangleResult ? (
            <Badge tone="success">Sum = {rectangleResult.sum}</Badge>
          ) : (
            <Badge tone="note">0-padded border</Badge>
          )}
        </div>
        <div className="rabit-matrix-scroll">
          <div
            role="grid"
            aria-label="Padded prefix matrix"
            className="rabit-matrix-grid"
            style={{
              gridTemplateColumns: `${showCoordinates ? "2rem " : ""}repeat(${cols + 1}, minmax(48px, 1fr))`,
            }}
          >
            {showCoordinates && (
              <>
                <div className="rabit-matrix-coord" aria-hidden="true">
                  r\c
                </div>
                {Array.from({ length: cols + 1 }, (_, c) => (
                  <div key={`p-col-${c}`} className="rabit-matrix-coord">
                    [{c}]
                  </div>
                ))}
              </>
            )}
            {matrixPrefix.map((rowVals, r) => (
              <div key={`p-row-wrap-${r}`} style={{ display: "contents" }}>
                {showCoordinates && (
                  <div className="rabit-matrix-coord">[{r}]</div>
                )}
                {rowVals.map((val, c) => {
                  const isSentinel = r === 0 || c === 0
                  const op = operandByCoord.get(`${r},${c}`)
                  const isActiveTarget =
                    activeCell !== null && activeCell[0] === r && activeCell[1] === c
                  const uncomputed = val === null
                  if (isSentinel && !showSentinels) {
                    return (
                      <div
                        key={`p-cell-${r}-${c}`}
                        role="gridcell"
                        className="rabit-matrix-cell"
                        data-sentinel="true"
                      >
                        <span className="rabit-matrix-cell-val">0</span>
                      </div>
                    )
                  }
                  return (
                    <div
                      key={`p-cell-${r}-${c}`}
                      role="gridcell"
                      aria-label={`P[${r}][${c}] = ${uncomputed ? "uncomputed" : val}${op ? ` operand ${op.sign} ${op.role}` : ""}`}
                      className="rabit-matrix-cell"
                      data-sentinel={isSentinel ? "true" : undefined}
                      data-active={isActiveTarget ? "true" : undefined}
                      data-operand={op?.role}
                      data-uncomputed={uncomputed ? "true" : undefined}
                    >
                      <span className="rabit-matrix-cell-val">
                        {uncomputed ? "—" : val}
                      </span>
                      {(op || showCoordinates) && (
                        <span className="rabit-matrix-cell-sub">
                          {op ? `${op.sign} ${op.role}` : `${r},${c}`}
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {rectangleResult && (
        <InsetPanel data-testid="matrix-inclusion-exclusion-card">
          <Stack gap={8}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.45rem",
              }}
            >
              <span className="rabit-algo-kicker">
                Inclusion-Exclusion Calculation
              </span>
              <Badge tone="success">
                Direct check: {rectangleResult.directVerification} ({rectangleResult.cells} cells)
              </Badge>
            </div>
            <code
              style={{
                padding: "0.35rem 0.55rem",
                borderRadius: "6px",
                background: "var(--surface)",
                border: "1px solid var(--border-inner)",
                fontSize: "0.84rem",
                overflowX: "auto",
              }}
            >
              {rectangleResult.formulaText} = {rectangleResult.sum}
            </code>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
              {rectangleResult.operands.map((op) => (
                <Badge
                  key={op.label}
                  tone={op.sign === "+" ? "information" : "warning"}
                >
                  {op.sign} {op.label}: {op.value}
                </Badge>
              ))}
            </div>
          </Stack>
        </InsetPanel>
      )}
    </div>
  )
}
