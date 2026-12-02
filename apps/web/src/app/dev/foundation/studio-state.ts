"use client"

import { browserStorage, versionedStore } from "@rabit/foundation/storage"
import { useSyncExternalStore } from "react"
import { z } from "zod"

export const panels = [
  ["overview", "Overview", "monitor"],
  ["surfaces", "Surfaces", "monitor"],
  ["forms", "Forms and workflows", "task"],
  ["tables", "Data tables", "sort"],
  ["collections", "Collections", "folder"],
  ["files", "File management", "upload"],
  ["feedback", "Overlays and feedback", "bell"],
  ["storage", "Storage and preferences", "settings"],
] as const
export type StudioPanel = (typeof panels)[number][0]

const density = z.enum(["compact", "comfortable", "spacious"])

export const previewConfig = z.object({
  theme: z.string().max(64),
  font: z.string().max(64),
  radius: z.number().int().min(0).max(24).nullable(),
  density,
  variant: z.enum(["flat", "raised", "inset", "framed", "elevated"]),
  actionSize: z.enum(["sm", "md", "lg"]),
  actionState: z.enum(["ready", "disabled", "loading", "error"]),
})
export type PreviewConfig = z.infer<typeof previewConfig>
export const initialPreview: PreviewConfig = {
  theme: "",
  font: "",
  radius: null,
  density: "comfortable",
  variant: "raised",
  actionSize: "md",
  actionState: "ready",
}

const preferenceSchema = z.object({
  density,
  view: z.enum(["list", "grid"]),
  recent: z.array(z.string().max(64)).max(8),
  columns: z.partialRecord(z.enum(["title", "category", "width"]), z.boolean()),
})
const storage = browserStorage()
const noSubscription = () => () => {}

export function useStudioMounted() {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  )
}

const preferenceKey = "rabit-foundation-studio"
const preferences = versionedStore({
  storage,
  key: preferenceKey,
  version: 1,
  schema: preferenceSchema,
  defaults: { density: "comfortable", view: "grid", recent: [], columns: {} },
})

export function useStudioPreferences() {
  useSyncExternalStore(
    preferences.subscribe,
    () => storage.read(preferenceKey),
    () => null,
  )
  return preferences.read()
}

export const updatePreferences = preferences.update
export const resetPreferences = preferences.reset
export const studioStorage = storage
