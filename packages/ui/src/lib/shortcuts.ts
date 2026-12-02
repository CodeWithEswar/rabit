"use client"

import { useSyncExternalStore } from "react"

export type RegisteredShortcutId =
  "search" | "toggle-sidebar" | "close-dialog" | "undo" | "redo"

export interface ShortcutDefinition {
  id: RegisteredShortcutId
  label: string
  key: string
  mod?: boolean
  shift?: boolean
  alt?: boolean
}

export const REGISTERED_SHORTCUTS: Readonly<
  Record<RegisteredShortcutId, ShortcutDefinition>
> = {
  search: { id: "search", label: "Search Rabit", key: "K", mod: true },
  "toggle-sidebar": {
    id: "toggle-sidebar",
    label: "Toggle sidebar",
    key: "B",
    mod: true,
  },
  "close-dialog": { id: "close-dialog", label: "Close", key: "Esc" },
  undo: { id: "undo", label: "Undo", key: "Z", mod: true },
  redo: { id: "redo", label: "Redo", key: "Z", mod: true, shift: true },
}

const noopSubscribe = () => () => {}
const detectApplePlatform = () =>
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/.test(navigator.platform)

export function formatShortcutTokens(
  shortcut: string | ShortcutDefinition,
  applePlatform: boolean,
): string[] {
  if (typeof shortcut === "string") {
    const parts = shortcut
      .split("+")
      .map((part) => part.trim())
      .filter(Boolean)
    return parts.map((part) => {
      const normalized = part.toLowerCase()
      if (normalized === "mod" || normalized === "ctrl/cmd") {
        return applePlatform ? "⌘" : "Ctrl"
      }
      if (normalized === "shift") return applePlatform ? "⇧" : "Shift"
      if (normalized === "alt" || normalized === "option") {
        return applePlatform ? "⌥" : "Alt"
      }
      if (normalized === "escape") return "Esc"
      return part.length === 1 ? part.toUpperCase() : part
    })
  }

  const tokens: string[] = []
  if (shortcut.mod) tokens.push(applePlatform ? "⌘" : "Ctrl")
  if (shortcut.shift) tokens.push(applePlatform ? "⇧" : "Shift")
  if (shortcut.alt) tokens.push(applePlatform ? "⌥" : "Alt")
  tokens.push(shortcut.key)
  return tokens
}

export function resolveShortcutDisplay(
  shortcut: string | undefined,
  shortcutId: RegisteredShortcutId | undefined,
  applePlatform: boolean,
): string | null {
  if (shortcutId && shortcutId in REGISTERED_SHORTCUTS) {
    return formatShortcutTokens(
      REGISTERED_SHORTCUTS[shortcutId],
      applePlatform,
    ).join(" ")
  }
  if (shortcut) {
    return formatShortcutTokens(shortcut, applePlatform).join(" ")
  }
  return null
}

export function useShortcutDisplay(
  shortcut?: string,
  shortcutId?: RegisteredShortcutId,
): string | null {
  const isApple = useSyncExternalStore(
    noopSubscribe,
    detectApplePlatform,
    () => false,
  )
  return resolveShortcutDisplay(shortcut, shortcutId, isApple)
}
