"use client"

import { useSyncExternalStore } from "react"
import type { WorkspaceLayoutState } from "./types"

export const workspaceSidebarBounds = {
  min: 220,
  default: 264,
  max: 340,
  collapsed: 56,
} as const

export const secondaryPanelBounds = {
  min: 240,
  default: 280,
  max: 340,
} as const

const STORAGE_KEY = "rabit-workspace-layout-v1"
const CHANGE_EVENT = "rabit-workspace-layout-change"

const defaultState: WorkspaceLayoutState = {
  sidebarCollapsed: false,
  sidebarWidth: workspaceSidebarBounds.default,
  secondaryPanelOpen: true,
  secondaryPanelWidth: secondaryPanelBounds.default,
  focusMode: false,
  expandedNavigationGroups: ["workspace", "developer"],
}

let cachedRaw: string | null = null
let cachedSnapshot: WorkspaceLayoutState = defaultState

export function clampWorkspaceSidebarWidth(width: number): number {
  if (!Number.isFinite(width)) return workspaceSidebarBounds.default
  return Math.max(
    workspaceSidebarBounds.min,
    Math.min(workspaceSidebarBounds.max, Math.round(width)),
  )
}

export function clampSecondaryPanelWidth(width: number): number {
  if (!Number.isFinite(width)) return secondaryPanelBounds.default
  return Math.max(
    secondaryPanelBounds.min,
    Math.min(secondaryPanelBounds.max, Math.round(width)),
  )
}

function parseSnapshot(raw: string | null): WorkspaceLayoutState {
  if (!raw) return defaultState
  try {
    const parsed = JSON.parse(raw) as Partial<WorkspaceLayoutState>
    return {
      sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
      sidebarWidth: clampWorkspaceSidebarWidth(
        typeof parsed.sidebarWidth === "number"
          ? parsed.sidebarWidth
          : workspaceSidebarBounds.default,
      ),
      secondaryPanelOpen:
        typeof parsed.secondaryPanelOpen === "boolean"
          ? parsed.secondaryPanelOpen
          : true,
      secondaryPanelWidth: clampSecondaryPanelWidth(
        typeof parsed.secondaryPanelWidth === "number"
          ? parsed.secondaryPanelWidth
          : secondaryPanelBounds.default,
      ),
      focusMode: false, // Transient per-session focus state never strands users on reload
      expandedNavigationGroups: Array.isArray(parsed.expandedNavigationGroups)
        ? parsed.expandedNavigationGroups.filter(
            (id): id is string => typeof id === "string",
          )
        : defaultState.expandedNavigationGroups,
    }
  } catch {
    return defaultState
  }
}

export function readWorkspaceLayoutState(): WorkspaceLayoutState {
  if (typeof window === "undefined") return defaultState
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === cachedRaw) return cachedSnapshot
    cachedRaw = raw
    const next = parseSnapshot(raw)
    // Preserve transient in-memory focusMode across client transitions
    cachedSnapshot = {
      ...next,
      focusMode: cachedSnapshot.focusMode,
    }
    return cachedSnapshot
  } catch {
    return cachedSnapshot
  }
}

function commitState(
  updater: (prev: WorkspaceLayoutState) => WorkspaceLayoutState,
) {
  const current = readWorkspaceLayoutState()
  const next = updater(current)
  cachedSnapshot = next
  const persisted = {
    sidebarCollapsed: next.sidebarCollapsed,
    sidebarWidth: clampWorkspaceSidebarWidth(next.sidebarWidth),
    secondaryPanelOpen: next.secondaryPanelOpen,
    secondaryPanelWidth: clampSecondaryPanelWidth(next.secondaryPanelWidth),
    expandedNavigationGroups: next.expandedNavigationGroups,
  }
  const serialized = JSON.stringify(persisted)
  cachedRaw = serialized
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized)
  } catch {
    // Ignore private mode storage failure while keeping reactive state.
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(CHANGE_EVENT))
  }
}

export function setSidebarCollapsed(collapsed: boolean) {
  commitState((prev) => ({ ...prev, sidebarCollapsed: collapsed }))
}

export function toggleSidebarCollapsed() {
  commitState((prev) => ({
    ...prev,
    sidebarCollapsed: !prev.sidebarCollapsed,
  }))
}

export function setWorkspaceSidebarWidth(width: number) {
  commitState((prev) => ({
    ...prev,
    sidebarWidth: clampWorkspaceSidebarWidth(width),
  }))
}

export function setSecondaryPanelOpen(open: boolean) {
  commitState((prev) => ({ ...prev, secondaryPanelOpen: open }))
}

export function toggleSecondaryPanel() {
  commitState((prev) => ({
    ...prev,
    secondaryPanelOpen: !prev.secondaryPanelOpen,
  }))
}

export function setWorkspaceFocusMode(enabled: boolean) {
  const current = readWorkspaceLayoutState()
  if (current.focusMode === enabled) return
  cachedSnapshot = { ...current, focusMode: enabled }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(CHANGE_EVENT))
  }
}

export function toggleWorkspaceFocusMode() {
  setWorkspaceFocusMode(!readWorkspaceLayoutState().focusMode)
}

export function toggleNavGroup(groupId: string) {
  commitState((prev) => {
    const exists = prev.expandedNavigationGroups.includes(groupId)
    return {
      ...prev,
      expandedNavigationGroups: exists
        ? prev.expandedNavigationGroups.filter((id) => id !== groupId)
        : [...prev.expandedNavigationGroups, groupId],
    }
  })
}

export function resetWorkspaceLayout() {
  cachedSnapshot = defaultState
  cachedRaw = null
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage removal failure.
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(CHANGE_EVENT))
  }
}

function subscribe(listener: () => void) {
  if (typeof window === "undefined") return () => {}
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key === STORAGE_KEY) listener()
  }
  window.addEventListener(CHANGE_EVENT, listener)
  window.addEventListener("storage", onStorage)
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener)
    window.removeEventListener("storage", onStorage)
  }
}

export function useWorkspaceLayoutState(): WorkspaceLayoutState {
  return useSyncExternalStore(
    subscribe,
    readWorkspaceLayoutState,
    () => defaultState,
  )
}
