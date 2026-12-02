"use client"

import { SelectField } from "@rabit/ui"
import { useId, type ComponentProps } from "react"

export function PlaygroundSelect({
  label,
  id,
  options,
  ...props
}: ComponentProps<typeof SelectField>) {
  const generated = useId()
  const input = id ?? generated
  const selected = options.find((option) => option.value === props.value)
  return (
    <div className="dev-field">
      <label htmlFor={input}>{label}</label>
      <SelectField
        {...props}
        label={label}
        id={input}
        options={options}
        valueLabel={selected?.label}
      />
    </div>
  )
}
