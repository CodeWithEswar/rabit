"use client"

import { create } from "zustand"
import { defaultThemeId } from "./presets"
import {
  emptyLibrary,
  localThemes,
  maxPersonalThemes,
  type ThemeLibrary,
} from "./storage"
import { type RabitTheme, type Tone } from "./schema"

type LibraryUpdate = (library: ThemeLibrary) => ThemeLibrary
type StudioState = {
  library: ThemeLibrary
  ready: boolean
  storageError: string
  draft: RabitTheme | null
  commit: (update: LibraryUpdate) => boolean
  preview: (theme: RabitTheme | null) => void
}

export const useThemeStudio = create<StudioState>((set, get) => ({
  library: emptyLibrary,
  ready: false,
  storageError: "",
  draft: null,
  preview: (draft) => set({ draft }),
  commit(update) {
    const current = get().library
    let latest = current
    if (!get().storageError) {
      try {
        latest = localThemes.read()
      } catch {
        /* Keep the well-formed in-memory copy. */
      }
    }
    const library = { ...update(latest), revision: crypto.randomUUID() }
    try {
      localThemes.write(library)
      set({ library, storageError: "" })
      return true
    } catch {
      set({
        library,
        storageError:
          "Local storage is unavailable or full. These changes are active for this tab only.",
      })
      return false
    }
  },
}))

export function initializeThemeStudio() {
  try {
    useThemeStudio.setState({ library: localThemes.read(), ready: true })
  } catch (error) {
    useThemeStudio.setState({
      library: emptyLibrary,
      ready: true,
      storageError:
        error instanceof Error
          ? error.message
          : "Local themes could not be loaded.",
    })
  }
  return localThemes.subscribe((library) => {
    const current = useThemeStudio.getState()
    if (library.revision !== current.library.revision)
      useThemeStudio.setState({ library, storageError: "" })
  })
}

const recent = (list: string[], id: string) =>
  [id, ...list.filter((value) => value !== id)].slice(0, 12)

export function selectLibraryTheme(id: string | null) {
  return useThemeStudio.getState().commit((library) => ({
    ...library,
    active: id,
    recent: id ? recent(library.recent, id) : library.recent,
  }))
}

export function savePersonalTheme(theme: RabitTheme, imported = false) {
  return useThemeStudio.getState().commit((library) => {
    const remaining = library.themes.filter((value) => value.id !== theme.id)
    if (remaining.length >= maxPersonalThemes)
      throw new Error("Remove a saved theme before adding another.")
    return {
      ...library,
      active: theme.id,
      themes: [theme, ...remaining],
      recent: recent(library.recent, theme.id),
      imported: imported
        ? [...new Set([...library.imported, theme.id])]
        : library.imported,
      fontRecent: Object.values(theme.fonts ?? {}).reduce(
        (list, font) => (font.family ? recent(list, font.family) : list),
        library.fontRecent,
      ),
    }
  })
}

export function removePersonalTheme(id: string) {
  return useThemeStudio.getState().commit((library) => ({
    ...library,
    active: library.active === id ? null : library.active,
    themes: library.themes.filter((theme) => theme.id !== id),
    favorites: library.favorites.filter((value) => value !== id),
    imported: library.imported.filter((value) => value !== id),
    recent: library.recent.filter((value) => value !== id),
    system: Object.fromEntries(
      (["light", "dark"] as Tone[]).map((tone) => [
        tone,
        library.system[tone] === id
          ? defaultThemeId(tone)
          : library.system[tone],
      ]),
    ) as ThemeLibrary["system"],
  }))
}

export function toggleFavorite(key: "favorites" | "fontFavorites", id: string) {
  useThemeStudio.getState().commit((library) => ({
    ...library,
    [key]: library[key].includes(id)
      ? library[key].filter((value) => value !== id)
      : [id, ...library[key]],
  }))
}
