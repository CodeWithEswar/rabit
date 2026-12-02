"use client"

import {
  AlertDialog,
  Button,
  IconButton,
  Input,
  SelectField,
  Switch,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useId, useState } from "react"
import {
  resolveTheme,
  themeColor,
  themePalette,
  generatePalette,
  paletteStyles,
  contrastPairs,
  contrast,
} from "@/lib/theme/resolver"
import { syntaxPalettes } from "@/lib/theme/presets"
import { keys, type RabitTheme, type ThemeColor } from "@/lib/theme/schema"
import { ColorEditor } from "./color-editor"
import { Palette } from "./palette"
import {
  fieldsFor,
  getProperty,
  editProperty,
  optionTitle,
  type Field,
} from "./metadata"
import { colorTokens, syntaxScopes, type Category } from "@/lib/theme/contract"

export type ChangeProperty = (
  path: string,
  value: unknown,
  coalesce?: boolean,
) => void

export function PropertyRow({
  field,
  draft,
  resolved,
  onChange,
}: {
  field: Field
  draft: RabitTheme
  resolved: RabitTheme
  onChange: ChangeProperty
}) {
  const id = useId()
  const [number, setNumber] = useState<string>()
  const saved = getProperty(draft, field.path)
  const inherited = getProperty(resolved, field.path)
  const value = inherited ?? field.fallback
  const reset =
    saved !== undefined ? () => onChange(field.path, undefined) : undefined
  if (field.kind === "color") {
    const key = field.path.startsWith("colors.")
      ? (field.path.slice(7) as ThemeColor)
      : undefined
    const pair =
      key &&
      contrastPairs.find(([, text, surface]) => text === key || surface === key)
    let contrastText: string | undefined
    if (pair) {
      const [label, text, surface, minimum] = pair
      const ratio = contrast(
        themeColor(draft, text),
        themeColor(draft, surface),
        themeColor(draft, "background"),
      )
      contrastText = `${label} · ${ratio.toFixed(2)} to 1 · ${ratio >= minimum ? "Pass" : "Needs contrast"}`
    }
    const current = field.path.startsWith("colors.")
      ? themeColor(draft, field.path.slice(7) as ThemeColor)
      : ((inherited ??
          (field.path.startsWith("syntax.")
            ? syntaxPalettes[resolved.syntaxPreset ?? "rabit"]?.[
                field.path.slice(7) as keyof typeof syntaxScopes
              ]
            : undefined) ??
          field.fallback) as string)
    return (
      <ColorEditor
        label={field.label}
        value={current}
        palette={themePalette(draft)}
        contrastText={contrastText}
        onChange={(color, coalesce) => onChange(field.path, color, coalesce)}
        onReset={reset}
      />
    )
  }
  return (
    <div className="studio-property">
      <label htmlFor={id}>{field.label}</label>
      <div className="studio-value-field">
        {field.kind === "switch" && (
          <Switch
            id={id}
            checked={value as boolean}
            onCheckedChange={(checked) => onChange(field.path, checked)}
          />
        )}
        {field.kind === "select" && (
          <SelectField
            id={id}
            label={field.label}
            value={value as string}
            valueLabel={optionTitle(value as string)}
            size="sm"
            options={field.choices.map((value) => ({
              value,
              label: optionTitle(value),
            }))}
            onValueChange={(value) => onChange(field.path, value)}
          />
        )}
        {field.kind === "number" && (
          <div className="studio-number-field">
            <Input
              id={id}
              type="number"
              min={field.min}
              max={field.max}
              step={field.step}
              value={number ?? Number(value)}
              onBlur={() => setNumber(undefined)}
              onChange={(event) => {
                const input = event.target.value
                setNumber(input)
                const numeric = event.target.valueAsNumber
                if (
                  Number.isFinite(numeric) &&
                  numeric >= field.min &&
                  numeric <= field.max
                )
                  onChange(field.path, numeric)
              }}
            />
            {field.unit && <small>{field.unit}</small>}
          </div>
        )}
        {reset && (
          <IconButton label={"Reset " + field.label} onClick={reset}>
            <Icon name="refresh" size={16} />
          </IconButton>
        )}
      </div>
    </div>
  )
}

