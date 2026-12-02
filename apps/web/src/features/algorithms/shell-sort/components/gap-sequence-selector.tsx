"use client"

import {
  GAP_STRATEGY_INFO,
  generateGapSequence,
  parseCustomGapSequence,
  type GapSequenceStrategy,
  type ShellSortState,
} from "@rabit/algorithm-engine"
import {
  Button,
  DropdownMenu,
  InlineMessage,
  Input,
  InsetPanel,
  Text,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useState } from "react"

const STRATEGY_ORDER: readonly GapSequenceStrategy[] = [
  "shell",
  "knuth",
  "hibbard",
  "ciura",
  "custom",
]

export function GapSequenceSelector({
  shellState,
  arrayLength,
  selectedVariant,
  customGaps,
  onSelectStrategy,
  onApplyCustomGaps,
}: {
  shellState: ShellSortState | null
  arrayLength: number
  selectedVariant: GapSequenceStrategy
  customGaps?: readonly number[]
  onSelectStrategy?: (strategy: GapSequenceStrategy, gaps?: number[]) => void
  onApplyCustomGaps?: (gaps: number[]) => void
}) {
  const [customDraft, setCustomDraft] = useState(() =>
    customGaps && customGaps.length > 0
      ? customGaps.join(", ")
      : generateGapSequence(arrayLength, "shell").join(", "),
  )
  const [customError, setCustomError] = useState<string | null>(null)

  const activeStrategy = selectedVariant ?? shellState?.strategy
  const activeGaps =
    shellState?.gapSequence ??
    generateGapSequence(arrayLength, activeStrategy, customGaps)
  const strategyInfo = GAP_STRATEGY_INFO[activeStrategy]
  const totalPasses = activeGaps.length
  const largestGap = activeGaps[0] ?? null
  const finalGap = activeGaps[activeGaps.length - 1] ?? null

  const handleApplyCustom = () => {
    const result = parseCustomGapSequence(customDraft, arrayLength)
    if (!result.ok) {
      setCustomError(result.error)
      return
    }
    setCustomError(null)
    if (onApplyCustomGaps) {
      onApplyCustomGaps(result.gaps)
    } else if (onSelectStrategy) {
      onSelectStrategy("custom", result.gaps)
    }
  }

  return (
    <section className="rabit-algo-card rabit-sort-stage" aria-label="Shell Sort setup">
      <div className="rabit-sort-stage-heading">
        <h3>Gap strategy</h3>
        <span>{totalPasses} {totalPasses === 1 ? "pass" : "passes"} · {largestGap ?? "—"} → {finalGap ?? "—"}</span>
      </div>

      {onSelectStrategy ? (
        <DropdownMenu
          trigger={
            <Button
              variant="outline"
              className="rabit-sort-menu-trigger"
              aria-label={`Gap strategy, ${strategyInfo.label}`}
              trailing={<Icon name="chevron" size={16} />}
            >
              {strategyInfo.label}
            </Button>
          }
          actions={STRATEGY_ORDER.map((id) => ({
            id,
            label: GAP_STRATEGY_INFO[id].label,
            checked: activeStrategy === id,
            onSelect: () => {
              setCustomError(null)
              if (id !== "custom") {
                onSelectStrategy(id)
                return
              }
              const parsed = parseCustomGapSequence(customDraft, arrayLength)
              const gaps = parsed.ok ? parsed.gaps : generateGapSequence(arrayLength, "shell")
              if (!parsed.ok) setCustomDraft(gaps.join(", "))
              onSelectStrategy(id, gaps)
            },
          }))}
        />
      ) : <strong>{strategyInfo.label}</strong>}

      {activeStrategy === "custom" && (onApplyCustomGaps || onSelectStrategy) && (
        <div className="rabit-sort-custom-fields">
          <div className="rabit-sort-input-action">
            <Input
              aria-label="Custom gap sequence"
              placeholder="e.g. 4, 2, 1"
              value={customDraft}
              onChange={(event) => {
                setCustomDraft(event.target.value)
                setCustomError(null)
              }}
            />
            <Button type="button" onClick={handleApplyCustom}>
              Apply custom gaps
            </Button>
          </div>
          {customError && (
            <InlineMessage variant="warning" role="alert">{customError}</InlineMessage>
          )}
          <Text variant="caption">
            Enter decreasing integers below {arrayLength}, ending in 1. Use 1 alone to run an insertion pass.
          </Text>
        </div>
      )}

      <InsetPanel className="rabit-shell-strategy-facts">
        <div>
          <span className="rabit-algo-kicker">Generated sequence</span>
          <code data-testid="shell-gap-sequence-display">[{activeGaps.join(", ")}]</code>
        </div>
        <div>
          <span className="rabit-algo-kicker">Formula</span>
          <span>{strategyInfo.formula}</span>
        </div>
        <div>
          <span className="rabit-algo-kicker">Complexity</span>
          <span>Worst: <strong>{strategyInfo.worstTime}</strong> · Avg: {strategyInfo.averageTime}</span>
        </div>
      </InsetPanel>
    </section>
  )
}
