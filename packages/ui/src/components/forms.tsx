"use client"

import { Command } from "cmdk"
import { OTPInput as OTP, OTPInputContext, type OTPInputProps } from "input-otp"
import {
  Checkbox as Check,
  Label as RadixLabel,
  Popover,
  RadioGroup as Radio,
  Select as RadixSelect,
  Slider as RadixSlider,
  Switch as RadixSwitch,
} from "radix-ui"
import {
  useContext,
  useId,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react"
import { Icon } from "../icons/icon"
import { cn } from "../lib/utils"
import { Button, DisclosureIcon, IconButton } from "./primitives"

type InputProps = ComponentProps<"input">
export function Input({ className, ...props }: InputProps) {
  return <input {...props} className={cn("ui-input", className)} />
}

export function InputGroup({
  leading,
  trailing,
  children,
  className,
  ...props
}: ComponentProps<"div"> & { leading?: ReactNode; trailing?: ReactNode }) {
  return (
    <div {...props} className={cn("ui-input-group", className)}>
      {leading}
      {children}
      {trailing}
    </div>
  )
}

export function SearchInput({
  shortcut,
  ...props
}: Omit<InputProps, "type"> & { shortcut?: string }) {
  return (
    <InputGroup
      leading={<Icon name="search" size={16} />}
      trailing={shortcut && <kbd className="ui-kbd">{shortcut}</kbd>}
    >
      <Input {...props} type="search" />
    </InputGroup>
  )
}

export function PasswordInput({
  disabled,
  ...props
}: Omit<InputProps, "type">) {
  const [visible, setVisible] = useState(false)
  return (
    <InputGroup
      trailing={
        <IconButton
          disabled={disabled}
          label={visible ? "Hide password" : "Show password"}
          onClick={() => setVisible(!visible)}
          aria-pressed={visible}
        >
          <Icon name={visible ? "eye-off" : "eye"} size={16} />
        </IconButton>
      }
    >
      <Input
        {...props}
        disabled={disabled}
        type={visible ? "text" : "password"}
      />
    </InputGroup>
  )
}

export function NumberInput(props: Omit<InputProps, "type">) {
  return <Input {...props} type="number" />
}

export function Textarea({
  className,
  showCount,
  maxLength,
  value,
  defaultValue,
  onChange,
  ...props
}: ComponentProps<"textarea"> & { showCount?: boolean }) {
  const countId = useId()
  const [internalCount, setInternalCount] = useState(
    String(defaultValue ?? "").length,
  )
  const count = value === undefined ? internalCount : String(value).length
  const hasCount = showCount && maxLength !== undefined
  const describedBy = [props["aria-describedby"], hasCount && countId]
    .filter(Boolean)
    .join(" ")
  const field = (
    <textarea
      {...props}
      value={value}
      defaultValue={defaultValue}
      maxLength={maxLength}
      aria-describedby={describedBy || undefined}
      className={cn("ui-input ui-textarea", className)}
      onChange={(event) => {
        if (hasCount && value === undefined)
          setInternalCount(event.currentTarget.value.length)
        onChange?.(event)
      }}
    />
  )
  return hasCount ? (
    <div className="ui-textarea-field">
      {field}
      <span id={countId} className="ui-field-description ui-character-count">
        {count} / {maxLength} characters
      </span>
    </div>
  ) : (
    field
  )
}

export function Label({
  className,
  ...props
}: ComponentProps<typeof RadixLabel.Root>) {
  return <RadixLabel.Root {...props} className={cn("ui-label", className)} />
}

export function Checkbox({
  className,
  ...props
}: ComponentProps<typeof Check.Root>) {
  return (
    <Check.Root {...props} className={cn("ui-checkbox", className)}>
      <Check.Indicator>
        {props.checked === "indeterminate" ? (
          "−"
        ) : (
          <Icon name="check" size={12} />
        )}
      </Check.Indicator>
    </Check.Root>
  )
}

export interface Choice {
  value: string
  label: string
  disabled?: boolean
  description?: string
}

export function RadioGroup({
  options,
  className,
  ...props
}: ComponentProps<typeof Radio.Root> & { options: readonly Choice[] }) {
  const id = useId()
  return (
    <Radio.Root {...props} className={cn("ui-choice-group", className)}>
      {options.map((option, index) => (
        <label
          className="ui-choice"
          key={option.value}
          htmlFor={`${id}-${index}`}
        >
          <Radio.Item
            id={`${id}-${index}`}
            className="ui-radio"
            value={option.value}
            disabled={option.disabled}
          >
            <Radio.Indicator className="ui-radio-dot" />
          </Radio.Item>
          {option.label}
        </label>
      ))}
    </Radio.Root>
  )
}

export function Switch({
  className,
  ...props
}: ComponentProps<typeof RadixSwitch.Root>) {
  return (
    <RadixSwitch.Root {...props} className={cn("ui-switch", className)}>
      <RadixSwitch.Thumb className="ui-switch-thumb" />
    </RadixSwitch.Root>
  )
}

export const Select = RadixSelect.Root
export type SelectProps = ComponentProps<typeof Select>
export function SelectValue(props: ComponentProps<typeof RadixSelect.Value>) {
  return <RadixSelect.Value {...props} data-slot="select-value" />
}
export const SelectGroup = RadixSelect.Group
export type ControlSize = "sm" | "md" | "lg"
export function SelectTrigger({
  children,
  className,
  size = "md",
  ...props
}: ComponentProps<typeof RadixSelect.Trigger> & { size?: ControlSize }) {
  return (
    <RadixSelect.Trigger
      {...props}
      className={cn("ui-select-trigger", className)}
      data-control-size={size}
    >
      {children}
      <RadixSelect.Icon>
        <DisclosureIcon />
      </RadixSelect.Icon>
    </RadixSelect.Trigger>
  )
}

export function SelectContent({
  children,
  className,
  ...props
}: ComponentProps<typeof RadixSelect.Content>) {
  return (
    <RadixSelect.Portal>
      <RadixSelect.Content
        position="popper"
        sideOffset={6}
        collisionPadding={12}
        {...props}
        className={cn("ui-floating ui-select-content", className)}
      >
        <RadixSelect.ScrollUpButton className="ui-select-scroll">
          <DisclosureIcon />
        </RadixSelect.ScrollUpButton>
        <RadixSelect.Viewport className="ui-select-viewport">
          {children}
        </RadixSelect.Viewport>
        <RadixSelect.ScrollDownButton className="ui-select-scroll">
          <DisclosureIcon />
        </RadixSelect.ScrollDownButton>
      </RadixSelect.Content>
    </RadixSelect.Portal>
  )
}

export function SelectItem({
  children,
  className,
  ...props
}: ComponentProps<typeof RadixSelect.Item>) {
  return (
    <RadixSelect.Item
      {...props}
      className={cn("ui-menu-item ui-select-item", className)}
    >
      <RadixSelect.ItemText>{children}</RadixSelect.ItemText>
      <RadixSelect.ItemIndicator className="ui-item-check">
        <Icon name="check" size={16} />
      </RadixSelect.ItemIndicator>
    </RadixSelect.Item>
  )
}

export function SelectLabel({
  className,
  ...props
}: ComponentProps<typeof RadixSelect.Label>) {
  return (
    <RadixSelect.Label {...props} className={cn("ui-menu-label", className)} />
  )
}

export function SelectField({
  options,
  label,
  id,
  placeholder = "Select an option",
  valueLabel,
  className,
  invalid,
  describedBy,
  size,
  ...props
}: SelectProps & {
  options: readonly Choice[]
  label: string
  id?: string
  placeholder?: string
  valueLabel?: string
  className?: string
  invalid?: boolean
  describedBy?: string
  size?: ControlSize
}) {
  return (
    <Select {...props}>
      <SelectTrigger
        id={id}
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={className}
        size={size}
      >
        <SelectValue placeholder={placeholder}>{valueLabel}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            disabled={option.disabled}
            textValue={option.label}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function NativeSelect({
  className,
  children,
  ...props
}: ComponentProps<"select">) {
  return (
    <span className={cn("ui-native-select", className)}>
      <select {...props} className="ui-input">
        {children}
      </select>
      <DisclosureIcon />
    </span>
  )
}

interface ChoicePickerProps {
  id?: string
  label: string
  options: readonly Choice[]
  placeholder?: string
  searchPlaceholder?: string
  allowCustomValue?: boolean
  clearable?: boolean
  disabled?: boolean
  invalid?: boolean
  describedBy?: string
  className?: string
  size?: ControlSize
  leading?: ReactNode
}

function ChoicePicker({
  id,
  label,
  options,
  placeholder = "Choose an option",
  searchPlaceholder = "Filter options…",
  allowCustomValue = false,
  clearable = false,
  disabled,
  invalid,
  describedBy,
  className,
  size = "md",
  leading,
  selected,
  choose,
  onClear,
  multiple,
}: ChoicePickerProps & {
  selected: readonly string[]
  choose: (value: string) => void
  onClear?: () => void
  multiple?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const matchedLabel = options.find(
    (option) => option.value === selected[0],
  )?.label
  const display =
    selected.length > 1
      ? `${selected.length} selected`
      : (matchedLabel ?? (selected[0] || undefined))

  const trimmedQuery = query.trim()
  const hasExactMatch =
    trimmedQuery.length > 0 &&
    options.some(
      (option) =>
        option.value.toLowerCase() === trimmedQuery.toLowerCase() ||
        option.label.toLowerCase() === trimmedQuery.toLowerCase(),
    )

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    if (!nextOpen) setQuery("")
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger asChild>
        <Button
          id={id}
          variant="outline"
          disabled={disabled}
          aria-label={display ? `${label}: ${display}` : label}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cn("ui-select-trigger", className)}
          data-control-size={size}
          leading={leading}
          trailing={<DisclosureIcon />}
        >
          <span className="ui-select-label">{display ?? placeholder}</span>
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          aria-label={label}
          className="ui-floating ui-combobox"
          sideOffset={6}
          collisionPadding={12}
          align="start"
        >
          <Command label={label}>
            <div className="ui-command-field">
              <Icon name="search" size={16} />
              <Command.Input
                className="ui-command-input"
                placeholder={searchPlaceholder}
                value={query}
                onValueChange={setQuery}
              />
            </div>
            <Command.List className="ui-command-list">
              <Command.Empty className="ui-command-empty">
                No matching options.
              </Command.Empty>
              {clearable && selected.length > 0 && onClear && (
                <Command.Item
                  key="__rabit_clear_selection__"
                  value="__rabit_clear_selection__"
                  keywords={["clear", "none", "reset"]}
                  className="ui-menu-item"
                  onSelect={() => {
                    onClear()
                    handleOpenChange(false)
                  }}
                >
                  <span>
                    Clear selection
                    <small>Reset to unset</small>
                  </span>
                </Command.Item>
              )}
              {options.map((option) => (
                <Command.Item
                  key={option.value}
                  value={option.value}
                  keywords={[option.label, option.value, option.description ?? ""]}
                  className="ui-menu-item"
                  disabled={option.disabled}
                  onSelect={() => {
                    choose(option.value)
                    if (!multiple) handleOpenChange(false)
                  }}
                >
                  <span>
                    {option.label}
                    {option.description && <small>{option.description}</small>}
                  </span>
                  {selected.includes(option.value) && (
                    <span className="ui-item-check">
                      <Icon name="check" size={16} />
                      <span className="sr-only">Selected</span>
                    </span>
                  )}
                </Command.Item>
              ))}
              {allowCustomValue && trimmedQuery.length > 0 && !hasExactMatch && (
                <Command.Item
                  key={`__custom__:${trimmedQuery}`}
                  value={`__custom__:${trimmedQuery}`}
                  keywords={[trimmedQuery]}
                  className="ui-menu-item"
                  onSelect={() => {
                    choose(trimmedQuery)
                    if (!multiple) handleOpenChange(false)
                  }}
                >
                  <span>
                    Use &ldquo;{trimmedQuery}&rdquo;
                    <small>Custom value</small>
                  </span>
                </Command.Item>
              )}
            </Command.List>
          </Command>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

export function Combobox({
  value,
  defaultValue,
  onValueChange,
  onClear,
  ...props
}: ChoicePickerProps & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onClear?: () => void
}) {
  const [internal, setInternal] = useState(defaultValue)
  const current = value ?? internal
  return (
    <ChoicePicker
      {...props}
      selected={current ? [current] : []}
      choose={(next) => {
        setInternal(next)
        onValueChange?.(next)
      }}
      onClear={() => {
        setInternal(undefined)
        onClear?.()
      }}
    />
  )
}

export function MultiSelect({
  value,
  defaultValue = [],
  onValueChange,
  ...props
}: ChoicePickerProps & {
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (value: string[]) => void
}) {
  const [internal, setInternal] = useState(defaultValue)
  const current = value ?? internal
  return (
    <ChoicePicker
      {...props}
      multiple
      selected={current}
      choose={(choice) => {
        const next = current.includes(choice)
          ? current.filter((value) => value !== choice)
          : [...current, choice]
        setInternal(next)
        onValueChange?.(next)
      }}
    />
  )
}

export function Slider({
  label,
  value,
  defaultValue = [0],
  className,
  ...props
}: ComponentProps<typeof RadixSlider.Root> & { label: string }) {
  return (
    <RadixSlider.Root
      {...props}
      value={value}
      defaultValue={defaultValue}
      className={cn("ui-slider", className)}
    >
      <RadixSlider.Track className="ui-slider-track">
        <RadixSlider.Range className="ui-slider-range" />
      </RadixSlider.Track>
      {(value ?? defaultValue).map((_, index, values) => (
        <RadixSlider.Thumb
          key={index}
          className="ui-slider-thumb"
          aria-label={values.length === 1 ? label : `${label} ${index + 1}`}
        />
      ))}
    </RadixSlider.Root>
  )
}

function OTPSlots() {
  const { slots } = useContext(OTPInputContext)
  return slots.map((slot, index) => (
    <span
      className="ui-otp-slot"
      data-active={slot.isActive || undefined}
      data-filled={slot.char ? "true" : undefined}
      key={index}
      aria-hidden="true"
    >
      {slot.char || "·"}
    </span>
  ))
}

export function OTPInput({
  maxLength = 6,
  containerClassName,
  ...props
}: Partial<Omit<OTPInputProps, "render" | "children">>) {
  return (
    <OTP
      inputMode="numeric"
      pattern="[0-9]*"
      {...props}
      maxLength={maxLength}
      containerClassName={cn("ui-otp", containerClassName)}
    >
      <OTPSlots />
    </OTP>
  )
}

export function FieldDescription({ className, ...props }: ComponentProps<"p">) {
  return <p {...props} className={cn("ui-field-description", className)} />
}
export function FieldError({ className, ...props }: ComponentProps<"p">) {
  return <p {...props} className={cn("ui-field-error", className)} />
}

export function FormField({
  id,
  label,
  labelHelp,
  description,
  error,
  required,
  children,
}: {
  id: string
  label: string
  labelHelp?: ReactNode
  description?: string
  error?: string
  required?: boolean
  children: (props: {
    id: string
    required?: boolean
    "aria-invalid"?: boolean
    "aria-describedby"?: string
  }) => ReactNode
}) {
  const descriptions = [
    description && `${id}-description`,
    error && `${id}-error`,
  ]
    .filter(Boolean)
    .join(" ")
  return (
    <div className="ui-form-field">
      <div className="ui-form-field-head">
        <Label htmlFor={id}>
          {label}
          {required && <span aria-hidden="true"> *</span>}
        </Label>
        {labelHelp}
      </div>
      {children({
        id,
        required,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": descriptions || undefined,
      })}
      {description && (
        <FieldDescription id={`${id}-description`}>
          {description}
        </FieldDescription>
      )}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  )
}
