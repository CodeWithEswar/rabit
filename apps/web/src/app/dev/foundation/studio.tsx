"use client"

import { copyText } from "@rabit/foundation/browser"
import { commandRegistry } from "@rabit/foundation/commands"
import { CommandPalette, notify } from "@rabit/foundation/interactions"
import { Button, Sheet, Input, SelectField } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { fonts } from "@/lib/theme/fonts"
import { builtInThemes } from "@/lib/theme/presets"
import { useThemeStudio } from "@/lib/theme/store"
import {
  initialPreview,
  panels,
  updatePreferences,
  useStudioPreferences,
  useStudioMounted,
  type PreviewConfig,
  type StudioPanel,
} from "./studio-state"

const viewports = [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920].map(
  (width) => ({
    value: String(width),
    label: width + " px",
  }),
)
const panelOptions = panels.map(([value, label]) => ({ value, label }))
const variantOptions = ["flat", "raised", "inset", "framed", "elevated"].map(
  (value) => ({
    value,
    label: value[0]!.toUpperCase() + value.slice(1),
  }),
)
const actionSizes = [
  { value: "sm", label: "Small" },
  { value: "md", label: "Medium" },
  { value: "lg", label: "Large" },
] as const
const actionStates = [
  { value: "ready", label: "Ready" },
  { value: "disabled", label: "Disabled" },
  { value: "loading", label: "Loading" },
  { value: "error", label: "Error" },
] as const
const densityOptions = [
  { value: "comfortable", label: "Comfortable" },
  { value: "compact", label: "Compact" },
  { value: "spacious", label: "Spacious" },
] as const
const usage: Record<StudioPanel, string> = {
  overview:
    'import { Surface, Button } from "@rabit/ui"\nimport { createApiClient } from "@rabit/foundation/api"\nimport { versionedStore } from "@rabit/foundation/storage"',
  surfaces:
    'import { Surface } from "@rabit/ui"\n\n<Surface variant="raised" depth="subtle">\n  Theme-aware content\n</Surface>',
  forms:
    'import { BoundField, useRabitForm } from "@rabit/foundation/forms"\nimport { advanceWorkflow } from "@rabit/foundation/workflow"\n\nconst form = useRabitForm(schema, { defaultValues })\n\n<BoundField form={form} name="title" label="Title" required>\n  {(field, a11y) => <Input {...field} {...a11y} />}\n</BoundField>',
  tables:
    'import { DataTable } from "@rabit/foundation/table"\n\n<DataTable title="Assets" data={assets} columns={columns}\n  rowId={(asset) => asset.id}\n  server={{ rowCount, state, onChange: setState }}\n/>',
  collections:
    'import { CollectionSearch } from "@rabit/foundation/table"\n\n<CollectionSearch query={query} onQueryChange={setQuery}\n  view={view} onViewChange={setView} />',
  files:
    'import { FilePicker } from "@rabit/foundation/file-picker"\n\n<FilePicker rules={{ extensions: [".json"], maxFiles: 1,\n  maxFileBytes: 192_000, maxBatchBytes: 192_000 }}\n  files={files} onSelect={setFiles} />',
  feedback:
    'import { notify, useConfirmation } from "@rabit/foundation/interactions"\n\nconst { confirm, dialog } = useConfirmation()\n// Render dialog beside your controls.\nif (await confirm({ title: "Clear draft?", description: "This clears local fields." })) {\n  clearDraft()\n  notify({ id: "draft", title: "Draft cleared", status: "success" })\n}',
  storage:
    'import { browserStorage, versionedStore } from "@rabit/foundation/storage"\n\nconst store = versionedStore({\n  storage: browserStorage(), key: "rabit-panel-preferences",\n  version: 1, schema, defaults,\n})\nconst { value, status } = store.read()',
}

function LivePreview({
  panel,
  width,
  config,
}: {
  panel: StudioPanel
  width: number
  config: PreviewConfig
}) {
  const wrapper = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const [availableWidth, setAvailableWidth] = useState(0)
  const [ready, setReady] = useState<StudioPanel>()
  const scale =
    width && availableWidth ? Math.min(1, availableWidth / width) : 1
  const publish = useCallback(() => {
    frame.current?.contentWindow?.postMessage(
      { type: "rabit-foundation-config", config },
      window.location.origin,
    )
  }, [config])

  useEffect(() => {
    const container = wrapper.current
    if (!container) return
    const observe = new ResizeObserver(([entry]) =>
      setAvailableWidth(entry?.contentRect.width ?? container.clientWidth),
    )
    observe.observe(container)
    return () => observe.disconnect()
  }, [])
  useEffect(() => {
    function readyMessage(event: MessageEvent) {
      if (
        event.source === frame.current?.contentWindow &&
        event.origin === window.location.origin &&
        event.data === "rabit-foundation-ready"
      ) {
        setReady(panel)
        publish()
      }
    }
    window.addEventListener("message", readyMessage)
    publish()
    return () => window.removeEventListener("message", readyMessage)
  }, [panel, publish])

  return (
    <div
      className="foundation-viewport"
      ref={wrapper}
      aria-busy={ready !== panel}
    >
      <div
        className="foundation-viewport-screen"
        style={{ width: width ? width * scale : "100%" }}
      >
        <iframe
          ref={frame}
          onLoad={publish}
          title="Foundation preview"
          src={`/dev/foundation/preview?panel=${panel}`}
          style={{
            width: width || "100%",
            height: `${100 / scale}%`,
            transform: `scale(${scale})`,
          }}
        />
      </div>
    </div>
  )
}

