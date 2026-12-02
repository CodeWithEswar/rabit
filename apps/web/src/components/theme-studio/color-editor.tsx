"use client"

import Color from "colorjs.io"
import { Button, IconButton, Input, Popover, toast } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import {
  useId,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react"
import { normalizeColor } from "@/lib/theme/schema"

let recent: string[] = []
function remember(value: string) {
  recent = [value, ...recent.filter((color) => color !== value)].slice(0, 8)
}

type Channels = {
  hue: number
  saturation: number
  brightness: number
  opacity: number
}
const percent = (value: number) => Math.max(0, Math.min(100, value))

function ColorPicker({
  label,
  value,
  palette,
  contrastText,
  alpha,
  onChange,
  onClose,
}: {
  label: string
  value: string
  palette: readonly string[]
  contrastText?: string
  alpha: boolean
  onChange: (value: string, coalesce?: boolean) => void
  onClose: () => void
}) {
  const [selection, setSelection] = useState<{
    color: string
    channels: Channels
  }>()
  const drag = useRef({ active: false, changed: false })
  const color = new Color(value).to("hsv")
  const [hue, saturation, brightness] = color.coords
  const channels =
    selection?.color === value
      ? selection.channels
      : {
          hue: hue ?? selection?.channels.hue ?? 0,
          saturation: saturation ?? 0,
          brightness: brightness ?? 0,
          opacity: color.alpha * 100,
        }
  const EyeDropper = (
    window as Window & {
      EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> }
    }
  ).EyeDropper

  function begin() {
    drag.current = { active: true, changed: false }
  }
  function end() {
    drag.current.active = false
  }
  function chooseColor(raw: string) {
    const next = normalizeColor(raw)
    if (!next) return
    const picked = alpha ? next : next.slice(0, 7)
    if (picked !== value) onChange(picked)
    remember(picked)
  }
  function update(partial: Partial<Channels>) {
    const next = { ...channels, ...partial }
    const hex = new Color(
      "hsv",
      [next.hue, next.saturation, next.brightness],
      next.opacity / 100,
    )
      .to("srgb")
      .toString({ format: "hex", collapse: false })
    const normalized = normalizeColor(hex)
    if (!normalized) return
    const picked = alpha ? normalized : normalized.slice(0, 7)
    setSelection({ color: picked, channels: next })
    if (picked !== value) {
      onChange(picked, drag.current.active && drag.current.changed)
      drag.current.changed = true
    }
  }
  function pickPoint(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    update({
      saturation: percent((100 * (event.clientX - bounds.left)) / bounds.width),
      brightness: percent(
        (100 * (bounds.bottom - event.clientY)) / bounds.height,
      ),
    })
  }

  const swatches = [...new Set([...palette, ...recent])]
  return (
    <>
      <div className="studio-picker-heading">
        <div>
          <p className="studio-popover-title">{label}</p>
          {contrastText && <p className="studio-muted">{contrastText}</p>}
        </div>
        <IconButton
          label="Close color picker"
          tooltip={false}
          onClick={onClose}
        >
          <Icon name="close" size={16} />
        </IconButton>
      </div>
      <div
        className="studio-color-plane"
        aria-hidden="true"
        style={{ "--studio-picker-hue": channels.hue } as CSSProperties}
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary) return
          event.currentTarget.setPointerCapture(event.pointerId)
          begin()
          pickPoint(event)
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId))
            pickPoint(event)
        }}
        onLostPointerCapture={end}
      >
        <span
          className="studio-picker-point"
          style={{
            left: channels.saturation + "%",
            top: 100 - channels.brightness + "%",
            background: value.slice(0, 7),
          }}
        />
      </div>
      <div className="studio-picker-sliders">
        {(
          [
            { key: "hue", title: "Hue", max: 360 },
            ...(alpha
              ? [{ key: "opacity" as const, title: "Opacity", max: 100 }]
              : []),
            { key: "saturation", title: "Saturation", max: 100 },
            { key: "brightness", title: "Brightness", max: 100 },
          ] as const
        ).map(({ key, title, max }) => (
          <label className="studio-color-slider" data-channel={key} key={key}>
            <span>
              {title}
              <small>
                {Math.round(channels[key])}
                {key === "hue" ? "°" : "%"}
              </small>
            </span>
            <input
              type="range"
              aria-label={title}
              min={0}
              max={max}
              value={Math.round(channels[key])}
              style={
                { "--studio-picker-color": value.slice(0, 7) } as CSSProperties
              }
              onPointerDown={begin}
              onPointerUp={end}
              onPointerCancel={end}
              onBlur={end}
              onChange={(event) =>
                update({ [key]: event.currentTarget.valueAsNumber })
              }
            />
          </label>
        ))}
      </div>
      <div className="studio-picker-value">
        <span className="studio-picker-sample">
          <span style={{ background: value }} />
        </span>
        <code>{value}</code>
        <div className="studio-picker-tools">
          <IconButton
            label="Copy color"
            onClick={() =>
              void navigator.clipboard
                .writeText(value)
                .then(() => toast.success("Color copied"))
                .catch(() => toast.error("Clipboard unavailable"))
            }
          >
            <Icon name="copy" size={16} />
          </IconButton>
          <IconButton
            label="Paste color"
            onClick={() =>
              void navigator.clipboard
                .readText()
                .then((text) => {
                  if (normalizeColor(text)) chooseColor(text)
                  else toast.error("Clipboard has no supported color")
                })
                .catch(() => toast.error("Clipboard unavailable"))
            }
          >
            <Icon name="download" size={16} />
          </IconButton>
        </div>
      </div>
      <div className="studio-picker-palette">
        <p className="studio-muted">Palette and recent colors</p>
        <div className="studio-swatch-row">
          {swatches.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={"Use " + color}
              aria-pressed={color.toLowerCase() === value}
              title={color}
              onClick={() => chooseColor(color)}
            >
              <span style={{ background: color }} />
            </button>
          ))}
        </div>
        {EyeDropper && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              void new EyeDropper()
                .open()
                .then(({ sRGBHex }) => chooseColor(sRGBHex))
                .catch(() => {})
            }
          >
            Eyedropper
          </Button>
        )}
      </div>
    </>
  )
}

