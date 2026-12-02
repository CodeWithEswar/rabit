"use client"

import { useCallback, useSyncExternalStore } from "react"

export function useMediaQueryMatch(query: string): boolean {
  return useSyncExternalStore(
    useCallback(
      (onStoreChange: () => void) => {
        if (typeof window === "undefined" || !window.matchMedia) {
          return () => {}
        }
        const mq = window.matchMedia(query)
        mq.addEventListener("change", onStoreChange)
        return () => mq.removeEventListener("change", onStoreChange)
      },
      [query],
    ),
    () =>
      typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia(query).matches
        : false,
    () => false,
  )
}

const STORAGE_EVENT_NAME = "rabit-aptitude-local-storage"

export function readLocalStorageJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeLocalStorageJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    window.dispatchEvent(new CustomEvent(STORAGE_EVENT_NAME, { detail: { key } }))
  } catch {
    // Ignore storage write errors
  }
}

export function useLocalStorageValue<T>(
  key: string,
  serializedFallback: string,
): string {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window === "undefined") return () => {}
      const onStorage = (e: StorageEvent) => {
        if (!e.key || e.key === key) onChange()
      }
      const onCustom = (e: Event) => {
        const detail = (e as CustomEvent<{ key?: string }>).detail
        if (!detail?.key || detail.key === key) onChange()
      }
      window.addEventListener("storage", onStorage)
      window.addEventListener(STORAGE_EVENT_NAME, onCustom)
      return () => {
        window.removeEventListener("storage", onStorage)
        window.removeEventListener(STORAGE_EVENT_NAME, onCustom)
      }
    },
    [key],
  )

  return useSyncExternalStore(
    subscribe,
    () => {
      if (typeof window === "undefined") return serializedFallback
      try {
        return window.localStorage.getItem(key) ?? serializedFallback
      } catch {
        return serializedFallback
      }
    },
    () => serializedFallback,
  )
  void (undefined as unknown as T)
}
