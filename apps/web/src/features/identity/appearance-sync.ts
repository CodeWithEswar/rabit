"use client"

import { create } from "zustand"
import { isDirty, useEditor } from "@/components/theme-studio/model"
import type { Appearance } from "@/config/theme"
import type {
  AppearancePreferencesRow,
  UserThemeRow,
} from "@/features/identity/types"
import { builtInThemes, preset } from "@/lib/theme/presets"
import { themeSchema, type RabitTheme } from "@/lib/theme/schema"
import type { ThemeLibrary } from "@/lib/theme/storage"
import { useThemeStudio } from "@/lib/theme/store"

export function parseCloudCustomThemes(
  rows: readonly UserThemeRow[],
): RabitTheme[] {
  const result: RabitTheme[] = []
  for (const row of rows) {
    const raw =
      row.configuration && typeof row.configuration === "object"
        ? { ...(row.configuration as Record<string, unknown>), id: row.id }
        : null
    if (!raw) continue
    const parsed = themeSchema.safeParse(raw)
    if (parsed.success) {
      result.push(parsed.data)
    }
  }
  return result
}

export function hasGuestAppearanceConflict({
  cloudAppearance,
  cloudThemes,
  localPreference,
  localLibrary,
}: {
  cloudAppearance: AppearancePreferencesRow | null
  cloudThemes: readonly UserThemeRow[]
  localPreference: Appearance | undefined
  localLibrary: ThemeLibrary
}): boolean {
  if (!cloudAppearance)
    return localLibrary.themes.length > 0 || !!localLibrary.active

  const cloudMode = cloudAppearance.appearance_mode
  const modeDiffers = !!localPreference && localPreference !== cloudMode

  const cloudActive =
    cloudAppearance.active_custom_theme_id ??
    cloudAppearance.builtin_theme_key ??
    null
  const localActive = localLibrary.active ?? null
  const activeDiffers = localActive !== null && localActive !== cloudActive

  const unsyncedLocalThemes = localLibrary.themes.some(
    (localTheme) =>
      !cloudThemes.some(
        (cloudTheme) =>
          cloudTheme.id === localTheme.id ||
          cloudTheme.name === localTheme.name,
      ),
  )

  return modeDiffers || activeDiffers || unsyncedLocalThemes
}

export function buildCloudAppearanceSyncPayload({
  preference,
  library,
  density,
  expectedRevision,
  force = false,
}: {
  preference: Appearance | undefined
  library: ThemeLibrary
  density: "compact" | "comfortable" | "spacious"
  expectedRevision: number
  force?: boolean
}) {
  const mode: "dark" | "light" | "system" =
    preference === "light" || preference === "dark" || preference === "system"
      ? preference
      : "dark"

  const activeId = library.active
  const activeCustom =
    activeId && !preset(activeId)
      ? library.themes.find((theme) => theme.id === activeId)
      : undefined
  const isUuid =
    !!activeId &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      activeId,
    )

  return {
    preferences: {
      appearanceMode: mode,
      activeCustomThemeId: activeCustom && isUuid ? activeCustom.id : null,
      builtinThemeKey: activeId && preset(activeId) ? activeId : null,
      systemLightThemeKey: library.system.light,
      systemDarkThemeKey: library.system.dark,
      interfaceFontKey: activeCustom?.fonts?.interface?.family ?? null,
      readingFontKey: activeCustom?.fonts?.reading?.family ?? null,
      codeFontKey: activeCustom?.fonts?.code?.family ?? null,
      density,
      expectedRevision,
    },
    customThemes: library.themes,
    favoriteBuiltins: library.favorites.filter((id) =>
      builtInThemes.some((item) => item.id === id),
    ),
    force,
  }
}

export function applyCloudAppearanceToStudio({
  cloudAppearance,
  cloudThemes,
  favoriteBuiltins,
  setPreference,
}: {
  cloudAppearance: AppearancePreferencesRow
  cloudThemes: readonly UserThemeRow[]
  favoriteBuiltins: readonly string[]
  setPreference: (value: Appearance) => void
}) {
  const parsedThemes = parseCloudCustomThemes(cloudThemes)
  useThemeStudio.getState().preview(null)
  useThemeStudio.getState().commit((library) => {
    const mergedThemes = [...parsedThemes]
    for (const localTheme of library.themes) {
      if (!mergedThemes.some((t) => t.id === localTheme.id)) {
        mergedThemes.push(localTheme)
      }
    }
    return {
      ...library,
      active:
        cloudAppearance.active_custom_theme_id ??
        cloudAppearance.builtin_theme_key ??
        null,
      themes: mergedThemes.slice(0, 80),
      favorites: Array.from(
        new Set([...favoriteBuiltins, ...library.favorites]),
      ),
      system: {
        light: cloudAppearance.system_light_theme_key || "rabit-white",
        dark: cloudAppearance.system_dark_theme_key || "rabit-black",
      },
    }
  })

  if (
    cloudAppearance.appearance_mode === "light" ||
    cloudAppearance.appearance_mode === "dark" ||
    cloudAppearance.appearance_mode === "system"
  ) {
    setPreference(cloudAppearance.appearance_mode)
  }
}

