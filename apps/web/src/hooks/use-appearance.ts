"use client"

import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"

import { appearanceOptions, type Appearance } from "@/config/theme"

const subscribe = () => () => {}
const getClientSnapshot = () => true
const getServerSnapshot = () => false

export function useAppearance() {
  const mounted = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  )
  const { theme, resolvedTheme, setTheme } = useTheme()

  return {
    preference: mounted
      ? appearanceOptions.find(({ value }) => value === theme)?.value
      : undefined,
    resolved: mounted ? resolvedTheme : undefined,
    setPreference: (value: Appearance) => setTheme(value),
  }
}
