"use client"

import type { UniversalVisualizationState } from "@rabit/algorithm-engine"
import { resolveUniqueItemKeys } from "../../components/renderers/render-keys"

/**
 * Groups completed recursive merges by recursion depth for an educational
 * bottom-up level overview without misrepresenting DFS chronological order.
 */
export function LevelOverviewRenderer({
  state,
  onSeekStep,
}: {
  state: UniversalVisualizationState
  onSeekStep?: (stepIndex: number) => void
}) {
  const levelsMap = new Map<number, typeof state.completedMergeLevels>()
  for (const entry of state.completedMergeLevels) {
    const existing = levelsMap.get(entry.depth) ?? []
    existing.push(entry)
    levelsMap.set(entry.depth, existing)
  }

  // Deepest merges (smallest subranges) upward to root merge (depth 0)
  const depths = Array.from(levelsMap.keys()).sort((a, b) => b - a)
  const itemKeys = resolveUniqueItemKeys(state.items)

  return (
    <div
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        gap: "0.7rem",
      }}
      role="region"
      aria-label="Merge Sort level-by-level overview"
    >
      <p
        style={{
          margin: 0,
          fontSize: "0.78rem",
          color: "var(--text-secondary)",
        }}
      >
        Structural grouping of completed merge subranges by depth. Note:
        top-down Merge Sort executes depth-first; select any merged run to seek
        to its completion checkpoint.
      </p>

      <div
        style={{
          padding: "0.55rem 0.75rem",
          borderRadius: "8px",
          border: "1px solid var(--border)",
          background: "var(--surface)",
          display: "flex",
          flexDirection: "column",
          gap: "0.35rem",
        }}
      >
        <span className="rabit-algo-kicker">Base leaves (length 1)</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
          {state.items.map((item, idx) => (
            <span
              key={itemKeys[idx] ?? item.id}
              style={{
                padding: "0.2rem 0.45rem",
                borderRadius: "6px",
                border: "1px solid var(--border)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.76rem",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              [{idx}]: {item.value}
            </span>
          ))}
        </div>
      </div>

      {depths.length === 0 ? (
        <p
          style={{
            margin: 0,
            fontSize: "0.8rem",
            color: "var(--text-secondary)",
          }}
        >
          Advance playback past the first merge completion to populate recursion
          levels.
        </p>
      ) : (
        depths.map((depth) => {
          const runs = (levelsMap.get(depth) ?? []).sort((a, b) => a.lo - b.lo)
          return (
            <div
              key={depth}
              style={{
                padding: "0.55rem 0.75rem",
                borderRadius: "8px",
                border: "1px solid var(--border)",
                background: "var(--surface)",
                display: "flex",
                flexDirection: "column",
                gap: "0.4rem",
              }}
            >
              <span className="rabit-algo-kicker">
                Depth {depth} completed merges ({runs.length})
              </span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                {runs.map((run) => (
                  <button
                    key={`${run.depth}:${run.lo}:${run.hi}:${run.stepIndex}`}
                    type="button"
                    disabled={!onSeekStep}
                    onClick={() => onSeekStep?.(run.stepIndex)}
                    style={{
                      padding: "0.28rem 0.55rem",
                      borderRadius: "7px",
                      border: "1px solid var(--viz-state-done)",
                      background:
                        "color-mix(in srgb, var(--viz-state-done) 10%, var(--surface-elevated))",
                      fontSize: "0.76rem",
                      fontFamily: "var(--font-mono)",
                      cursor: onSeekStep ? "pointer" : "default",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    [{run.lo}, {run.hi}) → [{run.values.join(", ")}]
                  </button>
                ))}
              </div>
            </div>
          )
        })
      )}
    </div>
  )
}