export const APPEARANCE_SYNC_CHANNEL = "rabit:appearance-sync"

export interface PendingExternalAppearanceUpdate {
  revision: number
  receivedAt: string
  cloudAppearance: AppearancePreferencesRow
  cloudThemes: readonly UserThemeRow[]
  favoriteBuiltins: readonly string[]
}

export type AppearanceSyncConnectionStatus =
  "idle" | "subscribed" | "syncing" | "external_conflict"

interface AppearanceSyncStoreState {
  status: AppearanceSyncConnectionStatus
  lastKnownRevision: number | null
  pendingExternalUpdate: PendingExternalAppearanceUpdate | null
  setStatus: (status: AppearanceSyncConnectionStatus) => void
  setLastKnownRevision: (revision: number | null) => void
  setPendingExternalUpdate: (
    update: PendingExternalAppearanceUpdate | null,
  ) => void
  dismissPendingUpdate: () => void
}

export const useAppearanceSyncStore = create<AppearanceSyncStoreState>(
  (set) => ({
    status: "idle",
    lastKnownRevision: null,
    pendingExternalUpdate: null,
    setStatus: (status) => set({ status }),
    setLastKnownRevision: (lastKnownRevision) => set({ lastKnownRevision }),
    setPendingExternalUpdate: (pendingExternalUpdate) =>
      set({
        pendingExternalUpdate,
        status: pendingExternalUpdate ? "external_conflict" : "subscribed",
      }),
    dismissPendingUpdate: () =>
      set({ pendingExternalUpdate: null, status: "subscribed" }),
  }),
)

/** Returns true whenever the user has an active preview or unsaved local Studio edit. */
export function hasUnsavedStudioDraft(): boolean {
  const studioDraft = useThemeStudio.getState().draft
  if (studioDraft) return true
  const editor = useEditor.getState()
  if (!editor.history || !editor.original) return false
  return isDirty(editor.history.current, editor.original)
}

export function broadcastAppearanceRevision(revision: number) {
  if (
    typeof window === "undefined" ||
    typeof BroadcastChannel === "undefined"
  ) {
    return
  }
  try {
    const channel = new BroadcastChannel(APPEARANCE_SYNC_CHANNEL)
    channel.postMessage({ type: "appearance:updated", revision })
    channel.close()
  } catch {
    // BroadcastChannel unavailable in restricted contexts
  }
}

export function reconcileRemoteAppearanceUpdate(params: {
  cloudAppearance: AppearancePreferencesRow
  cloudThemes: readonly UserThemeRow[]
  favoriteBuiltins: readonly string[]
  setPreference: (value: Appearance) => void
  forceApply?: boolean
}): "applied" | "deferred_draft" | "stale" {
  const store = useAppearanceSyncStore.getState()
  const incomingRev = params.cloudAppearance.revision ?? 0

  if (
    !params.forceApply &&
    store.lastKnownRevision !== null &&
    incomingRev < store.lastKnownRevision
  ) {
    return "stale"
  }

  if (!params.forceApply && hasUnsavedStudioDraft()) {
    store.setPendingExternalUpdate({
      revision: incomingRev,
      receivedAt: new Date().toISOString(),
      cloudAppearance: params.cloudAppearance,
      cloudThemes: params.cloudThemes,
      favoriteBuiltins: params.favoriteBuiltins,
    })
    return "deferred_draft"
  }

  applyCloudAppearanceToStudio({
    cloudAppearance: params.cloudAppearance,
    cloudThemes: params.cloudThemes,
    favoriteBuiltins: params.favoriteBuiltins,
    setPreference: params.setPreference,
  })
  store.setLastKnownRevision(incomingRev)
  store.setPendingExternalUpdate(null)
  return "applied"
}

export async function fetchAndReconcileCloudAppearance(params: {
  setPreference: (value: Appearance) => void
  forceApply?: boolean
}): Promise<"applied" | "deferred_draft" | "stale" | "unavailable"> {
  const store = useAppearanceSyncStore.getState()
  store.setStatus("syncing")
  try {
    const res = await fetch("/api/identity/appearance", {
      method: "GET",
      cache: "no-store",
    })
    if (!res.ok) {
      store.setStatus("idle")
      return "unavailable"
    }
    const payload = (await res.json()) as {
      preferences?: AppearancePreferencesRow | null
      customThemes?: UserThemeRow[]
      favoriteBuiltins?: string[]
    }
    if (!payload.preferences) {
      store.setStatus("subscribed")
      return "stale"
    }
    const result = reconcileRemoteAppearanceUpdate({
      cloudAppearance: payload.preferences,
      cloudThemes: payload.customThemes ?? [],
      favoriteBuiltins: payload.favoriteBuiltins ?? [],
      setPreference: params.setPreference,
      forceApply: params.forceApply,
    })
    if (result !== "deferred_draft") {
      store.setStatus("subscribed")
    }
    return result
  } catch {
    store.setStatus("idle")
    return "unavailable"
  }
}
