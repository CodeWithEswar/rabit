"use client"

import {
  BINARY_SEARCH_DUPLICATE_TARGET,
  BINARY_SEARCH_DUPLICATE_VALUES,
  binarySearchFirstRef,
  binarySearchLastRef,
  binarySearchLowerBoundRef,
  binarySearchUpperBoundRef,
  type BinarySearchMode,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  Input,
  InsetPanel,
  Stack,
  Text,
} from "@rabit/ui"
import { useState } from "react"

export function LowerUpperBoundExplorer({
  onLoadScenario,
}: {
  onLoadScenario?: (
    values: number[],
    target: number,
    mode: BinarySearchMode,
  ) => void
}) {
  const [target, setTarget] = useState<number>(BINARY_SEARCH_DUPLICATE_TARGET)
  const values = BINARY_SEARCH_DUPLICATE_VALUES

  const lower = binarySearchLowerBoundRef(values, target)
  const upper = binarySearchUpperBoundRef(values, target)
  const first = binarySearchFirstRef(values, target)
  const last = binarySearchLastRef(values, target)
  const count = Math.max(0, upper - lower)

  return (
    <Card variant="framed" data-testid="lower-upper-bound-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.6rem",
            width: "100%",
          }}
        >
          <Badge tone="information">
            Lower &amp; Upper Bound · Half-Open Insertion Explorer
          </Badge>
          <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
            <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
              Target:
            </span>
            <Input
              type="number"
              aria-label="Bounds explorer target value"
              value={String(target)}
              onChange={(e) => {
                const n = Number(e.target.value)
                if (Number.isInteger(n)) setTarget(n)
              }}
              style={{ width: "80px" }}
            />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
            {[1, 2, 4, 5, 9, 20].map((presetVal) => (
              <Button
                key={`preset-${presetVal}`}
                size="sm"
                variant={target === presetVal ? "primary" : "outline"}
                onClick={() => setTarget(presetVal)}
              >
                Target {presetVal}
              </Button>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "0.45rem",
              overflowX: "auto",
              paddingBlock: "0.25rem",
            }}
          >
            {values.map((val, idx) => {
              const inMatchedWindow = idx >= lower && idx < upper
              const isLowerSlot = lower === idx
              const isUpperSlot = upper === idx
              return (
                <div
                  key={`bound-slot-${idx}`}
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}
                >
                  {(isLowerSlot || isUpperSlot) && (
                    <span
                      style={{
                        fontSize: "0.68rem",
                        fontWeight: 700,
                        padding: "0.15rem 0.35rem",
                        borderRadius: "5px",
                        border: "1px solid var(--viz-state-active)",
                        background:
                          "color-mix(in srgb, var(--viz-state-active) 16%, var(--surface))",
                      }}
                    >
                      {isLowerSlot && isUpperSlot
                        ? `LB=UB=${idx}`
                        : isLowerSlot
                          ? `LB=${idx}`
                          : `UB=${idx}`}
                    </span>
                  )}
                  <div
                    style={{
                      minWidth: "46px",
                      padding: "0.35rem 0.45rem",
                      borderRadius: "8px",
                      border: inMatchedWindow
                        ? "1.5px solid var(--viz-state-done)"
                        : "1px solid var(--border-strong)",
                      background: inMatchedWindow
                        ? "color-mix(in srgb, var(--viz-state-done) 16%, var(--surface))"
                        : "var(--surface)",
                      textAlign: "center",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    <div style={{ fontSize: "0.64rem", color: "var(--text-secondary)" }}>
                      [{idx}]
                    </div>
                    <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{val}</div>
                  </div>
                </div>
              )
            })}
            {(lower === values.length || upper === values.length) && (
              <span
                style={{
                  fontSize: "0.68rem",
                  fontWeight: 700,
                  padding: "0.18rem 0.45rem",
                  borderRadius: "5px",
                  border: "1px dashed var(--viz-state-active)",
                  background:
                    "color-mix(in srgb, var(--viz-state-active) 14%, var(--surface))",
                }}
              >
                {lower === values.length && upper === values.length
                  ? `LB=UB=${values.length} (after end)`
                  : `UB=${values.length} (after end)`}
              </span>
            )}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: "0.6rem",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <InsetPanel>
              <span className="rabit-algo-kicker">Lower bound (&ge; {target})</span>
              <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>index {lower}</div>
            </InsetPanel>
            <InsetPanel>
              <span className="rabit-algo-kicker">Upper bound (&gt; {target})</span>
              <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>index {upper}</div>
            </InsetPanel>
            <InsetPanel>
              <span className="rabit-algo-kicker">Occurrence count</span>
              <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                {upper} − {lower} = {count}
              </div>
            </InsetPanel>
            <InsetPanel>
              <span className="rabit-algo-kicker">First / Last index</span>
              <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                {first} / {last}
              </div>
            </InsetPanel>
          </div>

          {onLoadScenario && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onLoadScenario([...values], target, "lower-bound")}
              >
                Trace lower bound in Lab
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onLoadScenario([...values], target, "upper-bound")}
              >
                Trace upper bound in Lab
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onLoadScenario([...values], target, "all")}
              >
                Trace all occurrences
              </Button>
            </div>
          )}

          <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
            Lower bound locates the first qualifying slot <code>a[i] &gt;= target</code>; upper
            bound locates <code>a[i] &gt; target</code>. Notice <code>count = upper − lower</code>{" "}
            gives exact multiplicity cleanly in <code>O(log n)</code>.
          </Text>
        </Stack>
      </CardContent>
    </Card>
  )
}
