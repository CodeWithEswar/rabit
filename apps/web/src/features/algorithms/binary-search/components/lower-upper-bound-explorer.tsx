"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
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
  Button,
  Card,
  CardContent,
  CardHeader,
  FormField,
  InsetPanel,
  NumberInput,
  SelectField,
  Stack,
} from "@rabit/ui"
import { useId, useState } from "react"

const BOUND_PRESETS = [
  { value: "1", label: "1 · Before start [0]" },
  { value: "2", label: "2 · First element [0]" },
  { value: "4", label: "4 · Duplicate run (3×)" },
  { value: "5", label: "5 · Insertion gap [4]" },
  { value: "9", label: "9 · Single element [5]" },
  { value: "20", label: "20 · After end [7]" },
] as const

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
  const [draftTarget, setDraftTarget] = useState(
    String(BINARY_SEARCH_DUPLICATE_TARGET),
  )
  const presetFieldId = useId()
  const targetFieldId = useId()
  const values = BINARY_SEARCH_DUPLICATE_VALUES

  const lower = binarySearchLowerBoundRef(values, target)
  const upper = binarySearchUpperBoundRef(values, target)
  const first = binarySearchFirstRef(values, target)
  const last = binarySearchLastRef(values, target)
  const count = Math.max(0, upper - lower)

  const activePreset = BOUND_PRESETS.find(
    (preset) => Number(preset.value) === target,
  )

  const selectTargetValue = (next: number) => {
    setTarget(next)
    setDraftTarget(String(next))
  }

  return (
    <Card variant="framed" data-testid="lower-upper-bound-explorer">
      <CardHeader>
        <AlgorithmCardHeader
          title="Lower & Upper Bound"
          helpTitle="Half-open [LB, UB) insertion bounds"
          helpDescription="Lower bound (LB) locates the first element ≥ target; upper bound (UB) locates the first element > target."
          helpLabel="Explain lower and upper bounds"
          helpContent={
            <div className="rabit-lub-help-body">
              <span>
                Multiplicity is <code>count = UB − LB</code> in{" "}
                <code>O(log n)</code> time.
              </span>
              <span>
                Click any element tile in the array strip to test its insertion
                window.
              </span>
            </div>
          }
        />
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div className="rabit-dup-controls">
            <FormField id={presetFieldId} label="Target preset">
              {({ id }) => (
                <SelectField
                  id={id}
                  label="Target preset"
                  value={activePreset?.value ?? "custom"}
                  valueLabel={activePreset?.label ?? `Custom (${target})`}
                  onValueChange={(val) => {
                    const parsed = Number(val)
                    if (Number.isInteger(parsed)) selectTargetValue(parsed)
                  }}
                  options={[
                    ...BOUND_PRESETS,
                    ...(!activePreset
                      ? [
                          {
                            value: "custom",
                            label: `Custom (${target})`,
                            disabled: true,
                          },
                        ]
                      : []),
                  ]}
                />
              )}
            </FormField>

            <FormField id={targetFieldId} label="Target value">
              {(fieldProps) => (
                <NumberInput
                  {...fieldProps}
                  aria-label="Bounds explorer target value"
                  value={draftTarget}
                  onChange={(e) => {
                    const raw = e.target.value
                    setDraftTarget(raw)
                    if (raw.trim() === "" || raw.trim() === "-") return
                    const n = Number(raw)
                    if (Number.isInteger(n)) setTarget(n)
                  }}
                  onBlur={() => setDraftTarget(String(target))}
                />
              )}
            </FormField>
          </div>

          <div
            className="rabit-lub-track"
            role="group"
            aria-label="Sorted array and half-open insertion bounds"
          >
            {values.map((val, idx) => {
              const inMatchedWindow = idx >= lower && idx < upper
              const isLowerSlot = lower === idx
              const isUpperSlot = upper === idx
              return (
                <div key={`bound-slot-${idx}`} className="rabit-lub-slot">
                  {(isLowerSlot || isUpperSlot) && (
                    <span className="rabit-lub-marker">
                      {isLowerSlot && isUpperSlot
                        ? `LB=UB=${idx}`
                        : isLowerSlot
                          ? `LB=${idx}`
                          : `UB=${idx}`}
                    </span>
                  )}
                  <button
                    type="button"
                    className="rabit-dup-cell rabit-lub-cell"
                    aria-label={`Select value ${val} at index ${idx}`}
                    data-match={inMatchedWindow || undefined}
                    aria-pressed={val === target}
                    onClick={() => selectTargetValue(val)}
                  >
                    <span className="rabit-dup-cell-index">[{idx}]</span>
                    <strong className="rabit-dup-cell-value">{val}</strong>
                  </button>
                </div>
              )
            })}
            {(lower === values.length || upper === values.length) && (
              <span className="rabit-lub-marker" data-end="true">
                {lower === values.length && upper === values.length
                  ? `LB=UB=${values.length} (end)`
                  : `UB=${values.length} (end)`}
              </span>
            )}
          </div>

          <div className="rabit-lub-metrics">
            <InsetPanel>
              <span className="rabit-algo-kicker">
                Lower bound (&ge; {target})
              </span>
              <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                index {lower}
              </div>
            </InsetPanel>
            <InsetPanel>
              <span className="rabit-algo-kicker">
                Upper bound (&gt; {target})
              </span>
              <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>
                index {upper}
              </div>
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
            <div className="rabit-lub-actions">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  onLoadScenario([...values], target, "lower-bound")
                }
              >
                Trace lower bound in Lab
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  onLoadScenario([...values], target, "upper-bound")
                }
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
        </Stack>
      </CardContent>
    </Card>
  )
}
