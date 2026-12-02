// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { renderToString } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { appearanceOptions, themeStorageKey } from "@/config/theme"
import { useAppearance } from "@/hooks/use-appearance"
import { preset } from "@/lib/theme/presets"
import { useThemeStudio } from "@/lib/theme/store"
import { ThemeProvider } from "@/providers/theme-provider"

function AppearanceControl() {
  const { preference, setPreference } = useAppearance()

  return (
    <fieldset disabled={preference === undefined}>
      <legend>Appearance</legend>
      {appearanceOptions.map(({ value, label }) => (
        <label key={value}>
          <input
            type="radio"
            name="appearance"
            checked={preference === value}
            onChange={() => setPreference(value)}
          />
          {label}
        </label>
      ))}
    </fieldset>
  )
}

function renderTheme() {
  const theme = (
    <ThemeProvider>
      <AppearanceControl />
    </ThemeProvider>
  )
  const container = document.createElement("div")
  container.innerHTML = renderToString(theme)
  document.body.append(container)

  return render(theme, { container, hydrate: true })
}

describe("Solid Bevel theme", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: false,
        media: query,
        addListener: vi.fn(),
        removeListener: vi.fn(),
      })),
    )
  })

  afterEach(() => {
    cleanup()
    localStorage.clear()
    document.documentElement.removeAttribute("data-theme")
    document.documentElement.removeAttribute("style")
    vi.unstubAllGlobals()
  })

  it("defaults to dark on a light system", async () => {
    renderTheme()

    expect(screen.getByRole("radio", { name: "Dark" })).toBeChecked()
    await waitFor(() =>
      expect(document.documentElement).toHaveAttribute("data-theme", "dark"),
    )
    expect(document.documentElement.style.colorScheme).toBe("dark")
  })

  it("persists an explicitly selected appearance and restores it on remount", async () => {
    const firstMount = renderTheme()
    fireEvent.click(screen.getByRole("radio", { name: "Light" }))
    expect(localStorage.getItem(themeStorageKey)).toBe("light")
    firstMount.unmount()

    renderTheme()
    expect(screen.getByRole("radio", { name: "Light" })).toBeChecked()
    await waitFor(() =>
      expect(document.documentElement).toHaveAttribute("data-theme", "light"),
    )
  })

  it("updates the document webicon when switching themes and restores the default icon", async () => {
    const anyIcon = document.createElement("link")
    anyIcon.rel = "icon"
    anyIcon.setAttribute("sizes", "any")
    anyIcon.setAttribute("href", "/assets/rabit/brand/favicon.svg")
    const badgeIcon = document.createElement("link")
    badgeIcon.rel = "icon"
    badgeIcon.setAttribute("sizes", "128x128")
    badgeIcon.setAttribute("href", "/assets/rabit/brand/app-icon.svg")
    document.head.append(anyIcon, badgeIcon)

    try {
      renderTheme()
      await waitFor(() =>
        expect(document.documentElement).toHaveAttribute("data-theme", "dark"),
      )
      expect(anyIcon).toHaveAttribute("href", "/assets/rabit/brand/favicon.svg")
      expect(badgeIcon).toHaveAttribute(
        "href",
        "/assets/rabit/brand/app-icon.svg",
      )

      fireEvent.click(screen.getByRole("radio", { name: "Light" }))
      await waitFor(() =>
        expect(document.documentElement).toHaveAttribute("data-theme", "light"),
      )
      expect(badgeIcon.getAttribute("href")).toMatch(
        /^data:image\/svg\+xml,.*%23fafafa.*%2309090b/,
      )
      expect(anyIcon.getAttribute("href")).toBe(badgeIcon.getAttribute("href"))

      useThemeStudio.getState().preview(preset("brand-apple")!)
      await waitFor(() =>
        expect(badgeIcon.getAttribute("href")).toMatch(
          /^data:image\/svg\+xml,.*%230067cc.*%23ffffff/,
        ),
      )
      useThemeStudio.getState().preview(null)

      fireEvent.click(screen.getByRole("radio", { name: "Dark" }))
      await waitFor(() =>
        expect(document.documentElement).toHaveAttribute("data-theme", "dark"),
      )
      expect(anyIcon).toHaveAttribute("href", "/assets/rabit/brand/favicon.svg")
      expect(badgeIcon).toHaveAttribute(
        "href",
        "/assets/rabit/brand/app-icon.svg",
      )
    } finally {
      anyIcon.remove()
      badgeIcon.remove()
    }
  })
})
