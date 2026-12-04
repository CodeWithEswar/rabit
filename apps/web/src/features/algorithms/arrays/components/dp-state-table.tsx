"use client"

import { Badge, Card } from "@rabit/ui"

export interface DPStateTableProps {
  title?: string
  values: readonly number[]
  dpTable: readonly (number | null)[]
  startsTable?: readonly (number | null)[]
  activeIndex: number | null
  dependencyIndex?: number | null
  bestRange?: { start: number; endExclusive: number } | null
  showStartRow?: boolean
}

/**
 * Reusable DP transition state table for Kadane's Algorithm and future Dynamic Programming modules.
 * Uncomputed cells stay explicitly masked as "—" until their step event executes.
 */
export function DPStateTable({
  title = "Dynamic Programming State Table",
  values,
  dpTable,
  startsTable = [],
  activeIndex,
  dependencyIndex = null,
  bestRange = null,
  showStartRow = true,
}: DPStateTableProps) {
  if (values.length === 0) return null

  return (
    <Card>
      <div style={{ padding: "0.85rem", display: "grid", gap: "0.5rem" }}>
        <div
          className="rabit-algo-row"
          style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "0.4rem" }}
        >
          <span className="rabit-algo-kicker">{title}</span>
          <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
            {dependencyIndex !== null && dependencyIndex >= 0 && (
              <Badge tone="warning">dep: dp[{dependencyIndex}]</Badge>
            )}
            {activeIndex !== null && (
              <Badge tone="information">active: i = {activeIndex}</Badge>
            )}
          </div>
        </div>

        <div className="rabit-prefix-cells-scroll">
          <table className="rabit-dp-table" aria-label={title}>
            <thead>
              <tr>
                <th>Index</th>
                {values.map((_, idx) => (
                  <th key={idx}>{idx}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>Input A[i]</th>
                {values.map((v, idx) => (
                  <td
                    key={idx}
                    className={idx === activeIndex ? "is-dp-active" : undefined}
                  >
                    {v}
                  </td>
                ))}
              </tr>
              <tr>
                <th>dp[i]</th>
                {values.map((_, idx) => {
                  const val = dpTable[idx] ?? null
                  const isActive = idx === activeIndex
                  const isDep = idx === dependencyIndex
                  const isBest =
                    bestRange !== null &&
                    idx >= bestRange.start &&
                    idx < bestRange.endExclusive
                  return (
                    <td
                      key={idx}
                      data-dp-state={
                        val === null
                          ? "uncomputed"
                          : isActive
                            ? "active"
                            : isDep
                              ? "dependency"
                              : isBest
                                ? "best"
                                : "computed"
                      }
                      className={[
                        val === null ? "is-dp-uncomputed" : "is-dp-computed",
                        isActive ? "is-dp-active" : "",
                        isDep ? "is-dp-dep" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      {val === null ? "—" : val}
                    </td>
                  )
                })}
              </tr>
              {showStartRow && startsTable.length === values.length && (
                <tr>
                  <th>start[i]</th>
                  {values.map((_, idx) => {
                    const startIdx = startsTable[idx] ?? null
                    return (
                      <td
                        key={idx}
                        className={
                          startIdx === null
                            ? "is-dp-uncomputed"
                            : idx === activeIndex
                              ? "is-dp-active"
                              : "is-dp-computed"
                        }
                      >
                        {startIdx === null ? "—" : startIdx}
                      </td>
                    )
                  })}
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  )
}
