"use client"

import {
  AlertDialog,
  Badge,
  Button,
  Dialog,
  DropdownMenu,
  IconButton,
  Input,
  SelectField,
  Switch,
  toast,
} from "@rabit/ui"
import { Icon, type IconName } from "@rabit/ui/icons"
import { motion } from "motion/react"
import dynamic from "next/dynamic"
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react"
import { ApplicationShell } from "@/components/layout/application-shell"
import { RabitIllustration } from "@/components/illustrations"
import { useRegisterContextualCommands } from "@/features/search/context"
import { useAppearance } from "@/hooks/use-appearance"
import { useRabitReducedMotion } from "@/lib/landing/reduced-motion"
import { categories, type Category } from "@/lib/theme/contract"
import {
  builtInThemes,
  defaultThemeId,
  editable,
  exportableTheme,
  preset,
} from "@/lib/theme/presets"
import {
  readThemeJson,
  themeJson,
  validateTheme,
  type RabitTheme,
  type Tone,
} from "@/lib/theme/schema"
import { findTheme, selectedTheme } from "@/lib/theme/storage"
import {
  savePersonalTheme,
  selectLibraryTheme,
  useThemeStudio,
} from "@/lib/theme/store"
import {
  categoryName,
  editProperty,
  getProperty,
  optionTitle,
} from "./metadata"
import { FontSettings } from "./font-settings"
import { ImportDialog } from "./import-dialog"
import { exportTheme, ThemeLibrary } from "./library"
import { ThemeStudioMcpPanel } from "@/features/theme-studio/mcp/mcp-studio-panel"
import { QueryProvider } from "@/providers/query-provider"
import { isDirty, useEditor } from "./model"
import { StudioPreview } from "./preview"
import {
  Accessibility,
  PropertyFields,
  type ChangeProperty,
} from "./properties"

const JsonEditor = dynamic(() => import("./json-editor"), {
  ssr: false,
  loading: () => <p className="studio-muted">Loading JSON editor…</p>,
})
const categoryIcons: Partial<Record<Category, IconName>> = {
  overview: "monitor",
  colors: "sun",
  typography: "wrap-text",
  fonts: "wrap-text",
  surfaces: "folder",
  borders: "settings",
  controls: "settings",
  navigation: "menu",
  sidebar: "folder",
  documentation: "book",
  markdown: "book",
  syntax: "code",
  diagrams: "terminal",
  charts: "brain",
  backgrounds: "monitor",
  mascot: "brain",
  particles: "monitor",
  scrollbar: "wrap-text",
  cursor: "filter",
  motion: "refresh",
  layout: "settings",
  accessibility: "shield",
  json: "code",
}
const blurbs: Partial<Record<Category, string>> = {
  overview:
    "Choose a base theme and configure how Rabit follows your system appearance.",
  colors: "Set the canvas, text, and selection colors used across Rabit.",
  typography: "Adjust the type scale and rhythm for each reading surface.",
  fonts: "Choose and preview fonts for interface, reading, headings, and code.",
  syntax: "Change the colors of real Shiki tokens without reopening articles.",
  diagrams: "Style nodes, connectors, and labels in the Mermaid renderer.",
  mascot:
    "Rabit follows your theme palette until you set an illustration color.",
  particles:
    "Particles follow your theme palette until you set a shader color.",
  accessibility: "Review text, controls, and focus colors before saving.",
  json: "Edit the versioned theme configuration with schema validation.",
}
const sample = preset("rabit-black")!
const minPreviewWidth = 280
const initialDraft: RabitTheme = {
  ...exportableTheme(sample),
  id: "rabit-draft",
  name: "My theme",
}
type AutomationSection = "mcp" | "proposals" | "revisions"

const automationEntries: readonly [AutomationSection, string, IconName][] = [
  ["mcp", "MCP Studio", "terminal"],
  ["proposals", "Change proposals", "shield"],
  ["revisions", "Revision history", "refresh"],
]

const automationCopy: Record<
  AutomationSection,
  { label: string; blurb: string }
> = {
  mcp: {
    label: "MCP Studio",
    blurb:
      "Connect external AI assistants via OAuth 2.1, manage approval policies, and inspect live sync state.",
  },
  proposals: {
    label: "Change proposals",
    blurb:
      "Review semantic diffs, live previews, and WCAG contrast reports before committing AI-proposed edits.",
  },
  revisions: {
    label: "Revision history",
    blurb:
      "Browse committed Theme Studio and MCP revisions, compare snapshots, and restore previous appearances safely.",
  },
}

