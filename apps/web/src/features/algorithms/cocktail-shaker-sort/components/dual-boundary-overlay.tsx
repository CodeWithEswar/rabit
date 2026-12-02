"use client"

import type { CocktailSortState } from "@rabit/algorithm-engine"

export function DualBoundaryOverlay({
  elementCount,
  cocktailState,
}: {
  elementCount: number
  cocktailState: CocktailSortState
}) {
  if (elementCount === 0) return null

  const { left, right, phase, lastSettledBoundaryIndex } = cocktailState
  const completed = phase === "completed"
  const activeLength = completed ? 0 : Math.max(0, right - left + 1)
  const prefixCount = completed ? elementCount : Math.max(0, left)
  const suffixCount = completed ? 0 : Math.max(0, elementCount - 1 - right)

  const prefixPct = (prefixCount / elementCount) * 100
  const activePct = (activeLength / elementCount) * 100
  const suffixPct = Math.max(0, 100 - prefixPct - activePct)

  return (
    <div
      className="rabit-cocktail-bounds"
      aria-label={`Dual boundaries left equals ${left}, right equals ${right}, active range length ${activeLength}`}
    >
      <div className="rabit-cocktail-bounds-header">
        <div className="rabit-cocktail-bounds-tags">
          <span className="rabit-algo-meta-chip">
            <span>L =</span>
            <strong>{left}</strong>
          </span>
          <span className="rabit-algo-meta-chip">
            <span>R =</span>
            <strong>{right}</strong>
          </span>
          <span className="rabit-algo-meta-chip">
            <span>Active range:</span>
            <strong>
              {completed ? "settled" : `[${left}..${right}] (${activeLength})`}
            </strong>
          </span>
        </div>

        <div className="rabit-cocktail-bounds-tags">
          <span className="rabit-cocktail-legend-item" data-tone="settled">
            Prefix settled: [0..{Math.max(-1, prefixCount - 1)}] ({prefixCount})
          </span>
          <span className="rabit-cocktail-legend-item" data-tone="suffix">
            Suffix settled: ({completed ? elementCount - 1 : right}..{elementCount - 1}] ({suffixCount})
          </span>
        </div>
      </div>

      <div className="rabit-cocktail-range-bar" aria-hidden="true">
        {prefixPct > 0 && (
          <div
            className="rabit-cocktail-range-segment"
            data-segment="settled-prefix"
            style={{ width: `${prefixPct}%` }}
          />
        )}
        {activePct > 0 && (
          <div
            className="rabit-cocktail-range-segment"
            data-segment="active"
            style={{ width: `${activePct}%` }}
          />
        )}
        {suffixPct > 0 && (
          <div
            className="rabit-cocktail-range-segment"
            data-segment="settled-suffix"
            style={{ width: `${suffixPct}%` }}
          />
        )}
      </div>

      {lastSettledBoundaryIndex !== null && (
        <div className="rabit-cocktail-contract-note">
          Boundary contracted: element at index [{lastSettledBoundaryIndex}] settled permanently.
        </div>
      )}
    </div>
  )
}
