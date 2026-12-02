"use client"

import {
  formatDigitSymbol,
  formatValueInBase,
  parseRadixBaseFromVariant,
  RADIX_SORT_ALL_ZEROS_INPUT,
  RADIX_SORT_BINARY_INPUT,
  RADIX_SORT_DEFAULT_INPUT,
  RADIX_SORT_HEX_INPUT,
  RADIX_SORT_MIXED_DIGITS_INPUT,
  SUPPORTED_RADIX_BASES,
  type InputPresetId,
  type RadixBase,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import { Button, DropdownMenu } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useState } from "react"

export type RadixVisualViewMode = "full" | "extraction" | "buckets" | "history"

const RADIX_PHASE_STEPS = [
  { id: "scanning-maximum", code: "1", label: "Max" },
  { id: "initializing-counts", code: "2", label: "Zero" },
  { id: "counting-frequencies", code: "3", label: "Count" },
  { id: "calculating-prefix-sums", code: "4", label: "Prefix" },
  { id: "placing-elements", code: "5", label: "Place" },
  { id: "swapping-buffers", code: "6", label: "Swap" },
  { id: "completed", code: "7", label: "Done" },
] as const

const RADIX_BASE_LABELS: Record<RadixBase, string> = {
  2: "Binary (2)",
  4: "Base 4",
  8: "Octal (8)",
  10: "Decimal (10)",
  16: "Hexadecimal (16)",
}

const RADIX_PRESETS = [
  {
    id: "classic-radix",
    label: "Classic",
    values: RADIX_SORT_DEFAULT_INPUT,
    variant: "base-10",
  },
  {
    id: "mixed-digits",
    label: "Mixed digits",
    values: RADIX_SORT_MIXED_DIGITS_INPUT,
    variant: "base-10",
  },
  {
    id: "binary-demo",
    label: "Binary",
    values: RADIX_SORT_BINARY_INPUT,
    variant: "base-2",
  },
  {
    id: "hex-demo",
    label: "Hexadecimal",
    values: RADIX_SORT_HEX_INPUT,
    variant: "base-16",
  },
  {
    id: "all-zeros",
    label: "Zeros",
    values: RADIX_SORT_ALL_ZEROS_INPUT,
    variant: undefined,
  },
] as const

function renderAlignedDigits(
  value: number,
  base: RadixBase,
  totalDigits: number,
  activeDigitPosition: number,
  highlightActive: boolean,
) {
  const padded = formatValueInBase(value, base, totalDigits)
  const chars = padded.split("")
  const activeCharIndex = chars.length - 1 - activeDigitPosition
  const isCompact = totalDigits > 6

  // Group Binary bits in 4-bit nibbles from LSB (right) to MSB (left) so wrapping never splits powers awkwardly
  if (base === 2 && chars.length > 4) {
    const groups: { startIndex: number; bits: string[] }[] = []
    for (let end = chars.length; end > 0; end -= 4) {
      const start = Math.max(0, end - 4)
      groups.unshift({
        startIndex: start,
        bits: chars.slice(start, end),
      })
    }

    return (
      <span
        className="rabit-radix-digit-strip"
        data-dense="true"
        aria-label={`Base ${base} bits ${padded}`}
      >
        {groups.map((group) => (
          <span key={group.startIndex} className="rabit-radix-nibble-group">
            {group.bits.map((ch, offset) => {
              const globalIdx = group.startIndex + offset
              const isActiveCol =
                highlightActive && globalIdx === activeCharIndex
              return (
                <span
                  key={globalIdx}
                  className="rabit-radix-digit-glyph"
                  data-compact="true"
                  data-active={isActiveCol ? "true" : "false"}
                >
                  {ch}
                </span>
              )
            })}
          </span>
        ))}
      </span>
    )
  }

  return (
    <span
      className="rabit-radix-digit-strip"
      data-dense={isCompact ? "true" : "false"}
      aria-label={`Base ${base} digits ${padded}`}
    >
      {chars.map((ch, idx) => {
        const isActiveCol = highlightActive && idx === activeCharIndex
        return (
          <span
            key={idx}
            className="rabit-radix-digit-glyph"
            data-compact={isCompact ? "true" : "false"}
            data-active={isActiveCol ? "true" : "false"}
          >
            {ch}
          </span>
        )
      })}
    </span>
  )
}