export function FoundationStudio() {
  const mounted = useStudioMounted()
  const [panel, setPanel] = useState<StudioPanel>("overview")
  const [tab, setTab] = useState<"preview" | "usage">("preview")
  const [width, setWidth] = useState(0)
  const [inspector, setInspector] = useState(false)
  const [settings, setSettings] = useState(initialPreview)
  const preference = useStudioPreferences()
  const library = useThemeStudio((state) => state.library)
  const router = useRouter()
  const session = useMemo(() => ({ scope: "foundation" }), [])
  const commands = useMemo(
    () =>
      commandRegistry([
        {
          id: "foundation.theme",
          title: "Open Theme Studio",
          category: "Appearance",
          execute: () => router.push("/settings/appearance"),
        },
        {
          id: "foundation.documentation",
          title: "Open documentation",
          category: "Navigate",
          execute: () => router.push("/docs"),
        },
        {
          id: "foundation.forms",
          title: "Open form workflows",
          category: "Navigate",
          execute: () => {
            setTab("preview")
            setPanel("forms")
          },
        },
        {
          id: "foundation.assets",
          title: "Open the asset registry",
          category: "Navigate",
          shortcut: { key: "c", alt: true, shift: true },
          execute: () => {
            setTab("preview")
            setPanel("tables")
          },
        },
      ]),
    [router],
  )
  const recordCommand = useCallback((id: string) => {
    updatePreferences((current) => ({
      ...current,
      recent: [id, ...current.recent.filter((item) => item !== id)].slice(0, 8),
    }))
  }, [])
  const config = useMemo(
    () => ({ ...settings, density: preference.value.density }),
    [settings, preference.value.density],
  )
  const selected = panels.find(([id]) => id === panel)!
  const themeOptions = [
    { value: "__active", label: "Active theme" },
    ...[...builtInThemes, ...library.themes].map(({ id, name }) => ({
      value: id,
      label: name,
    })),
  ]
  const fontOptions = [
    { value: "__active", label: "Theme default" },
    ...fonts.map(({ id, name }) => ({ value: id, label: name })),
  ]
  function choose<T extends keyof PreviewConfig>(
    key: T,
    value: PreviewConfig[T],
  ) {
    setSettings((current) => ({ ...current, [key]: value }))
  }
  const controls = (
    <div className="foundation-inspector-fields">
      <label>
        Preview viewport
        <SelectField
          label="Preview viewport"
          options={[{ value: "0", label: "Fit preview" }, ...viewports]}
          value={String(width)}
          valueLabel={width ? width + " px" : "Fit preview"}
          onValueChange={(value) => setWidth(Number(value))}
        />
      </label>
      <label>
        Theme
        <SelectField
          label="Preview theme"
          options={themeOptions}
          value={settings.theme || "__active"}
          valueLabel={
            themeOptions.find(({ value }) => value === settings.theme)?.label ??
            "Active theme"
          }
          onValueChange={(value) =>
            choose("theme", value === "__active" ? "" : value)
          }
        />
      </label>
      <label>
        Interface font
        <SelectField
          label="Interface font"
          options={fontOptions}
          value={settings.font || "__active"}
          valueLabel={
            fontOptions.find(({ value }) => value === settings.font)?.label ??
            "Theme default"
          }
          onValueChange={(value) =>
            choose("font", value === "__active" ? "" : value)
          }
        />
      </label>
      <label>
        Density
        <SelectField
          label="Preview density"
          options={densityOptions}
          value={config.density}
          valueLabel={
            densityOptions.find(({ value }) => value === config.density)?.label
          }
          onValueChange={(value) =>
            updatePreferences((current) => ({
              ...current,
              density:
                densityOptions.find((option) => option.value === value)
                  ?.value ?? current.density,
            }))
          }
        />
      </label>
      <label>
        Corner radius
        <Input
          type="number"
          min={0}
          max={24}
          placeholder="Theme default"
          value={settings.radius ?? ""}
          onChange={(event) => {
            const raw = event.target.value
            choose(
              "radius",
              raw ? Math.min(24, Math.max(0, Math.round(Number(raw)))) : null,
            )
          }}
        />
      </label>
      {panel === "surfaces" && (
        <>
          <label>
            Surface variant
            <SelectField
              label="Surface variant"
              value={settings.variant}
              options={variantOptions}
              valueLabel={
                variantOptions.find(({ value }) => value === settings.variant)
                  ?.label
              }
              onValueChange={(value) =>
                choose("variant", value as PreviewConfig["variant"])
              }
            />
          </label>
          <label>
            Action size
            <SelectField
              label="Action size"
              value={settings.actionSize}
              options={actionSizes}
              valueLabel={
                actionSizes.find(({ value }) => value === settings.actionSize)
                  ?.label
              }
              onValueChange={(value) =>
                choose("actionSize", value as PreviewConfig["actionSize"])
              }
            />
          </label>
          <label>
            Action state
            <SelectField
              label="Action state"
              value={settings.actionState}
              options={actionStates}
              valueLabel={
                actionStates.find(({ value }) => value === settings.actionState)
                  ?.label
              }
              onValueChange={(value) =>
                choose("actionState", value as PreviewConfig["actionState"])
              }
            />
          </label>
        </>
      )}
    </div>
  )

  return (
    <div className="foundation-studio">
      <header className="foundation-studio-title">
        {mounted && (
          <CommandPalette
            registry={commands}
            context={session}
            recent={preference.value.recent}
            onExecuted={recordCommand}
          />
        )}
      </header>
      <div className="foundation-studio-grid">
        <nav
          className="foundation-navigation"
          aria-label="Foundation categories"
        >
          {panels.map(([id, title, icon]) => (
            <Button
              key={id}
              size="sm"
              fullWidth
              disabled={!mounted}
              variant={panel === id ? "secondary" : "ghost"}
              leading={<Icon name={icon} size={16} />}
              aria-current={panel === id ? "page" : undefined}
              onClick={() => {
                setPanel(id)
                setTab("preview")
              }}
            >
              {title}
            </Button>
          ))}
        </nav>
        <div className="foundation-compact-navigation">
          <SelectField
            label="Foundation category"
            disabled={!mounted}
            options={panelOptions}
            value={panel}
            valueLabel={selected[1]}
            onValueChange={(value) => {
              setPanel(value as StudioPanel)
              setTab("preview")
            }}
          />
        </div>
        <section className="foundation-stage" aria-label={selected[1]}>
          <div className="foundation-stage-toolbar">
            <h2>{selected[1]}</h2>
            <div className="foundation-inline">
              <div
                className="foundation-inline"
                role="group"
                aria-label="Studio view"
              >
                <Button
                  size="sm"
                  variant={tab === "preview" ? "secondary" : "ghost"}
                  aria-pressed={tab === "preview"}
                  onClick={() => setTab("preview")}
                >
                  Preview
                </Button>
                <Button
                  size="sm"
                  variant={tab === "usage" ? "secondary" : "ghost"}
                  aria-pressed={tab === "usage"}
                  onClick={() => setTab("usage")}
                >
                  Source
                </Button>
              </div>
              <Sheet
                open={inspector}
                onOpenChange={setInspector}
                title="Preview properties"
                trigger={
                  <Button
                    className="foundation-inspector-toggle"
                    variant="ghost"
                    size="sm"
                  >
                    Properties
                  </Button>
                }
              >
                {controls}
              </Sheet>
            </div>
          </div>
          <div hidden={tab !== "preview"}>
            <LivePreview panel={panel} width={width} config={config} />
          </div>
          {tab === "usage" && (
            <div className="foundation-source">
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  try {
                    await copyText(usage[panel])
                    notify({
                      id: "foundation-source",
                      title: "Usage copied",
                      status: "success",
                    })
                  } catch {
                    notify({
                      id: "foundation-source",
                      title: "Clipboard unavailable",
                      status: "error",
                    })
                  }
                }}
              >
                Copy usage
              </Button>
              <pre tabIndex={0}>
                <code>{usage[panel]}</code>
              </pre>
            </div>
          )}
        </section>
        <aside className="foundation-inspector" aria-label="Preview inspector">
          <h2>Properties</h2>
          {controls}
        </aside>
      </div>
      <footer className="foundation-status">
        <span>
          <i /> Development environment
        </span>
        <span>{width ? width + " px viewport" : "Responsive viewport"}</span>
      </footer>
    </div>
  )
}
