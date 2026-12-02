"use client"

import { languages } from "@rabit/content/languages"
import {
  resetReadingPreferences,
  setContentPreferences,
  setDocumentationPreferences,
  useContentPreferences,
} from "@rabit/content/preferences"
import {
  Button,
  IconButton,
  Label,
  Popover,
  SelectField,
  Switch,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useRef } from "react"

const readModes = [
  { value: "standard", label: "Standard" },
  { value: "wide", label: "Wide" },
  { value: "focus", label: "Focus" },
] as const
const languageOptions = [
  { value: "default", label: "Example default" },
  ...languages.map(({ id, name }) => ({ value: id, label: name })),
]

function preserveReadingPosition(update: () => void) {
  const headings = Array.from(
    document.querySelectorAll<HTMLElement>(".docs-prose :is(h2,h3,h4)"),
  )
  const anchor = headings
    .reverse()
    .find((heading) => heading.getBoundingClientRect().top <= 100)
  const position = anchor?.getBoundingClientRect().top
  update()
  if (!anchor || position === undefined) return
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (anchor.isConnected)
        window.scrollBy({
          top: anchor.getBoundingClientRect().top - position,
          behavior: "instant",
        })
    }),
  )
}

export function DocsPreferences() {
  const trigger = useRef<HTMLButtonElement>(null)
  const { width, wrap, numbers, language, documentation } =
    useContentPreferences()
  const mode = documentation.focus
    ? "focus"
    : width === "wide"
      ? "wide"
      : "standard"

  function changeMode(value: string) {
    preserveReadingPosition(() => {
      if (value === "focus") setDocumentationPreferences({ focus: true })
      else
        setContentPreferences({
          width: value === "wide" ? "wide" : "reading",
          documentation: { ...documentation, focus: false },
        })
    })
  }
  return (
    <div className="docs-preferences-controls">
      {documentation.focus && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            preserveReadingPosition(() =>
              setDocumentationPreferences({ focus: false }),
            )
            trigger.current?.focus({ preventScroll: true })
          }}
        >
          Exit focus
        </Button>
      )}
      <Popover
        align="end"
        className="docs-preferences"
        trigger={
          <IconButton
            ref={trigger}
            label="Reading preferences"
            tooltip={{
              label: "Reading preferences",
              description: `Reading mode: ${mode}`,
              side: "bottom",
            }}
            variant="secondary"
          >
            <Icon name="settings" size={18} />
          </IconButton>
        }
      >
        <div className="docs-preferences-title">
          <Icon name="settings" size={16} />
          <strong>Reading preferences</strong>
        </div>
        <fieldset className="docs-preference-group">
          <legend>Layout</legend>
          <div className="docs-preference-choice">
            <span>Reading mode</span>
            <SelectField
              label="Reading mode"
              options={readModes}
              value={mode}
              onValueChange={changeMode}
            />
          </div>
          <Label>
            Show sidebar
            <Switch
              checked={!documentation.sidebarHidden}
              onCheckedChange={(checked) =>
                setDocumentationPreferences({ sidebarHidden: !checked })
              }
            />
          </Label>
          <Label>
            Show page outline
            <Switch
              checked={!documentation.outlineHidden}
              onCheckedChange={(checked) =>
                setDocumentationPreferences({ outlineHidden: !checked })
              }
            />
          </Label>
        </fieldset>
        <fieldset className="docs-preference-group">
          <legend>Code</legend>
          <div className="docs-preference-choice">
            <span>Code language</span>
            <SelectField
              label="Preferred code language"
              options={languageOptions}
              value={
                languageOptions.some(({ value }) => value === language)
                  ? language
                  : "default"
              }
              onValueChange={(value) =>
                setContentPreferences({
                  language: value === "default" ? "" : value,
                })
              }
            />
          </div>
          <Label>
            Wrap code
            <Switch
              checked={wrap}
              onCheckedChange={(value) =>
                setContentPreferences({ wrap: value })
              }
            />
          </Label>
          <Label>
            Show line numbers
            <Switch
              checked={numbers}
              onCheckedChange={(value) =>
                setContentPreferences({ numbers: value })
              }
            />
          </Label>
        </fieldset>
        <Button
          size="sm"
          variant="secondary"
          leading={<Icon name="refresh" size={16} />}
          onClick={resetReadingPreferences}
        >
          Reset reading preferences
        </Button>
      </Popover>
    </div>
  )
}