export function PropertyFields({
  category,
  draft,
  onChange,
  onReplace,
}: {
  category: Category
  draft: RabitTheme
  onChange: ChangeProperty
  onReplace: (theme: RabitTheme) => void
}) {
  const fields = fieldsFor(category)
  const resolved = resolveTheme(draft)
  const modified = fields.some(
    (field) => getProperty(draft, field.path) !== undefined,
  )
  return (
    <>
      {category === "colors" && (
        <PaletteGenerator draft={draft} onReplace={onReplace} />
      )}
      <div className="studio-section-heading">
        <h3>Properties</h3>
        {modified && (
          <Button
            variant="ghost"
            size="xs"
            onClick={() =>
              onReplace(
                fields.reduce(
                  (result, { path }) => editProperty(result, path, undefined),
                  draft,
                ),
              )
            }
          >
            Reset category
          </Button>
        )}
      </div>
      <div className="studio-properties">
        {fields.map((field) => (
          <PropertyRow
            key={field.path}
            field={field}
            draft={draft}
            resolved={resolved}
            onChange={onChange}
          />
        ))}
      </div>
    </>
  )
}

function PaletteGenerator({
  draft,
  onReplace,
}: {
  draft: RabitTheme
  onReplace: (theme: RabitTheme) => void
}) {
  const [base, setBase] = useState("#7789c5")
  const [style, setStyle] =
    useState<(typeof paletteStyles)[number]>("Analogous")
  const palette = generatePalette(base, style, draft.appearance)
  return (
    <section className="studio-section">
      <div className="studio-section-heading">
        <h3>Generate a palette</h3>
      </div>
      <ColorEditor
        label="Source color"
        value={base}
        alpha={false}
        palette={themePalette(draft)}
        onChange={setBase}
      />
      <div className="studio-property">
        <span>Color relationship</span>
        <SelectField
          label="Color relationship"
          size="sm"
          value={style}
          valueLabel={style}
          options={paletteStyles.map((value) => ({ value, label: value }))}
          onValueChange={(value) => setStyle(value as typeof style)}
        />
      </div>
      <Palette
        colors={Object.values(palette)}
        label="Generated palette"
        roles={keys(palette).map((key) => colorTokens[key][0])}
      />
      <AlertDialog
        title="Apply generated palette?"
        description="This replaces the matching color properties in your draft. You can undo the change."
        confirmLabel="Apply palette"
        onConfirm={() =>
          onReplace({ ...draft, colors: { ...draft.colors, ...palette } })
        }
        trigger={
          <Button size="sm" variant="secondary">
            Apply palette
          </Button>
        }
      />
    </section>
  )
}

export function Accessibility({
  draft,
  onChange,
  onSafe,
}: {
  draft: RabitTheme
  onChange: ChangeProperty
  onSafe: () => void
}) {
  return (
    <>
      <div className="studio-section-heading">
        <h3>WCAG 2.2 AA contrast</h3>
        <Button size="xs" variant="secondary" onClick={onSafe}>
          Safe appearance
        </Button>
      </div>
      <ul className="studio-contrast">
        {contrastPairs.map(([label, fg, bg, min]) => {
          const ink = themeColor(draft, fg)
          const surface = themeColor(draft, bg)
          const canvas = themeColor(draft, "background")
          const ratio = contrast(ink, surface, canvas)
          const passes = ratio >= min
          const suggested =
            contrast("#ffffff", surface, canvas) >
            contrast("#000000", surface, canvas)
              ? "#ffffff"
              : "#000000"
          return (
            <li key={label}>
              <span
                className="studio-contrast-demo"
                style={{ background: surface, color: ink }}
              >
                Aa
              </span>
              <span>
                <strong>{label}</strong>
                <small>
                  {ratio.toFixed(2)} to 1 · {passes ? "Pass" : "Needs contrast"}
                </small>
              </span>
              {!passes && (
                <Button
                  size="xs"
                  variant="secondary"
                  onClick={() => onChange("colors." + fg, suggested)}
                >
                  Correct
                </Button>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}