function getBucketCounterPrefix(mode: string): string {
  switch (mode) {
    case "frequencies":
      return "freq:"
    case "prefix-sums":
      return "sum:"
    case "placement-cursors":
      return "cur:"
    default:
      return "cnt:"
  }
}

export function RadixPipelineCanvas({
  state,
  mode = "full",
  onSelectBase,
  onLoadDataset,
}: {
  state: UniversalVisualizationState
  mode?: RadixVisualViewMode
  onSelectBase?: (variantId: string) => void
  onLoadDataset?: (
    presetId: InputPresetId,
    values: number[],
    variantId?: string,
  ) => void
}) {
  const [hoveredBucketDigit, setHoveredBucketDigit] = useState<number | null>(
    null,
  )
  const [selectedBucketDigit, setSelectedBucketDigit] = useState<number | null>(
    null,
  )

  const rs = state.radixState
  if (!rs) {
    return (
      <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
        Radix Sort buffers initialize once non-negative integer keys are staged.
      </p>
    )
  }

  const activeBase = rs.base ?? parseRadixBaseFromVariant(state.variant)
  const inspectedDigit = hoveredBucketDigit ?? selectedBucketDigit
  const totalDigits = Math.max(
    1,
    rs.totalPasses ||
      (rs.working.length > 0
        ? Math.max(...rs.working.map((x) => x.value)).toString(activeBase)
            .length
        : 1),
  )

  const showExtraction = mode === "full" || mode === "extraction"
  const showBuckets = mode === "full" || mode === "buckets"
  const showHistory = mode === "full" || mode === "history"
  const isPassActive =
    rs.phase === "pass-started" ||
    rs.phase === "initializing-counts" ||
    rs.phase === "counting-frequencies" ||
    rs.phase === "calculating-prefix-sums" ||
    rs.phase === "placing-elements" ||
    rs.phase === "swapping-buffers"

  const maxBucketFreq = Math.max(1, ...rs.originalFrequencies, ...rs.counts)
  const isDenseDigits = totalDigits > 6
  const isVeryDenseDigits = totalDigits > 10
  const bucketPrefix = getBucketCounterPrefix(rs.countSemanticMode)

  const passBadgeLabel =
    rs.phase === "ready" || rs.phase === "scanning-maximum"
      ? rs.working.length === 0
        ? "Empty input"
        : `Scanning max (${state.totalPossiblePasses} pass${state.totalPossiblePasses === 1 ? "" : "es"} expected)`
      : rs.totalPasses === 0
        ? "d = 0 Passes"
        : rs.phase === "completed"
          ? `Completed ${rs.totalPasses}/${rs.totalPasses} Passes`
          : `Pass ${Math.min(rs.passIndex + 1, Math.max(1, rs.totalPasses))} of ${rs.totalPasses}`

  const plainStepGuide =
    rs.phase === "ready"
      ? "Each pass sorts one digit, moving from right to left."
      : rs.activeExtractionEquation
        ? rs.activeExtractionEquation
        : rs.lastPrefixEquation
          ? rs.lastPrefixEquation
          : rs.lastPlacementNote
            ? rs.lastPlacementNote
            : state.lastExplanation

  return (
    <div className="rabit-sort-pipeline">
      <section
        className="rabit-algo-card rabit-sort-stage"
        aria-label="Radix Sort setup"
      >
        <div className="rabit-sort-stage-heading">
          <h3>Radix Sort</h3>
          <span>{passBadgeLabel}</span>
        </div>

        {(onSelectBase || onLoadDataset) && (
          <div className="rabit-sort-controls">
            {onSelectBase && (
              <div className="rabit-sort-control">
                <span>Radix base</span>
                <DropdownMenu
                  trigger={
                    <Button
                      variant="outline"
                      className="rabit-sort-menu-trigger"
                      aria-label={
                        "Radix base, " + RADIX_BASE_LABELS[activeBase]
                      }
                      trailing={<Icon name="chevron" size={16} />}
                    >
                      {RADIX_BASE_LABELS[activeBase]}
                    </Button>
                  }
                  actions={SUPPORTED_RADIX_BASES.map((base) => ({
                    id: String(base),
                    label: RADIX_BASE_LABELS[base],
                    checked: base === activeBase,
                    onSelect: () => {
                      setSelectedBucketDigit(null)
                      onSelectBase("base-" + base)
                    },
                  }))}
                />
              </div>
            )}
            {onLoadDataset && (
              <div className="rabit-sort-control">
                <span>Dataset</span>
                <DropdownMenu
                  trigger={
                    <Button
                      variant="outline"
                      className="rabit-sort-menu-trigger"
                      trailing={<Icon name="chevron" size={16} />}
                    >
                      Load preset
                    </Button>
                  }
                  actions={RADIX_PRESETS.map((preset) => ({
                    id: preset.id,
                    label: preset.label,
                    onSelect: () => {
                      setSelectedBucketDigit(null)
                      onLoadDataset(
                        preset.id,
                        [...preset.values],
                        preset.variant,
                      )
                    },
                  }))}
                />
              </div>
            )}
          </div>
        )}

        <ol
          className="rabit-sort-phases"
          aria-label="Execution stage progress"
          role="list"
        >
          {RADIX_PHASE_STEPS.map((step) => {
            const active =
              rs.phase === step.id ||
              (step.id === "scanning-maximum" && rs.phase === "ready") ||
              (step.id === "counting-frequencies" &&
                rs.phase === "pass-started")
            return (
              <li key={step.id} aria-current={active ? "step" : undefined}>
                <span aria-hidden="true">{step.code}</span>
                {step.label}
              </li>
            )
          })}
        </ol>

        <div className="rabit-sort-stage-facts">
          <span>
            Base {activeBase} · {activeBase} buckets
          </span>
          {rs.phase !== "completed" && (
            <span>
              {rs.digitLabel} · exponent {rs.exponent}
            </span>
          )}
        </div>

        <p className="rabit-sort-operation">
          {rs.phase === "completed" ? state.lastExplanation : plainStepGuide}
        </p>
      </section>

      {/* Stage 1: Working Array with Contained Aligned Digits / Binary Nibbles */}
      {showExtraction ? (
        <section
          aria-label="Working array and digit column alignment"
          className="rabit-algo-card rabit-sort-stage"
        >
          <div className="rabit-radix-section-head">
            <span className="rabit-algo-section-kicker">
              {rs.bufferRoleFlipped
                ? "Working Array (From Previous Output)"
                : "Working Array"}{" "}
              · {rs.working.length} items
            </span>
            <span className="rabit-radix-section-sub">
              Extracting{" "}
              <strong>
                {activeBase === 2
                  ? `bit ${rs.activeDigitPosition} (2^${rs.activeDigitPosition} = ${rs.exponent})`
                  : `digit ${rs.activeDigitPosition} (${activeBase}^${rs.activeDigitPosition} = ${rs.exponent})`}
              </strong>
            </span>
          </div>

          <div
            className="rabit-radix-array-grid"
            data-dense={isDenseDigits ? "true" : "false"}
            data-very-dense={isVeryDenseDigits ? "true" : "false"}
          >
            {rs.working.map((item, idx) => {
              const isWorkingCursor = rs.workingIndex === idx
              const itemDigit =
                Math.floor(item.value / Math.max(1, rs.exponent)) % activeBase
              const isInspectedDigit = inspectedDigit === itemDigit

              return (
                <div
                  key={item.id}
                  className="rabit-radix-element-card"
                  data-active={isWorkingCursor ? "true" : "false"}
                  data-bucket-match={isInspectedDigit ? "true" : "false"}
                >
                  <div className="rabit-radix-element-top">
                    <span>[{idx}]</span>
                    <span className="rabit-radix-origin-tag">
                      #{item.initialIndex}
                    </span>
                  </div>
                  <div className="rabit-radix-decimal-value">{item.value}</div>
                  {renderAlignedDigits(
                    item.value,
                    activeBase,
                    totalDigits,
                    rs.activeDigitPosition,
                    isPassActive || isWorkingCursor,
                  )}
                  <div
                    className="rabit-radix-digit-readout"
                    data-active={isWorkingCursor ? "true" : "false"}
                  >
                    {activeBase === 2
                      ? `bit ${rs.activeDigitPosition}: ${itemDigit}`
                      : `digit: ${formatDigitSymbol(itemDigit)}`}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      ) : null}

      {/* Stage 2 & 3: Base Buckets & Count/Prefix/Cursor Buffer */}
      {showBuckets ? (
        <section
          aria-label="Distribution buckets and counting buffer"
          className="rabit-algo-card rabit-sort-stage"
        >
          <div className="rabit-radix-section-head">
            <span className="rabit-algo-section-kicker">
              Distribution Buckets (Base {activeBase})
            </span>
            <span className="rabit-algo-badge">
              Stage:{" "}
              {rs.countSemanticMode === "zeroed"
                ? "Zeroed counts"
                : rs.countSemanticMode === "frequencies"
                  ? "Digit frequencies"
                  : rs.countSemanticMode === "prefix-sums"
                    ? "Cumulative prefix sums"
                    : "Placement cursors"}
            </span>
          </div>

          <div className="rabit-radix-buckets-grid" data-base={activeBase}>
            {rs.buckets.map((bucket) => {
              const countVal = rs.counts[bucket.digit] ?? 0
              const freqVal = rs.originalFrequencies[bucket.digit] ?? 0
              const isHighlighted = rs.countIndex === bucket.digit
              const isPrefixOperand =
                rs.activePrefixLeftIndex === bucket.digit ||
                rs.activePrefixRightIndex === bucket.digit
              const barPct = Math.round((freqVal / maxBucketFreq) * 100)

              return (
                <div
                  key={bucket.digit}
                  className="rabit-radix-bucket-card"
                  data-active={isHighlighted ? "true" : "false"}
                  data-prefix-operand={isPrefixOperand ? "true" : "false"}
                  data-selected={
                    selectedBucketDigit === bucket.digit || undefined
                  }
                  onMouseEnter={() => setHoveredBucketDigit(bucket.digit)}
                  onMouseLeave={() => setHoveredBucketDigit(null)}
                >
                  <button
                    type="button"
                    className="rabit-radix-bucket-head"
                    aria-label={`Highlight bucket ${bucket.digitSymbol}`}
                    aria-pressed={selectedBucketDigit === bucket.digit}
                    onClick={() =>
                      setSelectedBucketDigit((previous) =>
                        previous === bucket.digit ? null : bucket.digit,
                      )
                    }
                  >
                    <span className="rabit-radix-bucket-digit">
                      Bucket {bucket.digitSymbol}
                    </span>
                    <span className="rabit-radix-bucket-count">
                      {bucketPrefix}{" "}
                      <strong>{rs.counts.length > 0 ? countVal : 0}</strong>
                    </span>
                  </button>

                  <div className="rabit-bucket-vessel">
                    <span
                      className="rabit-bucket-vessel-rim"
                      aria-hidden="true"
                    />
                    <div
                      className="rabit-bucket-elements-list rabit-radix-bucket-items"
                      data-dense={bucket.items.length > 6 || undefined}
                      data-native-scrollbar="compact"
                      tabIndex={bucket.items.length > 6 ? 0 : undefined}
                      role={bucket.items.length > 6 ? "region" : undefined}
                      aria-label={
                        bucket.items.length > 6
                          ? `Bucket ${bucket.digitSymbol} values`
                          : undefined
                      }
                    >
                      {bucket.items.length === 0 ? (
                        <span className="rabit-bucket-empty-label">
                          No items
                        </span>
                      ) : (
                        bucket.items.map((entry) => (
                          <span
                            key={entry.id}
                            className="rabit-bucket-token"
                            title={`${entry.value} (original #${entry.initialIndex}, base-${activeBase} ${entry.baseRepresentation})`}
                          >
                            {entry.value}
                            <sup>#{entry.initialIndex}</sup>
                          </span>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="rabit-radix-bucket-bar-track">
                    <div
                      className="rabit-radix-bucket-bar-fill"
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      ) : null}

      {/* Stage 4: Output Buffer & O(1) Reference Swap */}
      <section
        aria-label="Output placement buffer"
        className="rabit-algo-card rabit-sort-stage"
      >
        <div className="rabit-radix-section-head">
          <span className="rabit-algo-section-kicker">
            Output Buffer (Stable Right-to-Left Placement)
          </span>
          <span className="rabit-radix-section-sub">
            Buffer swaps: <strong>{rs.bufferExchangeCount}</strong> (O(1)
            reference swap)
          </span>
        </div>

        <div
          className="rabit-radix-array-grid"
          data-dense={isDenseDigits ? "true" : "false"}
          data-very-dense={isVeryDenseDigits ? "true" : "false"}
        >
          {rs.output.map((slot, idx) => {
            const isPlacedHere = rs.outputIndex === idx
            return (
              <div
                key={`out-${idx}`}
                className="rabit-radix-output-slot"
                data-filled={slot ? "true" : "false"}
                data-active={isPlacedHere ? "true" : "false"}
              >
                <div className="rabit-radix-element-top">
                  <span>out[{idx}]</span>
                  {slot ? (
                    <span className="rabit-radix-origin-tag">
                      #{slot.initialIndex}
                    </span>
                  ) : null}
                </div>
                {slot ? (
                  <>
                    <div className="rabit-radix-decimal-value">
                      {slot.value}
                    </div>
                    {renderAlignedDigits(
                      slot.value,
                      activeBase,
                      totalDigits,
                      rs.activeDigitPosition,
                      isPlacedHere,
                    )}
                  </>
                ) : (
                  <div
                    style={{
                      fontSize: "0.74rem",
                      color: "var(--text-tertiary)",
                      padding: "0.45rem 0",
                    }}
                  >
                    empty
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* Stage 5: Pass-by-Pass History Matrix */}
      {showHistory ? (
        <section
          aria-label="Completed digit pass history"
          className="rabit-algo-card rabit-sort-stage"
        >
          <div className="rabit-radix-section-head">
            <span className="rabit-algo-section-kicker">
              Multi-Pass Progression (LSD → MSD)
            </span>
            {rs.lastInvariant ? (
              <span
                className="rabit-algo-badge"
                style={{
                  color: rs.lastInvariant.valid
                    ? "var(--accent-success, var(--accent-primary))"
                    : "var(--accent-danger)",
                }}
              >
                {rs.lastInvariant.note}
              </span>
            ) : null}
          </div>

          {rs.completedPasses.length === 0 ? (
            <p
              style={{
                fontSize: "0.8rem",
                color: "var(--text-secondary)",
                margin: 0,
              }}
            >
              Step forward to complete Pass 1 ({rs.digitLabel}) and inspect
              intermediate ordering.
            </p>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.45rem",
              }}
            >
              {rs.completedPasses.map((snap) => (
                <div key={snap.passIndex} className="rabit-radix-pass-row">
                  <div className="rabit-radix-pass-label">
                    <strong>Pass {snap.passIndex + 1}</strong>
                    <span>{snap.digitLabel}</span>
                  </div>
                  <div className="rabit-radix-pass-values">
                    {snap.items.map((item) => (
                      <span
                        key={`${snap.passIndex}-${item.id}`}
                        className="rabit-radix-pass-chip"
                      >
                        {item.value}
                        <sup style={{ opacity: 0.7 }}>#{item.initialIndex}</sup>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}
    </div>
  )
}
