"use client"

import {
  applyUniversalEvent,
  bubbleSortAlgorithm,
  bucketSortAlgorithm,
  cocktailShakerSortAlgorithm,
  combSortAlgorithm,
  countingSortAlgorithm,
  generateExecutionTrace,
  heapSortAlgorithm,
  INSERTION_SORT_NEARLY_SORTED_DEMO,
  insertionSortAlgorithm,
  MERGE_SORT_PROPERTY_COMPARISON,
  mergeSortAlgorithm,
  parseNumericArrayText,
  quickSortAlgorithm,
  radixSortAlgorithm,
  reconstructStateAtStep,
  SELECTION_SORT_INSTABILITY_INPUT,
  selectionSortAlgorithm,
  shellSortAlgorithm,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  Collapsible,
  DropdownMenu,
  InlineMessage,
  Input,
  SelectField,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react"
import { AlgorithmPlaybackToolbar } from "../../components/algorithm-playback-toolbar"
import { ArrayCellRenderer } from "../../components/renderers/array-cell-renderer"
import { useAlgorithmSessionStore } from "../../stores/algorithm-session-store"

export type ComparableSortChoice =
  | "comb-sort"
  | "cocktail-shaker-sort"
  | "shell-sort"
  | "shell-knuth"
  | "bucket-sort"
  | "radix-sort"
  | "counting-sort"
  | "heap-max"
  | "heap-min"
  | "quick-last"
  | "quick-median"
  | "merge-sort"
  | "insertion-sort"
  | "selection-sort"
  | "bubble-optimized"
  | "bubble-standard"

const SORT_OPTIONS: readonly { value: ComparableSortChoice; label: string }[] =
  [
    { value: "comb-sort", label: "Comb Sort (1.3)" },
    { value: "cocktail-shaker-sort", label: "Cocktail Shaker Sort" },
    { value: "shell-sort", label: "Shell Sort (Halving)" },
    { value: "shell-knuth", label: "Shell Sort (Knuth 3h+1)" },
    { value: "bucket-sort", label: "Bucket Sort (Auto)" },
    { value: "radix-sort", label: "Radix Sort (Base 10)" },
    { value: "counting-sort", label: "Counting Sort" },
    { value: "heap-max", label: "Heap Sort (Max)" },
    { value: "heap-min", label: "Heap Sort (Min)" },
    { value: "quick-last", label: "Quick Sort (Last)" },
    { value: "quick-median", label: "Quick Sort (Median-of-3)" },
    { value: "merge-sort", label: "Merge Sort" },
    { value: "insertion-sort", label: "Insertion Sort" },
    { value: "selection-sort", label: "Selection Sort" },
    { value: "bubble-optimized", label: "Optimized Bubble Sort" },
    { value: "bubble-standard", label: "Standard Bubble Sort" },
  ]

function runCompatibleAlgorithm(
  choice: ComparableSortChoice,
  values: number[],
) {
  switch (choice) {
    case "comb-sort":
      return generateExecutionTrace(combSortAlgorithm, {
        values,
        shrinkFactor: 1.3,
      })
    case "cocktail-shaker-sort":
      return generateExecutionTrace(cocktailShakerSortAlgorithm, { values })
    case "shell-sort":
      return generateExecutionTrace(
        shellSortAlgorithm,
        { values },
        { variant: "shell" },
      )
    case "shell-knuth":
      return generateExecutionTrace(
        shellSortAlgorithm,
        { values },
        { variant: "knuth" },
      )
    case "bucket-sort":
      return generateExecutionTrace(
        bucketSortAlgorithm,
        { values },
        { variant: "auto" },
      )
    case "radix-sort":
      return generateExecutionTrace(
        radixSortAlgorithm,
        { values },
        { variant: "base-10" },
      )
    case "counting-sort":
      return generateExecutionTrace(
        countingSortAlgorithm,
        { values },
        { variant: "stable-prefix" },
      )
    case "heap-max":
      return generateExecutionTrace(
        heapSortAlgorithm,
        { values },
        { variant: "max" },
      )
    case "heap-min":
      return generateExecutionTrace(
        heapSortAlgorithm,
        { values },
        { variant: "min" },
      )
    case "quick-last":
      return generateExecutionTrace(
        quickSortAlgorithm,
        { values },
        { variant: "last" },
      )
    case "quick-median":
      return generateExecutionTrace(
        quickSortAlgorithm,
        { values },
        { variant: "median-of-three" },
      )
    case "merge-sort":
      return generateExecutionTrace(mergeSortAlgorithm, { values })
    case "insertion-sort":
      return generateExecutionTrace(insertionSortAlgorithm, { values })
    case "selection-sort":
      return generateExecutionTrace(selectionSortAlgorithm, { values })
    case "bubble-standard":
      return generateExecutionTrace(
        bubbleSortAlgorithm,
        { values },
        { variant: "standard" },
      )
    case "bubble-optimized":
    default:
      return generateExecutionTrace(
        bubbleSortAlgorithm,
        { values },
        { variant: "optimized" },
      )
  }
}

function getChoiceLabel(choice: ComparableSortChoice): string {
  return SORT_OPTIONS.find((o) => o.value === choice)?.label ?? choice
}

const DATASETS = [
  {
    id: "nearly-sorted",
    label: "Nearly sorted",
    values: INSERTION_SORT_NEARLY_SORTED_DEMO,
  },
  { id: "mixed", label: "Mixed", values: [64, 25, 12, 22, 11] },
  { id: "sorted", label: "Sorted", values: [1, 2, 3, 4, 5, 6] },
  { id: "reversed", label: "Reversed", values: [6, 5, 4, 3, 2, 1] },
  { id: "stability", label: "Stability", values: [4, 2, 4, 2] },
  {
    id: "selection-instability",
    label: "Selection instability",
    values: SELECTION_SORT_INSTABILITY_INPUT,
  },
] as const

const primaryMetrics = [
  ["Comparisons", "comparisons"],
  ["Main writes", "writes"],
  ["Aux writes", "auxiliaryWrites"],
] as const

const detailedMetrics = [
  ...primaryMetrics,
  ["Swaps", "swaps"],
  ["Shifts", "shifts"],
  ["Insertions", "insertions"],
  ["Merges", "completedMerges"],
  ["Pivot comparisons", "pivotComparisons"],
  ["Partitions", "completedPartitions"],
  ["Max recursion depth", "maxRecursionDepth"],
  ["Range comparisons", "rangeComparisons"],
  ["Frequency increments", "frequencyIncrements"],
  ["Prefix updates", "prefixUpdates"],
  ["Output writes", "outputWrites"],
  ["Count buffer writes", "countBufferWrites"],
  ["Auxiliary storage units", "auxiliaryStorageUnits"],
] as const

const tradeOffRows = MERGE_SORT_PROPERTY_COMPARISON.slice(0, 5)

function getWriteCounts(state: UniversalVisualizationState) {
  const metrics = state.metrics
  if (state.radixState || state.countingState) {
    return {
      ...metrics,
      writes: 0,
      auxiliaryWrites: metrics.countBufferWrites + metrics.outputWrites,
    }
  }
  if (state.bucketState) {
    return {
      ...metrics,
      writes: metrics.writes - metrics.localArrayWrites,
      auxiliaryWrites: metrics.auxiliaryWrites + metrics.localArrayWrites,
    }
  }
  return metrics
}

function getTradeOffs(choice: ComparableSortChoice): readonly string[] {
  switch (choice) {
    case "comb-sort":
      return ["Θ(n log n)", "Disorder-dependent", "O(n²)", "Θ(1)", "No"]
    case "cocktail-shaker-sort":
      return ["Θ(n)", "Θ(n²)", "Θ(n²)", "Θ(1)", "Yes"]
    case "shell-sort":
      return ["Θ(n log n) typical", "~O(n^1.5)", "Θ(n²)", "Θ(1)", "No"]
    case "shell-knuth":
      return ["Θ(n log n) typical", "~O(n^1.25)", "O(n^(3/2))", "Θ(1)", "No"]
    case "bucket-sort":
      return ["Θ(n + k)", "Θ(n + k + n²/k)", "Θ(n² + k)", "Θ(n + k)", "Yes"]
    case "counting-sort":
      return ["Θ(n + k)", "Θ(n + k)", "Θ(n + k)", "Θ(n + k)", "Yes"]
    case "radix-sort":
      return [
        "Θ(n + d(n + b))",
        "Θ(n + d(n + b))",
        "Θ(n + d(n + b))",
        "Θ(n + b)",
        "Yes",
      ]
    case "heap-max":
    case "heap-min":
      return ["Θ(n) equal keys", "Θ(n log n)", "Θ(n log n)", "Θ(1)", "No"]
    case "quick-last":
    case "quick-median":
      return [
        "Θ(n log n)",
        "Θ(n log n)",
        "Θ(n²)",
        "O(log n) to Θ(n) stack",
        "No",
      ]
    case "merge-sort":
      return tradeOffRows.map((row) => row.mergeSort)
    case "insertion-sort":
      return tradeOffRows.map((row) => row.insertionSort)
    case "selection-sort":
      return tradeOffRows.map((row) => row.selectionSort)
    case "bubble-standard":
      return ["Θ(n²)", "Θ(n²)", "Θ(n²)", "O(1)", "Yes"]
    case "bubble-optimized":
      return tradeOffRows.map((row) => row.bubbleSortOpt)
  }
}

function ComparisonPane({
  side,
  label,
  state,
  error,
  status,
}: {
  side: "left" | "right"
  label: string
  state: UniversalVisualizationState | null
  error?: string
  status: "Ready" | "Playing" | "Paused" | "Complete"
}) {
  const metrics = state && getWriteCounts(state)
  return (
    <section
      className="rabit-compare-pane"
      data-testid={"compare-pane-" + side}
    >
      <div className="rabit-compare-pane-heading">
        <h3>{label}</h3>
        {state && (
          <Badge tone={status === "Complete" ? "success" : "note"}>
            {status}
          </Badge>
        )}
      </div>
      {state && metrics ? (
        <>
          <ArrayCellRenderer state={state} compact />
          <dl className="rabit-compare-metrics">
            {primaryMetrics.map(([name, key]) => (
              <div key={key}>
                <dt>{name}</dt>
                <dd>{metrics[key]}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <InlineMessage variant="warning">{error}</InlineMessage>
      )}
    </section>
  )
}

export function CrossAlgorithmComparison({
  values,
  defaultLeftAlgorithm = "selection-sort",
  defaultRightAlgorithm = "bubble-optimized",
}: {
  values: readonly number[]
  defaultLeftAlgorithm?: ComparableSortChoice
  defaultRightAlgorithm?: ComparableSortChoice
}) {
  const headingId = useId()
  const inputId = useId()
  const [localValues, setLocalValues] = useState<number[]>(() =>
    values.length > 0 ? [...values] : [...DATASETS[1].values],
  )
  const [customText, setCustomText] = useState(() => localValues.join(", "))
  const [editingInput, setEditingInput] = useState(false)
  const [leftChoice, setLeftChoice] = useState(defaultLeftAlgorithm)
  const [rightChoice, setRightChoice] = useState(defaultRightAlgorithm)
  const [step, setStep] = useState(-1)
  const [playing, setPlaying] = useState(false)
  const [parseError, setParseError] = useState<string | null>(null)
  const speed = useAlgorithmSessionStore((s) => s.speed)
  const setSpeed = useAlgorithmSessionStore((s) => s.setSpeed)
  const cardRef = useRef<HTMLDivElement | null>(null)

  const leftRun = useMemo(
    () => runCompatibleAlgorithm(leftChoice, localValues),
    [leftChoice, localValues],
  )
  const rightRun = useMemo(
    () => runCompatibleAlgorithm(rightChoice, localValues),
    [rightChoice, localValues],
  )
  const leftTrace = leftRun.ok ? leftRun.trace : null
  const rightTrace = rightRun.ok ? rightRun.trace : null
  const maxStep =
    Math.max(leftTrace?.events.length ?? 0, rightTrace?.events.length ?? 0) - 1
  const isPlaying = playing && step < maxStep

  useEffect(() => {
    if (!isPlaying) return
    const timer = window.setInterval(
      () => {
        setStep((previous) => Math.min(previous + 1, maxStep))
      },
      Math.max(40, Math.round(300 / speed)),
    )
    return () => window.clearInterval(timer)
  }, [isPlaying, maxStep, speed])

  const leftState = useMemo(
    () =>
      leftTrace &&
      reconstructStateAtStep(leftTrace, applyUniversalEvent, step).state,
    [leftTrace, step],
  )
  const rightState = useMemo(
    () =>
      rightTrace &&
      reconstructStateAtStep(rightTrace, applyUniversalEvent, step).state,
    [rightTrace, step],
  )

  const dataset = DATASETS.find(
    (preset) =>
      preset.values.length === localValues.length &&
      preset.values.every((value, index) => value === localValues[index]),
  )

  function resetPlayback() {
    setPlaying(false)
    setStep(-1)
  }

  function loadDataset(next: readonly number[]) {
    resetPlayback()
    setParseError(null)
    setEditingInput(false)
    setLocalValues([...next])
    setCustomText(next.join(", "))
  }

  function handleApplyCustom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = parseNumericArrayText(customText, {
      minLength: 2,
      maxLength: 24,
      minValue: -999,
      maxValue: 999,
      integerOnly: true,
    })
    if (!parsed.ok) {
      setParseError(parsed.error)
      return
    }
    loadDataset(parsed.values)
  }

  function togglePlayback() {
    if (isPlaying) {
      setPlaying(false)
      return
    }
    if (step >= maxStep) setStep(-1)
    setPlaying(true)
  }

  function runStatus(events: number) {
    if (step < 0) return "Ready"
    if (step >= events - 1) return "Complete"
    return isPlaying ? "Playing" : "Paused"
  }

  const leftLabel = getChoiceLabel(leftChoice)
  const rightLabel = getChoiceLabel(rightChoice)
  const leftTradeOffs = getTradeOffs(leftChoice)
  const rightTradeOffs = getTradeOffs(rightChoice)
  const leftTotals = leftTrace && getWriteCounts(leftTrace.finalState)
  const rightTotals = rightTrace && getWriteCounts(rightTrace.finalState)

  const totalSteps = maxStep + 1
  const playbackStatus = isPlaying
    ? "playing"
    : step >= maxStep && maxStep >= 0
      ? "completed"
      : step >= 0
        ? "paused"
        : "ready"

  return (
    <Card
      ref={cardRef}
      tabIndex={-1}
      variant="framed"
      className="rabit-compare"
      aria-labelledby={headingId}
    >
      <div className="rabit-compare-content">
        <header className="rabit-compare-heading">
          <h2 id={headingId}>Compare sorting algorithms</h2>
          <p>Run both sorts on the same data with synchronized playback.</p>
        </header>

        <div className="rabit-compare-config">
          <div className="rabit-compare-control">
            <label htmlFor={headingId + "-left"}>Algorithm A</label>
            <SelectField
              id={headingId + "-left"}
              label="Algorithm A"
              value={leftChoice}
              options={SORT_OPTIONS}
              onValueChange={(value) => {
                resetPlayback()
                setLeftChoice(value as ComparableSortChoice)
              }}
            />
          </div>
          <div className="rabit-compare-control">
            <label htmlFor={headingId + "-right"}>Algorithm B</label>
            <SelectField
              id={headingId + "-right"}
              label="Algorithm B"
              value={rightChoice}
              options={SORT_OPTIONS}
              onValueChange={(value) => {
                resetPlayback()
                setRightChoice(value as ComparableSortChoice)
              }}
            />
          </div>
          <div className="rabit-compare-control rabit-compare-dataset">
            <span>Dataset</span>
            <DropdownMenu
              trigger={
                <Button
                  variant="outline"
                  className="rabit-compare-dataset-trigger"
                  aria-label={"Dataset: " + (dataset?.label ?? "Custom input")}
                  trailing={<Icon name="chevron" size={16} />}
                >
                  {dataset?.label ?? "Custom input"}
                </Button>
              }
              actions={[
                ...DATASETS.map((preset) => ({
                  id: preset.id,
                  label: preset.label,
                  checked: dataset?.id === preset.id,
                  onSelect: () => loadDataset(preset.values),
                })),
                {
                  id: "edit",
                  label: "Edit input…",
                  icon: <Icon name="edit" size={16} />,
                  onSelect: () => {
                    setCustomText(localValues.join(", "))
                    setParseError(null)
                    setEditingInput(true)
                  },
                },
              ]}
            />
          </div>
        </div>

        {editingInput && (
          <form className="rabit-compare-editor" onSubmit={handleApplyCustom}>
            <label htmlFor={inputId}>Values</label>
            <div className="rabit-compare-input-row">
              <Input
                id={inputId}
                aria-label="Synchronized comparison array"
                aria-invalid={Boolean(parseError)}
                aria-describedby={parseError ? inputId + "-error" : undefined}
                value={customText}
                onChange={(event) => {
                  setCustomText(event.target.value)
                  setParseError(null)
                }}
              />
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditingInput(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Apply input
              </Button>
            </div>
            {parseError && (
              <InlineMessage
                id={inputId + "-error"}
                role="alert"
                variant="danger"
              >
                {parseError}
              </InlineMessage>
            )}
          </form>
        )}

        <AlgorithmPlaybackToolbar
          status={playbackStatus}
          currentStep={step}
          totalSteps={totalSteps}
          speed={speed}
          hasTrace={totalSteps > 0}
          supportsReverse
          scopeRef={cardRef}
          onPlayPause={togglePlayback}
          onRestart={resetPlayback}
          onStepBackward={() => {
            setPlaying(false)
            setStep((current) => Math.max(-1, current - 1))
          }}
          onStepForward={() => {
            setPlaying(false)
            setStep((current) => Math.min(maxStep, current + 1))
          }}
          onSeek={(nextStep) => {
            setPlaying(false)
            setStep(Math.max(-1, Math.min(maxStep, nextStep)))
          }}
          onJumpToStart={resetPlayback}
          onJumpToEnd={() => {
            setPlaying(false)
            setStep(maxStep)
          }}
          onChangeSpeed={setSpeed}
        />

        <div className="rabit-algo-compare-grid">
          <ComparisonPane
            side="left"
            label={leftLabel}
            state={leftState}
            status={runStatus(leftTrace?.events.length ?? 0)}
            error={leftRun.ok ? undefined : leftRun.message}
          />
          <ComparisonPane
            side="right"
            label={rightLabel}
            state={rightState}
            status={runStatus(rightTrace?.events.length ?? 0)}
            error={rightRun.ok ? undefined : rightRun.message}
          />
        </div>

        <Collapsible
          className="rabit-compare-details"
          label="Run totals and trade-offs"
        >
          <div className="rabit-compare-details-grid">
            <section>
              <h3>Run totals</h3>
              <Table
                label="Operation totals for the selected algorithms"
                className="rabit-compare-table"
              >
                <TableHeader>
                  <TableRow>
                    <TableCell header>Operation</TableCell>
                    <TableCell header>{leftLabel}</TableCell>
                    <TableCell header>{rightLabel}</TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detailedMetrics.map(([label, key], index) => {
                    const left = leftTotals?.[key]
                    const right = rightTotals?.[key]
                    if (index >= primaryMetrics.length && !left && !right)
                      return null
                    return (
                      <TableRow key={key}>
                        <TableCell header scope="row">
                          {label}
                        </TableCell>
                        <TableCell>{left ?? "—"}</TableCell>
                        <TableCell>{right ?? "—"}</TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </section>
            <section>
              <h3>Algorithm trade-offs</h3>
              <Table
                label="Trade-offs for the selected algorithms"
                className="rabit-compare-table"
              >
                <TableHeader>
                  <TableRow>
                    <TableCell header>Property</TableCell>
                    <TableCell header>{leftLabel}</TableCell>
                    <TableCell header>{rightLabel}</TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tradeOffRows.map((row, index) => (
                    <TableRow key={row.property}>
                      <TableCell header scope="row">
                        {row.property}
                      </TableCell>
                      <TableCell>{leftTradeOffs[index]}</TableCell>
                      <TableCell>{rightTradeOffs[index]}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>
          </div>
        </Collapsible>
      </div>
    </Card>
  )
}
