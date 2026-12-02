"use client"

import {
  COMB_SHRINK_PRESETS,
  validateShrinkFactor,
} from "@rabit/algorithm-engine"
import {
  Button,
  DropdownMenu,
  InlineMessage,
  Input,
  Text,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useState } from "react"

export function ShrinkFactorSelector({
  shrinkFactor,
  onSelectShrinkFactor,
}: {
  shrinkFactor: number
  onSelectShrinkFactor?: (factor: number) => void
}) {
  const [customDraft, setCustomDraft] = useState(String(shrinkFactor))
  const [error, setError] = useState<string | null>(null)

  const handleApplyCustom = () => {
    const num = Number(customDraft.trim())
    const validation = validateShrinkFactor(num)
    if (!validation.ok) {
      setError(validation.error)
      return
    }
    setError(null)
    onSelectShrinkFactor?.(validation.factor)
  }

  return (
    <section className="rabit-algo-card rabit-sort-stage" aria-label="Comb Sort setup">
      <div className="rabit-sort-stage-heading">
        <h3>Shrink factor</h3>
        <span>k = {shrinkFactor} · Range 1.1–2.0</span>
      </div>
      {onSelectShrinkFactor && (
        <div className="rabit-sort-controls rabit-comb-controls">
          <div className="rabit-sort-control">
            <span>Preset</span>
            <DropdownMenu
              trigger={
                <Button
                  variant="outline"
                  className="rabit-sort-menu-trigger"
                  aria-label={`Shrink factor preset, ${shrinkFactor}`}
                  trailing={<Icon name="chevron" size={16} />}
                >
                  {COMB_SHRINK_PRESETS.find(({ factor }) => factor === shrinkFactor)?.label ?? "Custom"}
                </Button>
              }
              actions={COMB_SHRINK_PRESETS.map((preset) => ({
                id: preset.id,
                label: preset.label,
                checked: preset.factor === shrinkFactor,
                onSelect: () => {
                  setError(null)
                  setCustomDraft(String(preset.factor))
                  onSelectShrinkFactor(preset.factor)
                },
              }))}
            />
          </div>
          <div className="rabit-sort-control">
            <span>Custom factor</span>
            <div className="rabit-sort-input-action">
              <Input
                aria-label="Custom shrink factor"
                inputMode="decimal"
                placeholder="1.1–2.0"
                value={customDraft}
                onChange={(event) => {
                  setCustomDraft(event.target.value)
                  setError(null)
                }}
              />
              <Button type="button" variant="outline" onClick={handleApplyCustom}>
                Apply k
              </Button>
            </div>
          </div>
        </div>
      )}
      {error && <InlineMessage variant="warning" role="alert">{error}</InlineMessage>}
      <Text variant="caption" as="p" style={{ margin: 0 }}>
        A larger factor brings the gap down to 1 in fewer passes. The number of comparisons still depends on the input.
      </Text>
    </section>
  )
}
