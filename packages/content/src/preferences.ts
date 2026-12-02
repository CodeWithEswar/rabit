"use client"

import { useSyncExternalStore } from "react"
import { browserStorage } from "@rabit/foundation/storage"

export type DocumentationPreferences = {
  focus: boolean
  sidebarHidden: boolean
  outlineHidden: boolean
  sidebarWidth: number
  groups: Record<string, boolean>
}

export const documentationSidebar = {
  min: 220,
  default: 264,
  max: 340,
} as const

export function clampSidebarWidth(width: number) {
  return Math.min(
    documentationSidebar.max,
    Math.max(documentationSidebar.min, Math.round(width)),
  )
}

const documentationDefaults: DocumentationPreferences = {
  focus: false,
  sidebarHidden: false,
  outlineHidden: false,
  sidebarWidth: documentationSidebar.default,
  groups: {},
}

type Preferences = {
  wrap: boolean
  numbers: boolean
  language: string
  expansion: "standard" | "expanded"
  grid: boolean
  width: "reading" | "wide"
  documentation: DocumentationPreferences
}

const key = "rabit-content-preferences"
const storage = browserStorage()
const defaults: Preferences = {
  wrap: false,
  numbers: true,
  language: "",
  expansion: "standard",
  grid: true,
  width: "reading",
  documentation: documentationDefaults,
}
const subscribe = (listener: () => void) => storage.subscribe(key, listener)
const read = () => storage.read(key) ?? ""
function decode(snapshot: string): Preferences {
  try {
    const value = JSON.parse(snapshot)
    const stored = (
      value && typeof value === "object" && value.version === 1
        ? value.data
        : value
    ) as Partial<Preferences>
    const docs = stored.documentation
    const groups = Object.fromEntries(
      Object.entries(docs?.groups ?? {})
        .filter(
          ([key, value]) =>
            key.startsWith("/docs/") && typeof value === "boolean",
        )
        .slice(0, 200),
    )
    return {
      wrap: typeof stored.wrap === "boolean" ? stored.wrap : defaults.wrap,
      numbers:
        typeof stored.numbers === "boolean" ? stored.numbers : defaults.numbers,
      language:
        typeof stored.language === "string"
          ? stored.language.slice(0, 32)
          : defaults.language,
      expansion: stored.expansion === "expanded" ? "expanded" : "standard",
      grid: typeof stored.grid === "boolean" ? stored.grid : defaults.grid,
      width: stored.width === "wide" ? "wide" : "reading",
      documentation: {
        focus: docs?.focus === true,
        sidebarHidden: docs?.sidebarHidden === true,
        outlineHidden: docs?.outlineHidden === true,
        sidebarWidth:
          Number.isFinite(docs?.sidebarWidth) &&
          typeof docs?.sidebarWidth === "number"
            ? clampSidebarWidth(docs.sidebarWidth)
            : documentationSidebar.default,
        groups,
      },
    }
  } catch {
    return defaults
  }
}

export function setContentPreferences(update: Partial<Preferences>) {
  const data = { ...decode(read()), ...update }
  storage.write(key, JSON.stringify({ version: 1, data }))
}

export function setDocumentationPreferences(
  update: Partial<DocumentationPreferences>,
) {
  setContentPreferences({
    documentation: { ...decode(read()).documentation, ...update },
  })
}

export function resetReadingPreferences() {
  const { width, wrap, numbers, language, documentation } = defaults
  setContentPreferences({ width, wrap, numbers, language, documentation })
}

export function useContentPreferences() {
  return decode(useSyncExternalStore(subscribe, read, () => ""))
}
