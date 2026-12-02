"use client"

import { sanitizeInternalPath } from "@rabit/auth"
import { usePathname, useRouter } from "next/navigation"
import { useCallback, useEffect, useSyncExternalStore } from "react"

interface HistorySnapshot {
  entries: string[]
  index: number
}

const MAX_HISTORY_ENTRIES = 32
const CHANGE_EVENT = "rabit-workspace-history-change"

let historyState: HistorySnapshot = { entries: [], index: -1 }

function emit() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(CHANGE_EVENT))
  }
}

export function recordVisitedRoute(rawPath: string) {
  const safePath = sanitizeInternalPath(rawPath, "/docs")
  const current = historyState.entries[historyState.index]
  if (current === safePath) return

  // If the user navigated cleanly via Back and then clicked a new route, truncate forward stack
  const head = historyState.entries.slice(0, historyState.index + 1)
  head.push(safePath)
  const trimmed =
    head.length > MAX_HISTORY_ENTRIES
      ? head.slice(head.length - MAX_HISTORY_ENTRIES)
      : head
  historyState = {
    entries: trimmed,
    index: trimmed.length - 1,
  }
  emit()
}

export function stepHistory(delta: -1 | 1): string | null {
  const targetIndex = historyState.index + delta
  if (targetIndex < 0 || targetIndex >= historyState.entries.length) {
    return null
  }
  historyState = {
    ...historyState,
    index: targetIndex,
  }
  emit()
  return historyState.entries[targetIndex] ?? null
}

function getSnapshot(): HistorySnapshot {
  return historyState
}

const emptySnapshot: HistorySnapshot = { entries: [], index: -1 }

function subscribe(listener: () => void) {
  if (typeof window === "undefined") return () => {}
  window.addEventListener(CHANGE_EVENT, listener)
  return () => window.removeEventListener(CHANGE_EVENT, listener)
}

export function useWorkspaceHistory(fallbackHref = "/docs") {
  const pathname = usePathname()
  const router = useRouter()
  const snap = useSyncExternalStore(subscribe, getSnapshot, () => emptySnapshot)

  useEffect(() => {
    if (pathname) recordVisitedRoute(pathname)
  }, [pathname])

  const canGoBack = snap.index > 0
  const canGoForward = snap.index >= 0 && snap.index < snap.entries.length - 1

  const goBack = useCallback(() => {
    const dest = stepHistory(-1)
    if (dest) {
      router.push(dest)
      return
    }
    const safeFallback = sanitizeInternalPath(fallbackHref, "/docs")
    if (safeFallback !== pathname) {
      router.push(safeFallback)
    }
  }, [fallbackHref, pathname, router])

  const goForward = useCallback(() => {
    const dest = stepHistory(1)
    if (dest) router.push(dest)
  }, [router])

  return {
    canGoBack,
    canGoForward,
    goBack,
    goForward,
    entries: snap.entries,
    index: snap.index,
  }
}
