"use client"

import { InsetPanel, SelectField } from "@rabit/ui"
import type { ReactNode } from "react"

type CostOption = { value: string; label: string }

type CostControl = {
  label: string
  value: string
  options: readonly CostOption[]
  onValueChange: (value: string) => void
}

type CostMetric = { label: string; value: string; description: string }

export function arraySizeOptions(initial: number, presets: readonly number[]) {
  return [...new Set([initial, ...presets])]
    .sort((a, b) => a - b)
    .map((size) => ({
      value: String(size),
      label: String(size),
    }))
}

export function arrayPositionOptions(
  last: number,
  middle: number,
  current: number,
) {
  const positions = new Map<number, string>()
  positions.set(current, `Index ${current}`)
  positions.set(middle, `Middle (${middle})`)
  positions.set(last, `End (${last})`)
  positions.set(0, "Beginning (0)")

  return [...positions]
    .sort(([left], [right]) => left - right)
    .map(([index, label]) => ({
      value: String(index),
      label,
    }))
}

export function ArrayCostExplorer({
  title,
  testId,
  controls,
  metrics,
  children,
}: {
  title: string
  testId: string
  controls: readonly CostControl[]
  metrics: readonly CostMetric[]
  children?: ReactNode
}) {
  return (
    <InsetPanel className="rabit-array-cost-explorer" data-testid={testId}>
      <strong>{title}</strong>
      <div className="rabit-array-cost-controls">
        {controls.map(({ label, value, options, onValueChange }) => (
          <div className="rabit-array-cost-field" key={label}>
            <span>{label}</span>
            <SelectField
              label={label}
              value={value}
              valueLabel={
                options.find((option) => option.value === value)?.label
              }
              options={options}
              onValueChange={onValueChange}
              size="sm"
            />
          </div>
        ))}
      </div>
      <ArrayCostReadout metrics={metrics} />
      {children}
    </InsetPanel>
  )
}

export function ArrayCostReadout({
  metrics,
}: {
  metrics: readonly CostMetric[]
}) {
  return (
    <div className="rabit-array-cost-summary">
      <dl className="rabit-array-cost-readout" aria-label="Operation cost">
        {metrics.map(({ label, value, description }) => (
          <div className="rabit-array-cost-metric" key={label}>
            <dt>{label}</dt>
            <dd>
              <strong>{value}</strong>
              <span>{description}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