const toneOptions = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
]
const categoryOptions = [
  ...categories.map(([value, label]) => ({ value, label })),
  ...automationEntries.map(([value, label]) => ({
    value: `automation:${value}`,
    label,
  })),
]

function changedPaths(original: RabitTheme, draft: RabitTheme) {
  function flatten(
    value: unknown,
    prefix = "",
    result: Record<string, unknown> = {},
  ) {
    if (value && typeof value === "object")
      for (const [key, entry] of Object.entries(value))
        flatten(entry, prefix ? prefix + "." + key : key, result)
    else result[prefix] = value
    return result
  }
  const before = flatten(original),
    after = flatten(draft)
  return [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
    (key) => before[key] !== after[key] && key !== "id",
  )
}

export function ThemeStudio({
  initial = "overview",
  showLibrary = false,
  initialAutomationSection,
}: {
  initial?: Category
  showLibrary?: boolean
  initialAutomationSection?: AutomationSection
}) {
  const library = useThemeStudio((state) => state.library)
  const ready = useThemeStudio((state) => state.ready)
  const storageError = useThemeStudio((state) => state.storageError)
  const { preference, resolved, setPreference } = useAppearance()
  const baseTone = resolved === "light" ? "light" : "dark"
  const active =
    selectedTheme(library, preference, baseTone) ??
    preset(defaultThemeId(baseTone))!
  const { history, original } = useEditor()
  const draft = history?.current ?? initialDraft
  const [category, setCategory] = useState<Category>(initial)
  const [libraryView, setLibraryView] = useState(showLibrary)
  const [automationSection, setAutomationSection] =
    useState<AutomationSection | null>(initialAutomationSection ?? null)
  const [search, setSearch] = useState("")
  const [global, setGlobal] = useState(() => !!useThemeStudio.getState().draft)
  const [live, setLive] = useState(true)
  const [compare, setCompare] = useState<"off" | "original" | "split">("off")
  const [width, setWidth] = useState(0)
  const [full, setFull] = useState(false)
  const [sampleTheme, setSampleTheme] = useState<RabitTheme>()
  const [importOpen, setImportOpen] = useState(false)
  const [confirmed, setConfirmed] = useState<
    "cancel" | "reset" | "new" | "safe"
  >()
  const [saveAs, setSaveAs] = useState(false)
  const [newName, setNewName] = useState("")
  const [rawJson, setRawJson] = useState<string>()
  const [problem, setProblem] = useState("")
  const [fontWarning, setFontWarning] = useState("")
  const [validation, setValidation] = useState("")
  const [previewRail, setPreviewRail] = useState<number>()
  const [workspaceWidth, setWorkspaceWidth] = useState(1200)
  const [announced, setAnnounced] = useState("")
  const stage = useRef<HTMLDivElement>(null)
  const studioFooter = useRef<HTMLElement>(null)
  const editorPanel = useRef<HTMLElement>(null)
  const railStart = useRef<{ x: number; width: number } | null>(null)
  const jsonTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const reduce = useRabitReducedMotion()
  const themeNameId = useId()
  const dirty = isDirty(draft, original)
  const isJson = category === "json" && !libraryView
  const comparison = original ?? active
  const presented =
    compare === "original" ? comparison : live ? (sampleTheme ?? draft) : active
  const shownCategories = categories.filter(([, label]) =>
    label.toLowerCase().includes(search.trim().toLowerCase()),
  )
  const presets = builtInThemes.map((theme) => ({
    value: theme.id,
    label: theme.name,
  }))

  useEffect(() => {
    if (!ready || useEditor.getState().history) return
    useEditor
      .getState()
      .start(active, { customName: preset(active.id) ? "My theme" : undefined })
    Promise.resolve().then(() => {
      if (
        initial === "overview" &&
        !showLibrary &&
        categories.some(([key]) => key === library.editor.category)
      )
        setCategory(library.editor.category as Category)
      setWidth(library.editor.viewport)
    })
  }, [ready, active, initial, library.editor, showLibrary])

  useLayoutEffect(() => {
    if (ready)
      useThemeStudio.getState().preview(global && live ? presented : null)
  }, [global, live, presented, ready])

  useEffect(() => {
    const onFontError = (event: Event) =>
      setFontWarning(String((event as CustomEvent).detail))
    window.addEventListener("rabit-theme-font-error", onFontError)
    return () => {
      window.removeEventListener("rabit-theme-font-error", onFontError)
      clearTimeout(jsonTimer.current)
    }
  }, [])

  function routeCategory(category: Category) {
    setCategory(category)
    setLibraryView(false)
    setAutomationSection(null)
    setSampleTheme(undefined)
    useThemeStudio.getState().commit((library) => ({
      ...library,
      editor: { ...library.editor, category },
    }))
  }
  function routeAutomation(next: AutomationSection) {
    setAutomationSection(next)
    setLibraryView(false)
    setSampleTheme(undefined)
  }
  function viewport(value: number) {
    setWidth(value)
    useThemeStudio.getState().commit((library) => ({
      ...library,
      editor: { ...library.editor, viewport: value },
    }))
  }
  function validTheme(value: unknown) {
    const result = validateTheme(value)
    if (!result.success) {
      const issue = result.error.issues[0]
      throw new Error(
        issue
          ? [issue.path.join("."), issue.message].filter(Boolean).join(" · ")
          : "Invalid theme",
      )
    }
    return result.data
  }
  function replace(theme: RabitTheme, coalesce = false) {
    try {
      useEditor.getState().change(validTheme(theme), coalesce)
      setValidation("")
      setRawJson(undefined)
      setProblem("")
      setSampleTheme(undefined)
      setFontWarning("")
      clearTimeout(jsonTimer.current)
    } catch (error) {
      setValidation(error instanceof Error ? error.message : "Invalid theme")
    }
  }
  const change: ChangeProperty = (path, value, coalesce) => {
    const draft = useEditor.getState().history?.current
    if (draft) replace(editProperty(draft, path, value), coalesce)
  }

  const onJson = useCallback((value: string) => {
    setRawJson(value)
    setProblem("")
    clearTimeout(jsonTimer.current)
    jsonTimer.current = setTimeout(() => {
      try {
        const parsed = validTheme(readThemeJson(value))
        const original = useEditor.getState().original
        if (original && parsed.id !== original.id)
          throw new Error("Use Save as to create a new theme identifier.")
        useEditor.getState().change(parsed)
        setSampleTheme(undefined)
      } catch (error) {
        setProblem(error instanceof Error ? error.message : "Invalid JSON")
      }
    }, 200)
  }, [])

  function changeHistory(direction: "undo" | "redo") {
    useEditor.getState()[direction]()
    clearTimeout(jsonTimer.current)
    setRawJson(undefined)
    setProblem("")
    setValidation("")
    setSampleTheme(undefined)
  }

  function edit(theme: RabitTheme, duplicate = false, fromImport = false) {
    useEditor.getState().start(theme, {
      duplicate: duplicate || fromImport,
      imported: fromImport,
    })
    setRawJson(undefined)
    setProblem("")
    setValidation("")
    setSampleTheme(undefined)
    setCompare("off")
    clearTimeout(jsonTimer.current)
    setLibraryView(false)
    setCategory("overview")
  }

  const save = useCallback(
    (name?: string) => {
      try {
        const draft = useEditor.getState().history?.current
        if (!draft) return
        const current = validTheme(
          rawJson !== undefined ? readThemeJson(rawJson) : draft,
        )
        if (current.id !== draft.id)
          throw new Error("Use Save as to change the theme identifier.")
        const edited = name ? validTheme(editable(current, name)) : current
        const persisted = savePersonalTheme(
          edited,
          useEditor.getState().imported,
        )
        clearTimeout(jsonTimer.current)
        setPreference(edited.appearance)
        useThemeStudio.getState().preview(null)
        useEditor.getState().clean(edited)
        setGlobal(false)
        setSampleTheme(undefined)
        setRawJson(undefined)
        setProblem("")
        setValidation("")
        setSaveAs(false)
        setAnnounced(
          persisted
            ? "Theme saved on this device"
            : "Theme applied to this tab",
        )
        if (persisted) toast.success("Theme saved")
        else toast.warning("Theme is active for this tab")
      } catch (error) {
        setProblem(
          error instanceof Error
            ? error.message
            : "The theme could not be saved.",
        )
      }
    },
    [rawJson, setPreference],
  )

  useEffect(() => {
    const handle = (event: globalThis.KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return
      const target = event.target as HTMLElement | null
      const key = event.key.toLowerCase()
      if (key === "s") {
        event.preventDefault()
        save()
        return
      }
      if (target?.closest("input, textarea, [contenteditable], .monaco-editor"))
        return
      if (key === "z" || key === "y") {
        event.preventDefault()
        changeHistory(event.shiftKey || key === "y" ? "redo" : "undo")
      }
    }
    window.addEventListener("keydown", handle)
    return () => window.removeEventListener("keydown", handle)
  }, [save])

  function apply(theme: RabitTheme) {
    selectLibraryTheme(theme.id)
    setPreference(theme.appearance)
    useThemeStudio.getState().preview(null)
    setGlobal(false)
    setSampleTheme(theme)
    setLive(true)
    toast.success(theme.name + " applied")
  }
  function resetAppearance() {
    selectLibraryTheme(null)
    setPreference("dark")
    useThemeStudio.getState().preview(null)
    setGlobal(false)
    setLive(true)
    setCompare("off")
    edit(sample)
    toast.success("Rabit Black restored")
  }
  const reset = (action: typeof confirmed) => {
    if (action === "safe") {
      resetAppearance()
      return
    }
    if (action === "new") {
      edit(active, true)
      return
    }
    if (action === "reset") {
      replace({
        ...exportableTheme(preset(draft.baseTheme) ?? sample),
        id: draft.id,
        name: draft.name,
        appearance: draft.appearance,
        baseTheme: draft.baseTheme,
      })
      return
    }
    useThemeStudio.getState().preview(null)
    setGlobal(false)
    setLive(true)
    useEditor.getState().restore()
    setRawJson(undefined)
    setProblem("")
    setValidation("")
    setSampleTheme(undefined)
    setCompare("off")
    setAnnounced("Preview discarded")
  }

  function resizePreview(event: PointerEvent<HTMLButtonElement>) {
    if (!railStart.current) return
    setPreviewRail(
      clampPreviewWidth(
        railStart.current.width + railStart.current.x - event.clientX,
      ),
    )
  }
  function categoryKeys(event: KeyboardEvent<HTMLElement>) {
    if (
      !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key) ||
      event.target instanceof HTMLInputElement
    )
      return
    const buttons = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>(
        "button[data-category]",
      ),
    )
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
    if (index < 0) return
    event.preventDefault()
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? buttons.length - 1
          : Math.max(
              0,
              Math.min(
                buttons.length - 1,
                index + (event.key === "ArrowDown" ? 1 : -1),
              ),
            )
    buttons[next]?.focus()
  }
  const inputChanged =
    dirty || (rawJson !== undefined && rawJson !== themeJson(draft))
  const caption = automationSection
    ? automationCopy[automationSection].label
    : libraryView
      ? "Theme library"
      : categoryName(category)
  const maxPreviewWidth = Math.max(
    minPreviewWidth,
    Math.min(700, Math.floor(workspaceWidth * 0.44)),
  )
  const clampPreviewWidth = (width: number) =>
    Math.max(minPreviewWidth, Math.min(maxPreviewWidth, Math.round(width)))
  const currentPreviewWidth = clampPreviewWidth(
    previewRail ?? workspaceWidth * 0.32,
  )
  const saveLabel = library.themes.some((theme) => theme.id === draft.id)
    ? "Save changes"
    : "Save theme"

  useLayoutEffect(() => {
    const workspace = stage.current
    const header = document.querySelector<HTMLElement>(".rabit-app-toolbar")
    const footer = studioFooter.current
    if (!workspace || !footer) return
    const page = document.body
    const measure = () => {
      setWorkspaceWidth(workspace.clientWidth)
      workspace.style.setProperty(
        "--studio-header-offset",
        (header?.offsetHeight ?? 50) + "px",
      )
      page.style.setProperty("--ui-toast-clearance", footer.offsetHeight + "px")
    }
    const observer = new ResizeObserver(measure)
    measure()
    observer.observe(workspace)
    if (header) observer.observe(header)
    observer.observe(footer)
    return () => {
      observer.disconnect()
      page.style.removeProperty("--ui-toast-clearance")
    }
  }, [])

  useLayoutEffect(() => {
    const editor = editorPanel.current
    const header = document.querySelector<HTMLElement>(".rabit-app-toolbar")
    if (!editor) return

    editor.scrollTop = 0
    if (getComputedStyle(editor).overflowY === "auto") return

    const offset =
      header && getComputedStyle(header).position === "sticky"
        ? header.offsetHeight
        : 0
    const top = editor.getBoundingClientRect().top
    if (top < offset)
      window.scrollBy({ top: top - offset, behavior: "instant" })
  }, [caption])

  useRegisterContextualCommands("theme-studio-actions", [
    {
      id: "ctx:studio:library",
      kind: "command",
      domain: "commands",
      title: libraryView ? "Return to Theme Editor" : "Browse Theme Library",
      subtitle: "Theme Studio workspace view",
      breadcrumb: "Theme Studio / View",
      category: "Current page",
      icon: "folder",
      score: 35,
      sourceWeight: 30,
      keywords: ["library", "themes", "studio"],
      run: () => setLibraryView((prev) => !prev),
    },
    {
      id: "ctx:studio:json",
      kind: "command",
      domain: "commands",
      title: isJson
        ? "Switch to Visual Token Editor"
        : "Open Theme JSON Editor",
      subtitle: "Edit raw theme JSON tokens",
      breadcrumb: "Theme Studio / Mode",
      category: "Current page",
      icon: "code",
      score: 32,
      sourceWeight: 26,
      keywords: ["json", "tokens", "editor", "studio"],
      run: () => setCategory((prev) => (prev === "json" ? "overview" : "json")),
    },
    {
      id: "ctx:studio:compare",
      kind: "command",
      domain: "commands",
      title:
        compare === "split"
          ? "Disable Theme Comparison"
          : "Split Compare Theme",
      subtitle: "Compare draft against base theme",
      breadcrumb: "Theme Studio / Compare",
      category: "Current page",
      icon: "expand",
      score: 28,
      sourceWeight: 24,
      keywords: ["compare", "diff", "split", "studio"],
      run: () => setCompare((prev) => (prev === "split" ? "off" : "split")),
    },
  ])

  return (
    <ApplicationShell
      workspaceId="studio"
      showWorkspaceHeader={false}
      mobileBackHref="/docs"
    >
      <div className="studio">
        <main
          ref={stage}
          className="studio-workspace"
          style={
            {
              "--studio-preview-width":
                previewRail === undefined
                  ? undefined
                  : currentPreviewWidth + "px",
            } as React.CSSProperties
          }
        >
          <section className="studio-toolbar" aria-label="Theme actions">
            <div className="studio-identity">
              <label htmlFor={themeNameId}>Theme name</label>
              <Input
                id={themeNameId}
                value={draft.name}
                maxLength={64}
                onChange={(event) => {
                  if (event.target.value.trim())
                    change("name", event.target.value)
                }}
              />
            </div>
            <div className="studio-mode" role="group" aria-label="Editor mode">
              <Button
                variant={
                  libraryView
                    ? "ghost"
                    : isJson || automationSection
                      ? "ghost"
                      : "secondary"
                }
                size="sm"
                aria-pressed={!libraryView && !isJson && !automationSection}
                onClick={() =>
                  routeCategory(category === "json" ? "overview" : category)
                }
              >
                Visual
              </Button>
              <Button
                variant={isJson && !automationSection ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={isJson && !automationSection}
                onClick={() => routeCategory("json")}
              >
                JSON
              </Button>
              <Button
                variant={libraryView ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={libraryView}
                onClick={() => {
                  setAutomationSection(null)
                  setLibraryView(true)
                }}
              >
                Library
              </Button>
            </div>
            <div className="studio-toolbar-actions">
              <IconButton
                label="Undo theme edit"
                tooltip={{
                  label: "Undo theme edit",
                  shortcutId: "undo",
                  side: "bottom",
                }}
                disabledReason="Nothing to undo"
                variant="secondary"
                className="studio-history-button"
                disabled={!history?.before.length}
                onClick={() => changeHistory("undo")}
              >
                <Icon name="arrow" className="studio-undo" size={16} />
              </IconButton>
              <IconButton
                label="Redo theme edit"
                tooltip={{
                  label: "Redo theme edit",
                  shortcutId: "redo",
                  side: "bottom",
                }}
                disabledReason="Nothing to redo"
                variant="secondary"
                className="studio-history-button"
                disabled={!history?.after.length}
                onClick={() => changeHistory("redo")}
              >
                <Icon name="arrow" size={16} />
              </IconButton>
              <DropdownMenu
                align="end"
                trigger={
                  <IconButton
                    label="Theme actions"
                    tooltip={{
                      label: "Theme actions",
                      description: "New, import, export, or reset theme",
                      side: "bottom",
                    }}
                    variant="secondary"
                  >
                    <Icon name="more" size={16} />
                  </IconButton>
                }
                actions={[
                  {
                    id: "new",
                    label: "New from current appearance",
                    onSelect: () =>
                      inputChanged ? setConfirmed("new") : edit(active, true),
                  },
                  {
                    id: "undo",
                    label: "Undo theme edit",
                    disabled: !history?.before.length,
                    onSelect: () => changeHistory("undo"),
                  },
                  {
                    id: "redo",
                    label: "Redo theme edit",
                    disabled: !history?.after.length,
                    onSelect: () => changeHistory("redo"),
                  },
                  {
                    id: "import",
                    label: "Import JSON",
                    icon: <Icon name="upload" size={16} />,
                    onSelect: () => setImportOpen(true),
                  },
                  {
                    id: "export",
                    label: "Download theme JSON",
                    icon: <Icon name="download" size={16} />,
                    onSelect: () => exportTheme(draft),
                  },
                  {
                    id: "copy",
                    label: "Copy theme JSON",
                    icon: <Icon name="copy" size={16} />,
                    onSelect: () =>
                      void navigator.clipboard
                        .writeText(themeJson(draft))
                        .then(() => toast.success("Theme JSON copied"))
                        .catch(() => toast.error("Clipboard unavailable")),
                  },
                  {
                    id: "saveas",
                    label: "Save as",
                    onSelect: () => {
                      setNewName((draft.name + " copy").slice(0, 64))
                      setSaveAs(true)
                    },
                  },
                  {
                    id: "reset",
                    label: "Reset draft to base",
                    onSelect: () => setConfirmed("reset"),
                  },
                  {
                    id: "safe",
                    label: "Restore Rabit Black",
                    onSelect: () => setConfirmed("safe"),
                  },
                ]}
              />
              <Button
                variant="secondary"
                size="sm"
                className="studio-preview-mobile"
                onClick={() => setFull(true)}
              >
                Preview
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="studio-save-desktop"
                disabled={!ready || !!problem}
                onClick={() => save()}
              >
                {saveLabel}
              </Button>
            </div>
          </section>

          <div className="studio-editor-grid">
            <aside className="studio-sidebar" aria-label="Customization">
              <div className="studio-sidebar-top">
                <h2>Customization</h2>
                <Input
                  aria-label="Search categories"
                  placeholder="Find a setting"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              <nav
                className="studio-categories"
                aria-label="Theme categories"
                onKeyDown={categoryKeys}
                data-native-scrollbar=""
              >
                {shownCategories.map(([id, label]) => (
                  <Button
                    key={id}
                    size="sm"
                    variant="ghost"
                    aria-current={
                      !libraryView && !automationSection && category === id
                        ? "page"
                        : undefined
                    }
                    data-category={id}
                    leading={
                      <Icon name={categoryIcons[id] ?? "settings"} size={16} />
                    }
                    onClick={() => routeCategory(id)}
                  >
                    {label}
                  </Button>
                ))}
                <div className="studio-sidebar-divider" aria-hidden="true" />
                <span className="studio-sidebar-group-label">Automation</span>
                {automationEntries.map(([id, label, iconName]) => (
                  <Button
                    key={`automation-${id}`}
                    size="sm"
                    variant="ghost"
                    aria-current={automationSection === id ? "page" : undefined}
                    data-category={`automation:${id}`}
                    leading={<Icon name={iconName} size={16} />}
                    onClick={() => routeAutomation(id)}
                  >
                    {label}
                  </Button>
                ))}
                {!shownCategories.length && (
                  <p className="studio-muted">No matching categories.</p>
                )}
              </nav>
            </aside>

            <section
              ref={editorPanel}
              className="studio-editor"
              aria-labelledby="studio-heading"
              data-native-scrollbar="compact"
            >
              <div className="studio-category-mobile">
                <SelectField
                  label="Customization category"
                  size="sm"
                  value={
                    automationSection
                      ? `automation:${automationSection}`
                      : category
                  }
                  valueLabel={caption}
                  options={categoryOptions}
                  onValueChange={(value) => {
                    if (value.startsWith("automation:")) {
                      routeAutomation(
                        value.replace("automation:", "") as AutomationSection,
                      )
                    } else {
                      routeCategory(value as Category)
                    }
                  }}
                />
              </div>
              <header className="studio-editor-heading">
                <p>Appearance</p>
                <h1 id="studio-heading">{caption}</h1>
                {(automationSection || libraryView || blurbs[category]) && (
                  <p>
                    {automationSection
                      ? automationCopy[automationSection].blurb
                      : libraryView
                        ? "Browse Rabit originals, brand-inspired themes, accessibility presets, and your saved themes."
                        : blurbs[category]}
                  </p>
                )}
              </header>
              <motion.div
                key={caption}
                className="studio-editor-content"
                initial={reduce ? false : { opacity: 0.72, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16 }}
              >
                {automationSection ? (
                  <QueryProvider>
                    <ThemeStudioMcpPanel
                      section={automationSection}
                      onSelectSection={routeAutomation}
                      activeTheme={draft}
                    />
                  </QueryProvider>
                ) : libraryView ? (
                  <ThemeLibrary
                    active={active.id}
                    onPreview={(theme) => {
                      setSampleTheme(theme)
                      setLive(true)
                      setCompare("off")
                    }}
                    onApply={apply}
                    onEdit={edit}
                  />
                ) : isJson ? (
                  <>
                    <JsonEditor
                      value={rawJson ?? themeJson(draft)}
                      onChange={onJson}
                      appearance={presented.appearance}
                      onExit={() => routeCategory("overview")}
                      onFormat={() => {
                        try {
                          const parsed = validTheme(
                            readThemeJson(rawJson ?? themeJson(draft)),
                          )
                          onJson(themeJson(parsed))
                        } catch (error) {
                          setProblem(
                            error instanceof Error
                              ? error.message
                              : "Invalid JSON",
                          )
                        }
                      }}
                    />
                    {problem && (
                      <div className="studio-json-error" role="alert">
                        <p>{problem}</p>
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => {
                            clearTimeout(jsonTimer.current)
                            setRawJson(undefined)
                            setProblem("")
                          }}
                        >
                          Restore valid JSON
                        </Button>
                      </div>
                    )}
                  </>
                ) : category === "overview" ? (
                  <>
                    <section className="studio-section">
                      <div className="studio-section-heading">
                        <h3>Base appearance</h3>
                        <Badge>{draft.appearance}</Badge>
                      </div>
                      <div className="studio-property">
                        <span>Base theme</span>
                        <SelectField
                          label="Base theme"
                          size="sm"
                          value={draft.baseTheme}
                          valueLabel={
                            preset(draft.baseTheme)?.name ?? "Rabit default"
                          }
                          options={presets}
                          onValueChange={(id) => {
                            const base = preset(id)
                            if (base)
                              replace({
                                ...draft,
                                baseTheme: id,
                                appearance: base.appearance,
                              })
                          }}
                        />
                      </div>
                      <div className="studio-property">
                        <span>Appearance</span>
                        <SelectField
                          label="Theme appearance"
                          size="sm"
                          value={draft.appearance}
                          valueLabel={optionTitle(draft.appearance)}
                          options={toneOptions}
                          onValueChange={(value) =>
                            replace({
                              ...draft,
                              appearance: value as Tone,
                              baseTheme: defaultThemeId(value as Tone),
                            })
                          }
                        />
                      </div>
                    </section>
                    <section className="studio-section">
                      <div className="studio-section-heading">
                        <h3>System appearance</h3>
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => {
                            setGlobal(false)
                            useThemeStudio.getState().preview(null)
                            setPreference("system")
                          }}
                        >
                          Use system
                        </Button>
                      </div>
                      {(["light", "dark"] as const).map((tone) => (
                        <div className="studio-property" key={tone}>
                          <span>System {tone}</span>
                          <SelectField
                            label={"System " + tone}
                            size="sm"
                            value={library.system[tone]}
                            valueLabel={
                              findTheme(library, library.system[tone])?.name ??
                              preset(defaultThemeId(tone))?.name
                            }
                            options={[...builtInThemes, ...library.themes]
                              .filter((theme) => theme.appearance === tone)
                              .map((theme) => ({
                                value: theme.id,
                                label: theme.name,
                              }))}
                            onValueChange={(id) =>
                              useThemeStudio.getState().commit((library) => ({
                                ...library,
                                system: { ...library.system, [tone]: id },
                              }))
                            }
                          />
                        </div>
                      ))}
                    </section>
                    <section className="studio-intro-card">
                      <RabitIllustration name="documentation" decorative />
                      <div>
                        <h3>Make Rabit your own</h3>
                        <p>
                          Start with a preset, or import a theme and refine it
                          here.
                        </p>
                        <div className="studio-inline-actions">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setLibraryView(true)}
                          >
                            Browse themes
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setImportOpen(true)}
                          >
                            Import JSON
                          </Button>
                        </div>
                      </div>
                    </section>
                  </>
                ) : category === "typography" || category === "fonts" ? (
                  <FontSettings
                    draft={draft}
                    onChange={change}
                    onReplace={replace}
                    browser={category === "fonts"}
                  />
                ) : category === "accessibility" ? (
                  <Accessibility
                    draft={draft}
                    onChange={change}
                    onSafe={() => apply(preset("high-contrast-dark")!)}
                  />
                ) : (
                  <PropertyFields
                    category={category}
                    draft={draft}
                    onChange={change}
                    onReplace={replace}
                  />
                )}
                {compare !== "off" && !libraryView && !automationSection && (
                  <section className="studio-section studio-changes">
                    <h3>Changed properties</h3>
                    {changedPaths(comparison, draft).length === 0 ? (
                      <p className="studio-muted">
                        The draft matches its starting theme.
                      </p>
                    ) : (
                      <ul>
                        {changedPaths(comparison, draft).map((path) => (
                          <li key={path}>
                            <code>{path}</code>
                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={() =>
                                change(path, getProperty(comparison, path))
                              }
                            >
                              Restore
                            </Button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                )}
              </motion.div>
            </section>

            <button
              className="studio-resize"
              type="button"
              role="separator"
              aria-label="Resize live preview"
              aria-orientation="vertical"
              aria-valuemin={minPreviewWidth}
              aria-valuemax={maxPreviewWidth}
              aria-valuenow={currentPreviewWidth}
              onPointerDown={(event) => {
                railStart.current = {
                  x: event.clientX,
                  width: currentPreviewWidth,
                }
                event.currentTarget.setPointerCapture(event.pointerId)
              }}
              onPointerMove={resizePreview}
              onPointerUp={() => {
                railStart.current = null
              }}
              onLostPointerCapture={() => {
                railStart.current = null
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                  event.preventDefault()
                  setPreviewRail(
                    clampPreviewWidth(
                      currentPreviewWidth +
                        (event.key === "ArrowLeft" ? 20 : -20),
                    ),
                  )
                }
              }}
            />
            <StudioPreview
              draft={presented}
              showParticles={category === "particles" && !libraryView}
              comparison={compare === "split" ? comparison : undefined}
              width={width}
              setWidth={viewport}
              open={full}
              setOpen={setFull}
            />
          </div>
          <footer ref={studioFooter} className="studio-status theme-surface">
            <div className="studio-status-note" role="status">
              <span className="studio-live-dot" />
              <span>
                {problem || validation
                  ? "Editing · last valid theme displayed"
                  : inputChanged
                    ? "Unsaved changes"
                    : announced || "Theme valid"}
              </span>
              {fontWarning && <span>Font unavailable: {fontWarning}</span>}
              {storageError && <span>{storageError}</span>}
            </div>
            <div className="studio-status-actions">
              <div className="studio-status-preview">
                <label className="studio-checkbox">
                  <Switch checked={live} onCheckedChange={setLive} /> Live
                  preview
                </label>
                <SelectField
                  label="Preview scope"
                  size="sm"
                  value={global ? "global" : "isolated"}
                  valueLabel={global ? "Entire app" : "Isolated"}
                  options={[
                    { value: "isolated", label: "Isolated" },
                    { value: "global", label: "Entire app" },
                  ]}
                  onValueChange={(value) => setGlobal(value === "global")}
                />
                <SelectField
                  label="Compare"
                  size="sm"
                  value={compare}
                  valueLabel={
                    {
                      off: "Compare",
                      original: "Original",
                      split: "Split view",
                    }[compare]
                  }
                  options={[
                    { value: "off", label: "Compare" },
                    { value: "original", label: "Original" },
                    { value: "split", label: "Side by side" },
                  ]}
                  onValueChange={(value) => setCompare(value as typeof compare)}
                />
              </div>
              <div className="studio-status-commit">
                <button
                  type="button"
                  className="studio-safe-link"
                  onClick={() => setConfirmed("safe")}
                >
                  Reset appearance
                </button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    inputChanged ? setConfirmed("cancel") : reset("cancel")
                  }
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  className="studio-save-mobile"
                  disabled={!ready || !!problem}
                  onClick={() => save()}
                >
                  {saveLabel}
                </Button>
              </div>
            </div>
          </footer>
        </main>
        {importOpen && (
          <ImportDialog
            onClose={() => setImportOpen(false)}
            onImport={(theme) => {
              edit(theme, false, true)
              setImportOpen(false)
              toast.success("Imported theme opened")
            }}
          />
        )}
        {saveAs && (
          <Dialog open onOpenChange={setSaveAs} title="Save a copy">
            <div className="studio-dialog-body">
              <Input
                aria-label="New theme name"
                value={newName}
                maxLength={64}
                onChange={(event) => setNewName(event.target.value)}
              />
              {problem && (
                <p className="studio-error" role="alert">
                  {problem}
                </p>
              )}
              <Button onClick={() => save(newName)} disabled={!newName.trim()}>
                Save as
              </Button>
            </div>
          </Dialog>
        )}
        {confirmed && (
          <AlertDialog
            open
            onOpenChange={(open) => {
              if (!open) setConfirmed(undefined)
            }}
            title={
              {
                cancel: "Discard unsaved changes?",
                reset: "Reset to the base theme?",
                new: "Start a new draft?",
                safe: "Restore default appearance?",
              }[confirmed]
            }
            description={
              confirmed === "safe"
                ? "Rabit Black will become active. Saved personal themes will remain in your library."
                : "This replaces your current draft. Your saved themes are kept."
            }
            confirmLabel={
              {
                cancel: "Discard changes",
                reset: "Reset draft",
                new: "Start new draft",
                safe: "Restore Rabit Black",
              }[confirmed]
            }
            onConfirm={() => {
              reset(confirmed)
              setConfirmed(undefined)
            }}
          />
        )}
      </div>
    </ApplicationShell>
  )
}
