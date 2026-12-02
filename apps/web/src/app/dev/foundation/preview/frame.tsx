"use client"

import { useEffect, useState } from "react"
import { useAppearance } from "@/hooks/use-appearance"
import { defaultThemeId, exportableTheme, preset } from "@/lib/theme/presets"
import { findTheme, selectedTheme } from "@/lib/theme/storage"
import { useThemeStudio } from "@/lib/theme/store"
import { PreviewPanel } from "../panels"
import {
  initialPreview,
  previewConfig,
  useStudioMounted,
  type StudioPanel,
} from "../studio-state"

export function FoundationFrame({ panel }: { panel: StudioPanel }) {
  const mounted = useStudioMounted()
  const [config, setConfig] = useState(initialPreview)
  const library = useThemeStudio((state) => state.library)
  const { preference, resolved } = useAppearance()
  useEffect(() => {
    if (window.parent === window) return
    function receive(event: MessageEvent) {
      if (
        event.source !== window.parent ||
        event.origin !== window.location.origin ||
        event.data?.type !== "rabit-foundation-config"
      )
        return
      const valid = previewConfig.safeParse(event.data.config)
      if (valid.success) setConfig(valid.data)
    }
    window.addEventListener("message", receive)
    window.parent.postMessage("rabit-foundation-ready", window.location.origin)
    return () => {
      window.removeEventListener("message", receive)
      useThemeStudio.getState().preview(null)
    }
  }, [])

  useEffect(() => {
    if (!config.theme && !config.font && config.radius === null) {
      useThemeStudio.getState().preview(null)
      return
    }
    const tone = resolved === "light" ? "light" : "dark"
    const active =
      findTheme(library, config.theme) ??
      selectedTheme(library, preference, tone) ??
      preset(defaultThemeId(tone))
    if (!active) return
    const editable = exportableTheme(active)
    useThemeStudio.getState().preview({
      ...editable,
      surfaces:
        config.radius === null
          ? editable.surfaces
          : { ...editable.surfaces, radius: config.radius },
      fonts: config.font
        ? {
            ...editable.fonts,
            interface: { ...editable.fonts?.interface, family: config.font },
          }
        : editable.fonts,
    })
  }, [config, library, preference, resolved])

  return mounted ? (
    <PreviewPanel panel={panel} config={config} />
  ) : (
    <main className="foundation-preview-page" aria-busy="true">
      <p>Loading preview…</p>
    </main>
  )
}
