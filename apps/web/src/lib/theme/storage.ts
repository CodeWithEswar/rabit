import { z } from "zod"
import { builtInThemes, preset } from "./presets"
import { resolveStyles } from "./resolver"
import { themeSchema, type RabitTheme, type Tone } from "./schema"

export const studioStorageKey = "rabit-theme-studio-v1"
export const startupKey = "rabit-theme-startup-v1"
export const maxPersonalThemes = 80
const channelName = "rabit-theme-commits"
const prefs = z.strictObject({
  version: z.literal(1),
  active: z.string().max(64).nullable(),
  themes: z.array(themeSchema).max(maxPersonalThemes),
  favorites: z
    .array(z.string().max(64))
    .max(maxPersonalThemes + builtInThemes.length),
  recent: z.array(z.string().max(64)).max(12),
  system: z.strictObject({
    light: z.string().max(64),
    dark: z.string().max(64),
  }),
  fontFavorites: z.array(z.string().max(64)).max(60),
  fontRecent: z.array(z.string().max(64)).max(12),
  imported: z.array(z.string().max(64)).max(maxPersonalThemes),
  editor: z.strictObject({
    category: z.string().max(48),
    viewport: z.union([z.literal(0), z.number().min(375).max(1440)]),
  }),
  revision: z.string().max(64),
})
export type ThemeLibrary = z.infer<typeof prefs>

export const emptyLibrary: ThemeLibrary = {
  version: 1,
  revision: "",
  active: null,
  themes: [],
  favorites: [],
  recent: [],
  system: { light: "rabit-white", dark: "rabit-black" },
  fontFavorites: [],
  fontRecent: [],
  imported: [],
  editor: { category: "overview", viewport: 0 },
}

export function findTheme(
  library: ThemeLibrary,
  id?: string | null,
): RabitTheme | undefined {
  return id
    ? (preset(id) ?? library.themes.find((theme) => theme.id === id))
    : undefined
}

export function selectedTheme(
  library: ThemeLibrary,
  preference: string | undefined,
  tone: Tone,
) {
  const candidate = findTheme(
    library,
    preference === "system" ? library.system[tone] : library.active,
  )
  return candidate?.appearance === tone ? candidate : undefined
}

export function decodeLibrary(raw: string | null) {
  if (!raw) return emptyLibrary
  if (raw.length > 650_000)
    throw new Error("Saved theme data exceeds the local storage limit.")
  const parsed = JSON.parse(raw)
  const result = prefs.safeParse(
    parsed?.version === 1 ? { ...emptyLibrary, ...parsed } : parsed,
  )
  if (
    !result.success ||
    result.data.themes.some((theme) => preset(theme.id)) ||
    new Set(result.data.themes.map((theme) => theme.id)).size !==
      result.data.themes.length
  )
    throw new Error(
      "Saved themes could not be restored. Rabit defaults are active.",
    )
  return result.data
}

export const startupValue =
  /^(?:#[\da-f]{6,8}|color-mix\(in srgb, #[\da-f]{6,8} \d{1,3}%, #[\da-f]{6,8}\))$/i

export function startupStyles(theme: RabitTheme | undefined) {
  return theme
    ? Object.fromEntries(
        Object.entries(resolveStyles(theme)).filter(([, value]) =>
          startupValue.test(value),
        ),
      )
    : {}
}

export interface ThemePersistenceAdapter {
  read(): ThemeLibrary
  write(library: ThemeLibrary): void
  subscribe(receive: (library: ThemeLibrary) => void): () => void
}

let broadcast: BroadcastChannel | undefined

export const localThemes: ThemePersistenceAdapter = {
  read: () => decodeLibrary(localStorage.getItem(studioStorageKey)),
  write(library) {
    const serialized = JSON.stringify(library)
    if (serialized.length > 650_000)
      throw new Error("Your local theme library is full.")
    localStorage.setItem(studioStorageKey, serialized)
    try {
      localStorage.setItem(
        startupKey,
        JSON.stringify({
          active: startupStyles(findTheme(library, library.active)),
          dark: startupStyles(findTheme(library, library.system.dark)),
          light: startupStyles(findTheme(library, library.system.light)),
        }),
      )
      broadcast?.postMessage(library.revision)
    } catch {
      // The authoritative commit is already stored. Other tabs also receive storage events.
    }
  },
  subscribe(receive) {
    function refresh() {
      try {
        receive(localThemes.read())
      } catch {
        /* Keep the last valid appearance. */
      }
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === studioStorageKey || event.key === null) refresh()
    }
    window.addEventListener("storage", onStorage)
    if (typeof BroadcastChannel !== "undefined") {
      broadcast = new BroadcastChannel(channelName)
      broadcast.onmessage = refresh
    }
    return () => {
      window.removeEventListener("storage", onStorage)
      broadcast?.close()
      broadcast = undefined
    }
  },
}
