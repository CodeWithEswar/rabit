"use client"

import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes"
import { useLayoutEffect, useRef, type ReactNode } from "react"

import {
  appearanceOptions,
  defaultAppearance,
  themeStorageKey,
} from "@/config/theme"
import { themeTarget } from "@/lib/theme/runtime"
import { selectedTheme } from "@/lib/theme/storage"
import { initializeThemeStudio, useThemeStudio } from "@/lib/theme/store"

function StudioRuntime() {
  const { theme, resolvedTheme } = useTheme()
  const engine = useRef<ReturnType<typeof themeTarget> | null>(null)
  useLayoutEffect(() => {
    const root = document.documentElement
    const target = themeTarget(root)
    engine.current = target
    const observer = new MutationObserver(() => {
      if (
        useThemeStudio.getState().draft &&
        root.dataset.theme !== target.currentTone()
      ) {
        root.dataset.theme = target.currentTone()
        root.style.colorScheme = target.currentTone()
      }
    })
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-theme"],
    })
    const release = initializeThemeStudio()
    root.setAttribute("data-theme-motion", "")
    return () => {
      observer.disconnect()
      release()
      target.dispose()
      root.removeAttribute("data-theme-motion")
      engine.current = null
    }
  }, [])

  useLayoutEffect(() => {
    const tone =
      (resolvedTheme ?? document.documentElement.dataset.theme) === "light"
        ? "light"
        : "dark"
    let current: ReturnType<typeof selectedTheme>
    let wasDraft: boolean | undefined
    const apply = ({
      draft,
      library,
    }: ReturnType<typeof useThemeStudio.getState>) => {
      const next = draft ?? selectedTheme(library, theme, tone)
      if (next === current && !!draft === wasDraft) return
      current = next
      wasDraft = !!draft
      engine.current?.apply(next, tone, wasDraft)
    }
    apply(useThemeStudio.getState())
    return useThemeStudio.subscribe(apply)
  }, [theme, resolvedTheme])
  return null
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="data-theme"
      defaultTheme={defaultAppearance}
      enableColorScheme
      enableSystem
      storageKey={themeStorageKey}
      themes={appearanceOptions
        .filter(({ value }) => value !== "system")
        .map(({ value }) => value)}
    >
      <StudioRuntime />
      {children}
    </NextThemesProvider>
  )
}