export function ColorEditor({
  label,
  value,
  palette,
  contrastText,
  alpha = true,
  onChange,
  onReset,
}: {
  label: string
  value: string
  palette: readonly string[]
  contrastText?: string
  alpha?: boolean
  onChange: (value: string, coalesce?: boolean) => void
  onReset?: () => void
}) {
  const id = useId()
  const [typed, setTyped] = useState<string>()
  const [open, setOpen] = useState(false)
  const input = typed ?? value
  const invalid = typed !== undefined && !normalizeColor(typed)

  return (
    <div className="studio-property">
      <label htmlFor={id}>{label}</label>
      <div>
        <div className="studio-color-field">
          <Popover
            open={open}
            onOpenChange={(next) => {
              setOpen(next)
              if (!next) remember(value)
            }}
            align="end"
            className="studio-color-popover"
            trigger={
              <IconButton
                label={"Pick " + label}
                variant="secondary"
                className="studio-swatch-button"
              >
                <span className="studio-color-dot">
                  <span style={{ background: value }} />
                </span>
              </IconButton>
            }
          >
            {open && (
              <ColorPicker
                label={label}
                value={value}
                palette={palette}
                contrastText={contrastText}
                alpha={alpha}
                onChange={onChange}
                onClose={() => {
                  remember(value)
                  setOpen(false)
                }}
              />
            )}
          </Popover>
          <Input
            id={id}
            className="studio-color-input"
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? id + "-error" : undefined}
            value={input}
            onChange={(event) => {
              const text = event.target.value
              setTyped(text)
              const color = normalizeColor(text)
              if (color) onChange(alpha ? color : color.slice(0, 7))
            }}
            onBlur={() => {
              if (!invalid) remember(value)
              setTyped(undefined)
            }}
          />
          {onReset && (
            <IconButton label={"Reset " + label} onClick={onReset}>
              <Icon name="refresh" size={16} />
            </IconButton>
          )}
        </div>
        {invalid && (
          <small id={id + "-error"} className="studio-error">
            Enter HEX, RGB, HSL, or OKLCH.
          </small>
        )}
      </div>
    </div>
  )
}
