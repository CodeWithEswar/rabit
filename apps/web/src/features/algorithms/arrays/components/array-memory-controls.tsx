"use client"

import {
  SIMULATED_ELEMENT_SIZES,
  type SimulatedElementSize,
} from "@rabit/algorithm-engine"
import { Button, Input, SelectField } from "@rabit/ui"

type AddressFormat = "decimal" | "hex"

const elementSizes = SIMULATED_ELEMENT_SIZES.map((size) => ({
  value: String(size),
  label: `${size} byte${size === 1 ? "" : "s"}`,
}))

export function ArrayMemoryControls({
  baseAddress,
  elementSize,
  addressFormat,
  onBaseAddressChange,
  onElementSizeChange,
  onAddressFormatChange,
}: {
  baseAddress: number
  elementSize: SimulatedElementSize
  addressFormat: AddressFormat
  onBaseAddressChange: (value: number) => void
  onElementSizeChange: (value: SimulatedElementSize) => void
  onAddressFormatChange: (value: AddressFormat) => void
}) {
  return (
    <div
      className="rabit-memory-config-bar"
      data-testid="simulated-memory-controls"
    >
      <label className="rabit-memory-config-field">
        <span>Base address B</span>
        <Input
          type="number"
          value={String(baseAddress)}
          min={0}
          max={1048576}
          step={4}
          onChange={(event) => {
            const value = Number(event.target.value)
            if (Number.isFinite(value) && value >= 0)
              onBaseAddressChange(Math.trunc(value))
          }}
          aria-label="Simulated base address"
        />
      </label>
      <div className="rabit-memory-config-field">
        <span>Element size w</span>
        <SelectField
          label="Simulated element size"
          value={String(elementSize)}
          valueLabel={
            elementSizes.find(({ value }) => value === String(elementSize))
              ?.label
          }
          onValueChange={(value) => {
            const size = Number(value) as SimulatedElementSize
            if (SIMULATED_ELEMENT_SIZES.includes(size))
              onElementSizeChange(size)
          }}
          options={elementSizes}
        />
      </div>
      <div className="rabit-memory-config-field rabit-array-format">
        <span>Format</span>
        <div
          className="rabit-array-format-buttons"
          role="group"
          aria-label="Address format"
        >
          {(["decimal", "hex"] as const).map((format) => (
            <Button
              key={format}
              size="xs"
              variant={addressFormat === format ? "primary" : "outline"}
              aria-pressed={addressFormat === format}
              onClick={() => onAddressFormatChange(format)}
            >
              {format === "decimal" ? "Decimal" : "Hex"}
            </Button>
          ))}
        </div>
      </div>
      <div className="rabit-memory-formula-chip">
        <code>
          Address(A[i]) = {baseAddress} + i × {elementSize}
        </code>
      </div>
    </div>
  )
}
