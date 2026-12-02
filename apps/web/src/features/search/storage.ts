"use client"

import type {
  PinnedCommandEntry,
  SearchHistoryEntry,
  SearchMode,
} from "./types"

const STORAGE_PREFIX = "rabit-command-center-v1"
const MAX_RECENT_ITEMS = 8
const MAX_PINNED_ITEMS = 8

export interface SearchStorageSnapshot {
  recent: SearchHistoryEntry[]
  pinned: PinnedCommandEntry[]
}

const emptySnapshot: SearchStorageSnapshot = {
  recent: [],
  pinned: [],
}

function resolveKey(scopeId?: string | null): string {
  const cleanScope =
    scopeId && /^[a-zA-Z0-9_-]{1,80}$/.test(scopeId) ? scopeId : "guest"
  return `${STORAGE_PREFIX}:${cleanScope}`
}

export function readSearchStorage(
  scopeId?: string | null,
): SearchStorageSnapshot {
  if (typeof window === "undefined") return emptySnapshot
  try {
    const raw = window.localStorage.getItem(resolveKey(scopeId))
    if (!raw) return emptySnapshot
    const parsed = JSON.parse(raw) as Partial<SearchStorageSnapshot>
    const recent = Array.isArray(parsed.recent)
      ? parsed.recent.filter(
          (entry): entry is SearchHistoryEntry =>
            Boolean(entry) &&
            typeof entry.id === "string" &&
            typeof entry.title === "string" &&
            typeof entry.query === "string",
        )
      : []
    const pinned = Array.isArray(parsed.pinned)
      ? parsed.pinned.filter(
          (entry): entry is PinnedCommandEntry =>
            Boolean(entry) &&
            typeof entry.id === "string" &&
            typeof entry.title === "string",
        )
      : []
    return {
      recent: recent.slice(0, MAX_RECENT_ITEMS),
      pinned: pinned.slice(0, MAX_PINNED_ITEMS),
    }
  } catch {
    return emptySnapshot
  }
}

function writeSearchStorage(
  scopeId: string | null | undefined,
  snapshot: SearchStorageSnapshot,
): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(resolveKey(scopeId), JSON.stringify(snapshot))
  } catch {
    // Ignore storage quota / privacy mode errors gracefully.
  }
}

export function recordSearchHistoryEntry(
  scopeId: string | null | undefined,
  entry: {
    query: string
    itemId?: string
    title: string
    href?: string
    mode: SearchMode
  },
): SearchStorageSnapshot {
  const current = readSearchStorage(scopeId)
  const cleanQuery = entry.query.trim().slice(0, 140)
  const id = entry.itemId ?? `q:${cleanQuery.toLowerCase()}`
  const nextEntry: SearchHistoryEntry = {
    id,
    query: cleanQuery,
    itemId: entry.itemId,
    title: entry.title.slice(0, 120),
    href: entry.href,
    mode: entry.mode,
    timestamp: Date.now(),
  }

  const nextRecent = [
    nextEntry,
    ...current.recent.filter((item) => item.id !== id),
  ].slice(0, MAX_RECENT_ITEMS)

  const updated: SearchStorageSnapshot = {
    recent: nextRecent,
    pinned: current.pinned,
  }
  writeSearchStorage(scopeId, updated)
  return updated
}

export function togglePinnedCommand(
  scopeId: string | null | undefined,
  command: { id: string; title: string; category: string },
): SearchStorageSnapshot {
  const current = readSearchStorage(scopeId)
  const exists = current.pinned.some((item) => item.id === command.id)
  const nextPinned = exists
    ? current.pinned.filter((item) => item.id !== command.id)
    : [
        {
          id: command.id,
          title: command.title,
          category: command.category,
          timestamp: Date.now(),
        },
        ...current.pinned,
      ].slice(0, MAX_PINNED_ITEMS)

  const updated: SearchStorageSnapshot = {
    recent: current.recent,
    pinned: nextPinned,
  }
  writeSearchStorage(scopeId, updated)
  return updated
}

export function clearRecentSearchHistory(
  scopeId?: string | null,
): SearchStorageSnapshot {
  const current = readSearchStorage(scopeId)
  const updated: SearchStorageSnapshot = {
    recent: [],
    pinned: current.pinned,
  }
  writeSearchStorage(scopeId, updated)
  return updated
}

/**
 * Purges search history for a scope or across all Rabit Command Center scopes
 * (called on sign-out so previous users' queries never leak across accounts).
 */
export function clearSearchStorage(scopeId?: string | null): void {
  if (typeof window === "undefined") return
  try {
    if (scopeId) {
      window.localStorage.removeItem(resolveKey(scopeId))
      return
    }
    const keysToRemove: string[] = []
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i)
      if (key?.startsWith(STORAGE_PREFIX)) {
        keysToRemove.push(key)
      }
    }
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key)
    }
  } catch {
    // Ignore storage access errors.
  }
}
