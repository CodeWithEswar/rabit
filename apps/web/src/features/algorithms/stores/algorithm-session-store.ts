"use client"

import type {
  PlaybackSpeed,
  RendererFamily,
  SupportedLanguage,
} from "@rabit/algorithm-engine"
import { create } from "zustand"

export type WorkspaceViewMode =
  | "balanced"
  | "visualization"
  | "code"
  | "inspector"

export type MobileWorkspaceTab =
  | "visual"
  | "groups"
  | "sweeps"
  | "gaps"
  | "code"
  | "inspect"
  | "learn"

const PREF_STORAGE_KEY = "rabit.algorithm-builder.prefs.v1"

interface PersistedPreferences {
  speed: PlaybackSpeed
  preferredRenderer: RendererFamily
  preferredRendererByAlgorithm: Record<string, RendererFamily>
  selectedLanguage: SupportedLanguage
  viewMode: WorkspaceViewMode
  pauseAtCheckpoints: boolean
}

const DEFAULT_PREFERENCES: PersistedPreferences = {
  speed: 1,
  preferredRenderer: "array-bars",
  preferredRendererByAlgorithm: {},
  selectedLanguage: "typescript",
  viewMode: "balanced",
  pauseAtCheckpoints: false,
}

function readStoredPreferences(): PersistedPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES
  try {
    const raw = window.localStorage.getItem(PREF_STORAGE_KEY)
    if (!raw) return DEFAULT_PREFERENCES
    const parsed = JSON.parse(raw) as Partial<PersistedPreferences>
    return {
      speed: parsed.speed ?? DEFAULT_PREFERENCES.speed,
      preferredRenderer:
        parsed.preferredRenderer ?? DEFAULT_PREFERENCES.preferredRenderer,
      preferredRendererByAlgorithm:
        parsed.preferredRendererByAlgorithm ?? {},
      selectedLanguage:
        parsed.selectedLanguage ?? DEFAULT_PREFERENCES.selectedLanguage,
      viewMode: parsed.viewMode ?? DEFAULT_PREFERENCES.viewMode,
      pauseAtCheckpoints: Boolean(parsed.pauseAtCheckpoints),
    }
  } catch {
    return DEFAULT_PREFERENCES
  }
}

function persistPreferences(prefs: PersistedPreferences) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(PREF_STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

interface AlgorithmSessionStore extends PersistedPreferences {
  hydrated: boolean
  hydrateFromStorage: () => void
  setSpeed: (speed: PlaybackSpeed) => void
  setPreferredRenderer: (renderer: RendererFamily, algorithmId?: string) => void
  setSelectedLanguage: (language: SupportedLanguage) => void
  setViewMode: (mode: WorkspaceViewMode) => void
  setPauseAtCheckpoints: (enabled: boolean) => void
}

export const useAlgorithmSessionStore = create<AlgorithmSessionStore>(
  (set, get) => ({
    ...DEFAULT_PREFERENCES,
    hydrated: false,
    hydrateFromStorage: () => {
      if (get().hydrated) return
      const stored = readStoredPreferences()
      set({ ...stored, hydrated: true })
    },
    setSpeed: (speed) => {
      set({ speed })
      const {
        preferredRenderer,
        preferredRendererByAlgorithm,
        selectedLanguage,
        viewMode,
        pauseAtCheckpoints,
      } = get()
      persistPreferences({
        speed,
        preferredRenderer,
        preferredRendererByAlgorithm,
        selectedLanguage,
        viewMode,
        pauseAtCheckpoints,
      })
    },
    setPreferredRenderer: (preferredRenderer, algorithmId) => {
      const nextByAlgorithm = algorithmId
        ? { ...get().preferredRendererByAlgorithm, [algorithmId]: preferredRenderer }
        : get().preferredRendererByAlgorithm
      set({
        preferredRenderer,
        preferredRendererByAlgorithm: nextByAlgorithm,
      })
      const { speed, selectedLanguage, viewMode, pauseAtCheckpoints } = get()
      persistPreferences({
        speed,
        preferredRenderer,
        preferredRendererByAlgorithm: nextByAlgorithm,
        selectedLanguage,
        viewMode,
        pauseAtCheckpoints,
      })
    },
    setSelectedLanguage: (selectedLanguage) => {
      set({ selectedLanguage })
      const {
        speed,
        preferredRenderer,
        preferredRendererByAlgorithm,
        viewMode,
        pauseAtCheckpoints,
      } = get()
      persistPreferences({
        speed,
        preferredRenderer,
        preferredRendererByAlgorithm,
        selectedLanguage,
        viewMode,
        pauseAtCheckpoints,
      })
    },
    setViewMode: (viewMode) => {
      set({ viewMode })
      const {
        speed,
        preferredRenderer,
        preferredRendererByAlgorithm,
        selectedLanguage,
        pauseAtCheckpoints,
      } = get()
      persistPreferences({
        speed,
        preferredRenderer,
        preferredRendererByAlgorithm,
        selectedLanguage,
        viewMode,
        pauseAtCheckpoints,
      })
    },
    setPauseAtCheckpoints: (pauseAtCheckpoints) => {
      set({ pauseAtCheckpoints })
      const {
        speed,
        preferredRenderer,
        preferredRendererByAlgorithm,
        selectedLanguage,
        viewMode,
      } = get()
      persistPreferences({
        speed,
        preferredRenderer,
        preferredRendererByAlgorithm,
        selectedLanguage,
        viewMode,
        pauseAtCheckpoints,
      })
    },
  }),
)
