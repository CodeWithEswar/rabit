"use client"

import { AlgorithmCardHeader } from "@/components/mdx/algorithms/algorithm-card-header"
import {
  applyUniversalEvent,
  generateExecutionTrace,
  LINEAR_SEARCH_DUPLICATE_TARGET,
  LINEAR_SEARCH_DUPLICATE_VALUES,
  LINEAR_SEARCH_MODES,
  linearSearchAlgorithm,
  type LinearSearchMode,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  FormField,
  NumberInput,
  SelectField,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Text,
} from "@rabit/ui"
import { useId, useState } from "react"

const TARGET_PRESETS = [
  { value: "5", label: "5 · Duplicate (3×)" },
  { value: "12", label: "12 · First element [0]" },
  { value: "21", label: "21 · Single middle [4]" },
  { value: "9", label: "9 · Last element [6]" },
  { value: "99", label: "99 · Absent (-1)" },
] as const

function evaluateModeTrace(
  values: readonly number[],
  target: number,
  mode: LinearSearchMode,
) {
  const outcome = generateExecutionTrace(
    linearSearchAlgorithm,
    {
      values: [...values],
      target,
      mode,
    },
    { variant: mode },
  )
  if (!outcome.ok) {
    return {
      returnDisplay: "—",
      comparisons: 0,
      earlyExited: false,
    }
  }
  let state = outcome.trace.initialState
  for (const evt of outcome.trace.events) {
    state = applyUniversalEvent(state, evt)
  }
  const search = state.searchState
  const res = search?.result
  const returnDisplay =
    res?.mode === "all"
      ? `[${res.indices.join(", ")}]`
      : res
        ? String(res.index)
        : "—"

  return {
    returnDisplay,
    comparisons: outcome.trace.finalMetrics.comparisons ?? 0,
    earlyExited: Boolean(outcome.trace.finalMetrics.earlyExit),
  }
}

export function DuplicateOccurrenceExplorer({
  onLoadScenario,
}: {
  onLoadScenario?: (
    values: number[],
    target: number,
    mode: LinearSearchMode,
  ) => void
}) {
  const [target, setTarget] = useState(LINEAR_SEARCH_DUPLICATE_TARGET)
  const [draftTarget, setDraftTarget] = useState(
    String(LINEAR_SEARCH_DUPLICATE_TARGET),
  )
  const presetFieldId = useId()
  const targetFieldId = useId()

  const activePreset = TARGET_PRESETS.find(
    (preset) => Number(preset.value) === target,
  )

  const selectTargetValue = (next: number) => {
    setTarget(next)
    setDraftTarget(String(next))
  }

  const rows = LINEAR_SEARCH_MODES.map((m) => ({
    mode: m.id,
    label: m.label,
    ...evaluateModeTrace(LINEAR_SEARCH_DUPLICATE_VALUES, target, m.id),
  }))

  return (
    <Card variant="framed" data-testid="duplicate-occurrence-explorer">
      <CardHeader>
        <AlgorithmCardHeader
          title="Duplicate Occurrences"
          helpTitle="Live occurrence mode comparison"
          helpDescription="Compare First Occurrence, Last Occurrence, and All Occurrences on the same array with duplicate values."
          helpLabel="Explain duplicate occurrence comparison"
          helpContent={
            <div className="rabit-lub-help-body">
              <span>
                <strong>First Occurrence</strong> stops immediately at the
                earliest match; <strong>Last</strong> and <strong>All</strong>{" "}
                scan every element to completion.
              </span>
              <span>
                Click any element tile below to inspect its indices and
                comparison count across all three modes.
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
                    ...TARGET_PRESETS,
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
                  aria-label="Duplicate explorer target value"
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
            className="rabit-dup-array"
            role="group"
            aria-label="Select target from input array"
          >
            {LINEAR_SEARCH_DUPLICATE_VALUES.map((val, idx) => {
              const isMatch = val === target
              return (
                <button
                  key={`dup-cell-${idx}`}
                  type="button"
                  className="rabit-dup-cell"
                  aria-label={`Select value ${val} at index ${idx}`}
                  data-match={isMatch || undefined}
                  aria-pressed={isMatch}
                  onClick={() => selectTargetValue(val)}
                >
                  <span className="rabit-dup-cell-index">[{idx}]</span>
                  <strong className="rabit-dup-cell-value">{val}</strong>
                </button>
              )
            })}
          </div>

          <Text
            variant="small"
            as="p"
            style={{ margin: 0, color: "var(--text-secondary)" }}
          >
            Comparing how <strong>First</strong>, <strong>Last</strong>, and{" "}
            <strong>All</strong> resolve <code>target = {target}</code> under
            live TypeScript execution.
          </Text>

          <Table label="Linear Search duplicate occurrence comparison">
            <TableHeader>
              <TableRow>
                <TableCell header>Mode</TableCell>
                <TableCell header>Return value</TableCell>
                <TableCell header>Comparisons</TableCell>
                <TableCell header>Stopping rule</TableCell>
                {onLoadScenario && <TableCell header>Action</TableCell>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.mode}>
                  <TableCell>
                    <strong>{row.label}</strong>
                  </TableCell>
                  <TableCell>
                    <code>{row.returnDisplay}</code>
                  </TableCell>
                  <TableCell>{row.comparisons}</TableCell>
                  <TableCell>
                    <Badge tone={row.earlyExited ? "success" : "note"}>
                      {row.earlyExited ? "Early exit" : "Full traversal"}
                    </Badge>
                  </TableCell>
                  {onLoadScenario && (
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          onLoadScenario(
                            [...LINEAR_SEARCH_DUPLICATE_VALUES],
                            target,
                            row.mode,
                          )
                        }
                      >
                        Trace {row.mode}
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Stack>
      </CardContent>
    </Card>
  )
}
