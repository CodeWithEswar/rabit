import { create } from "zustand"
import { editable, preset } from "@/lib/theme/presets"
import {
  recordTheme,
  startHistory,
  stepHistory,
  type History,
} from "@/lib/theme/history"
import { themeJson, type RabitTheme } from "@/lib/theme/schema"

type Session = {
  history: History | null
  original: RabitTheme | null
  imported: boolean
  start: (
    theme: RabitTheme,
    opts?: { duplicate?: boolean; imported?: boolean; customName?: string },
  ) => void
  change: (theme: RabitTheme, coalesce?: boolean) => void
  undo: () => void
  redo: () => void
  restore: () => void
  clean: (theme: RabitTheme) => void
}

export const useEditor = create<Session>((set, get) => ({
  history: null,
  original: null,
  imported: false,
  start(theme, { duplicate, imported = false, customName } = {}) {
    const draft =
      duplicate || preset(theme.id)
        ? editable(
            theme,
            customName ??
              (duplicate && !imported ? theme.name + " copy" : theme.name),
          )
        : theme
    set({ history: startHistory(draft), original: draft, imported })
  },
  change(theme, coalesce = false) {
    const history = get().history
    if (history) set({ history: recordTheme(history, theme, coalesce) })
  },
  undo() {
    const history = get().history
    if (history) set({ history: stepHistory(history, "undo") })
  },
  redo() {
    const history = get().history
    if (history) set({ history: stepHistory(history, "redo") })
  },
  restore() {
    const original = get().original
    if (original) set({ history: startHistory(original) })
  },
  clean(theme) {
    set({ history: startHistory(theme), original: theme, imported: false })
  },
}))

export const isDirty = (draft: RabitTheme, original: RabitTheme | null) =>
  original !== null && themeJson(draft) !== themeJson(original)
