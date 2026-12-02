"use client"

import { useMemo, useState } from "react"
import { Icon } from "../icons/icon"
import { cn } from "../lib/utils"
import { Popover } from "./overlays"
import { Button, IconButton } from "./primitives"

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const

export function toIsoDateString(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function parseIsoDateString(value?: string | Date | null): Date | null {
  if (!value) return null
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? null
      : new Date(value.getFullYear(), value.getMonth(), value.getDate())
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim())
  if (!match) return null
  const y = Number(match[1])
  const m = Number(match[2]) - 1
  const d = Number(match[3])
  const parsed = new Date(y, m, d)
  return parsed.getFullYear() === y &&
    parsed.getMonth() === m &&
    parsed.getDate() === d
    ? parsed
    : null
}

export function formatCalendarDisplay(value?: string | Date | null): string {
  const parsed = parseIsoDateString(value)
  if (!parsed) return ""
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

export interface CalendarProps {
  value?: string | Date | null
  onSelect?: (isoDate: string, date: Date) => void
  minDate?: string | Date | null
  maxDate?: string | Date | null
  disabled?: boolean
  className?: string
}

export function Calendar({
  value,
  onSelect,
  minDate,
  maxDate,
  disabled = false,
  className,
}: CalendarProps) {
  const selectedDate = useMemo(() => parseIsoDateString(value), [value])
  const today = useMemo(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), now.getDate())
  }, [])
  const minBound = useMemo(() => parseIsoDateString(minDate), [minDate])
  const maxBound = useMemo(() => parseIsoDateString(maxDate), [maxDate])

  const initialAnchor = selectedDate ?? today
  const [viewYear, setViewYear] = useState(initialAnchor.getFullYear())
  const [viewMonth, setViewMonth] = useState(initialAnchor.getMonth())

  const gridDays = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1)
    const startWeekday = firstOfMonth.getDay()
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7
    const cells: { date: Date; outside: boolean }[] = []

    for (let i = 0; i < totalCells; i++) {
      const dayNum = i - startWeekday + 1
      const cellDate = new Date(viewYear, viewMonth, dayNum)
      const outside = cellDate.getMonth() !== viewMonth
      cells.push({ date: cellDate, outside })
    }
    return cells
  }, [viewYear, viewMonth])

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1)
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth())
  }

  const todayIso = toIsoDateString(today)
  const selectedIso = selectedDate ? toIsoDateString(selectedDate) : null

  return (
    <div
      className={cn("ui-calendar", className)}
      role="group"
      aria-label={`${MONTH_NAMES[viewMonth]} ${viewYear} calendar`}
    >
      <div className="ui-calendar-header">
        <IconButton
          label="Previous month"
          tooltip={false}
          disabled={disabled}
          onClick={() => shiftMonth(-1)}
        >
          <Icon name="arrow-left" size={16} />
        </IconButton>

        <span className="ui-calendar-title">
          {MONTH_NAMES[viewMonth]} {viewYear}
        </span>

        <IconButton
          label="Next month"
          tooltip={false}
          disabled={disabled}
          onClick={() => shiftMonth(1)}
        >
          <Icon name="arrow" size={16} />
        </IconButton>
      </div>

      <div className="ui-calendar-weekdays" aria-hidden="true">
        {WEEKDAYS.map((day) => (
          <span key={day} className="ui-calendar-weekday">
            {day}
          </span>
        ))}
      </div>

      <div className="ui-calendar-grid">
        {gridDays.map(({ date, outside }) => {
          const iso = toIsoDateString(date)
          const isSelected = selectedIso === iso
          const isToday = todayIso === iso
          const isOutOfBounds =
            (minBound !== null && date < minBound) ||
            (maxBound !== null && date > maxBound)
          return (
            <button
              key={iso}
              type="button"
              disabled={disabled || isOutOfBounds}
              className="ui-calendar-day"
              data-selected={isSelected || undefined}
              data-today={isToday || undefined}
              data-outside={outside || undefined}
              aria-pressed={isSelected}
              aria-label={date.toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
              onClick={() => {
                if (outside) {
                  setViewYear(date.getFullYear())
                  setViewMonth(date.getMonth())
                }
                onSelect?.(iso, date)
              }}
            >
              {date.getDate()}
            </button>
          )
        })}
      </div>

      <div className="ui-calendar-footer">
        <Button
          size="sm"
          variant="ghost"
          disabled={disabled}
          onClick={() => {
            setViewYear(today.getFullYear())
            setViewMonth(today.getMonth())
            onSelect?.(todayIso, today)
          }}
        >
          Today
        </Button>
      </div>
    </div>
  )
}

export interface DatePickerFieldProps {
  id?: string
  label: string
  value: string
  onValueChange: (isoDate: string) => void
  placeholder?: string
  minDate?: string | Date | null
  maxDate?: string | Date | null
  disabled?: boolean
  className?: string
  align?: "start" | "center" | "end"
}

export function DatePickerField({
  id,
  label,
  value,
  onValueChange,
  placeholder = "Select date",
  minDate,
  maxDate,
  disabled = false,
  className,
  align = "start",
}: DatePickerFieldProps) {
  const [open, setOpen] = useState(false)
  const display = formatCalendarDisplay(value)

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      align={align}
      className="ui-calendar-popover"
      trigger={
        <Button
          id={id}
          variant="outline"
          disabled={disabled}
          aria-label={display ? `${label}: ${display}` : label}
          className={cn("ui-select-trigger ui-date-trigger", className)}
          leading={<Icon name="calendar" size={16} />}
          trailing={<Icon name="chevron" size={16} />}
        >
          <span className="ui-select-label">{display || placeholder}</span>
        </Button>
      }
    >
      <Calendar
        value={value}
        minDate={minDate}
        maxDate={maxDate}
        disabled={disabled}
        onSelect={(iso) => {
          onValueChange(iso)
          setOpen(false)
        }}
      />
    </Popover>
  )
}
