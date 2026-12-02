import { describe, expect, it } from "vitest"
import {
  normalizeColor,
  readThemeJson,
  themeJson,
  validateTheme,
} from "../src/lib/theme/schema"
import {
  brandCollection,
  builtInThemes,
  editable,
  exportableTheme,
  preset,
} from "../src/lib/theme/presets"
import {
  contrast,
  generatePalette,
  resolveStyles,
  resolveTheme,
  themeColor,
} from "../src/lib/theme/resolver"
import { importTheme } from "../src/lib/theme/interchange"
import {
  decodeLibrary,
  emptyLibrary,
  maxPersonalThemes,
  selectedTheme,
  startupStyles,
} from "../src/lib/theme/storage"
import {
  fontById,
  fonts,
  supportedWeight,
  validateFontSignature,
} from "../src/lib/theme/fonts"
import {
  recordTheme,
  startHistory,
  stepHistory,
} from "../src/lib/theme/history"

const sample = {
  ...exportableTheme(preset("rabit-black")!),
  id: "my-rabit",
  name: "My Rabit",
}

describe("Theme Studio configuration", () => {
  it("round-trips approved values and migrates version zero", () => {
    const source = {
      ...sample,
      colors: { background: "hsl(210 50% 20%)" },
      fonts: { code: { family: "jetbrains-mono", size: 16 } },
      cursor: { enabled: false },
    }
    const valid = validateTheme(readThemeJson(themeJson(source)))
    expect(valid.success).toBe(true)
    if (valid.success) expect(valid.data.colors?.background).toBe("#1a334d")
    expect(validateTheme({ ...source, version: 0 }).data?.version).toBe(1)
    expect(validateTheme({ ...source, version: 42 }).success).toBe(false)
  })

  it("rejects unsafe keys, unknown variables, arbitrary CSS and unsafe bounds", () => {
    expect(() => readThemeJson('{"__proto__":{"polluted":true}}')).toThrow(
      "unsupported property",
    )
    expect(() => readThemeJson(" ".repeat(192001))).toThrow("192 KB")
    for (const extra of [
      { style: "body{}" },
      { colors: { "--background": "#123456" } },
      { colors: { background: "url(https://example.org/theme.css)" } },
      { colors: { foreground: "var(--red)" } },
      { motion: { duration: 100000 } },
      { fonts: { code: { family: "https://example.org/font.woff2" } } },
      { layout: { sidebarWidth: 1200 } },
    ])
      expect(validateTheme({ ...sample, ...extra }).success).toBe(false)
  })

  it("preserves the two baseline appearances and resolves compatible inheritance", () => {
    expect(
      builtInThemes.filter((theme) => theme.collection !== brandCollection),
    ).toHaveLength(23)
    expect(Object.isFrozen(preset("nord")?.colors)).toBe(true)
    expect(resolveStyles(exportableTheme(preset("rabit-black")!))).toEqual({})
    expect(resolveStyles(exportableTheme(preset("rabit-white")!))).toEqual({})
    const draft = {
      ...sample,
      baseTheme: "nord",
      colors: { primary: "#86edc8" },
    }
    expect(resolveTheme(draft).colors?.background).toBe("#262c37")
    expect(resolveStyles(draft)).toMatchObject({
      "--primary": "#86edc8",
      "--syntax-keyword": "#81a1c1",
    })
    expect(resolveTheme({ ...draft, appearance: "light" }).baseTheme).toBe(
      "rabit-white",
    )
    expect(resolveTheme({ ...draft, baseTheme: draft.id }).baseTheme).toBe(
      "rabit-black",
    )
  })

  it("includes 85 portable brand presets with readable palettes", () => {
    const themes = builtInThemes.filter(
      (theme) => theme.collection === brandCollection,
    )
    expect(themes).toHaveLength(85)
    expect(new Set(builtInThemes.map((theme) => theme.id)).size).toBe(
      builtInThemes.length,
    )
    for (const theme of themes) {
      const portable = exportableTheme(theme)
      expect(validateTheme(portable).success, theme.name).toBe(true)
      expect(portable.fonts).toEqual(theme.fonts)
      expect(portable.surfaces).toEqual(theme.surfaces)
      expect(portable.syntax).toEqual(theme.syntax)
      for (const font of Object.values(portable.fonts ?? {})) {
        expect(fontById(font.family!), theme.name).toBeDefined()
      }
      const [background, surface, foreground, muted, primary] = theme.palette
      const { primaryForeground, textLink, focusRing } = theme.colors!
      for (const fill of [background!, surface!]) {
        expect(contrast(foreground!, fill), theme.name).toBeGreaterThanOrEqual(
          4.5,
        )
        expect(contrast(muted!, fill), theme.name).toBeGreaterThanOrEqual(4.5)
        expect(contrast(textLink!, fill), theme.name).toBeGreaterThanOrEqual(
          4.5,
        )
      }
      expect(
        contrast(primaryForeground!, primary!),
        theme.name,
      ).toBeGreaterThanOrEqual(4.5)
      expect(
        contrast(focusRing!, background!),
        theme.name,
      ).toBeGreaterThanOrEqual(3)
    }

    const spotify = preset("brand-spotify")!
    const duplicate = editable(spotify)
    expect(duplicate.baseTheme).toBe(spotify.id)
    expect(duplicate.fonts).toEqual(spotify.fonts)
    expect(duplicate.fonts).not.toBe(spotify.fonts)
    expect(resolveStyles(duplicate)["--radius-lg"]).toBe("24px")
    expect(resolveStyles(duplicate)["--syntax-keyword"]).toBe("#44dc7f")
  })

  it("can restore favorites for the complete built-in and personal library", () => {
    const themes = Array.from({ length: maxPersonalThemes }, (_, index) => ({
      ...sample,
      id: "personal-" + index,
    }))
    const favorites = [...builtInThemes, ...themes].map((theme) => theme.id)
    const saved = { ...emptyLibrary, themes, favorites }
    expect(decodeLibrary(JSON.stringify(saved)).favorites).toEqual(favorites)
  })

  it("keeps border settings consistent with the rendered light and dark themes", () => {
    for (const id of [
      "rabit-white",
      "rabit-black",
      "brand-airbnb",
      "brand-sentry",
    ]) {
      const theme = exportableTheme(preset(id)!)
      const edited = {
        ...theme,
        colors: {
          ...theme.colors,
          border: "#8c568f",
          borderInner: "#7a4782",
        },
        surfaces: { borderWidth: 2 },
      }
      const styles = resolveStyles(edited)
      expect(styles).toMatchObject({
        "--border": "#8c568f",
        "--border-inner": "#7a4782",
        "--border-strong": "#8c568f",
        "--control-border": "#8c568f",
        "--border-width": "2px",
      })
      expect(styles["--border-outer"]).toBe(themeColor(edited, "borderSubtle"))
      expect(styles["--border-outer"]).not.toBe(
        resolveStyles(theme)["--border-outer"],
      )
    }

    const white = exportableTheme(preset("rabit-white")!)
    const black = exportableTheme(preset("rabit-black")!)
    expect(themeColor(white, "border")).toBe("#d4d4d8")
    expect(themeColor(black, "border")).toBe("#27272a")
    expect(themeColor(white, "inputBorder")).toBe("#c9c9d0")
    expect(themeColor(black, "inputBorder")).toBe("#34343b")
    const light = exportableTheme(preset("brand-airbnb")!)
    expect(resolveStyles(light)["--control-border"]).toBe(
      themeColor(light, "inputBorder"),
    )
    expect(resolveStyles(light)["--control-border"]).toBe("#cfc4c2")
    expect(
      resolveStyles({
        ...light,
        colors: { ...light.colors, inputBorder: "#9050b0" },
      })["--control-border"],
    ).toBe("#9050b0")
  })

  it("normalizes alpha and OKLCH and creates deterministic bounded palettes", () => {
    expect(normalizeColor("rgba(255,0,0,.5)")).toBe("#ff000080")
    expect(normalizeColor("oklch(0.65 0.19 285)")).toMatch(/^#[a-f\d]{6}$/)
    expect(normalizeColor("hsl(60 100%")).toBeUndefined()
    const generated = generatePalette("#8e82ee", "Complementary", "dark")
    expect(generated).toEqual(
      generatePalette("#8e82ee", "Complementary", "dark"),
    )
    expect(validateTheme({ ...sample, colors: generated }).success).toBe(true)
    expect(
      contrast(generated.foreground, generated.background),
    ).toBeGreaterThan(4.5)
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21)
    expect(contrast("#77777700", "#ffffff")).toBeCloseTo(1)
  })

  it("maps compatible VS Code values and reports unsupported entries", () => {
    const result = importTheme(
      JSON.stringify({
        name: "Imported",
        type: "dark",
        include: "extension.js",
        colors: {
          "editor.background": "#142332",
          "sideBar.foreground": "#ffffff",
          "button.background": "url(fake)",
          "unsupported.property": "#ffffff",
        },
        tokenColors: [
          {
            scope: ["keyword.control", "entity.name.function"],
            settings: { foreground: "#b3aaff" },
          },
        ],
        semanticTokenColors: {
          parameter: { foreground: "#f1f1e7" },
          decorator: "#445566",
        },
      }),
    )
    expect(result.theme.colors).toEqual({
      codeBackground: "#142332",
      sidebarForeground: "#ffffff",
    })
    expect(result.theme.syntax).toMatchObject({
      keyword: "#b3aaff",
      function: "#b3aaff",
      parameter: "#f1f1e7",
    })
    expect(result.unsupported).toEqual([
      "unsupported.property",
      "decorator",
      "include",
    ])
    expect(result.invalid).toEqual(["button.background"])
    expect(importTheme(themeJson(result.theme)).theme).toEqual(result.theme)
  })

  it("loads validated preferences, independent system mappings and safe startup styles", () => {
    const library = {
      ...emptyLibrary,
      themes: [sample],
      active: sample.id,
      system: { dark: "nord", light: "rabit-paper" },
    }
    const loaded = decodeLibrary(JSON.stringify(library))
    expect(selectedTheme(loaded, "dark", "dark")?.id).toBe(sample.id)
    expect(selectedTheme(loaded, "system", "light")?.id).toBe("rabit-paper")
    expect(selectedTheme(loaded, "system", "dark")?.id).toBe("nord")
    expect(
      startupStyles({
        ...sample,
        colors: { background: "#112233" },
        layout: { readingWidth: 700 },
      }),
    ).toEqual({ "--background": "#112233" })
    expect(() => decodeLibrary('{"version":3}')).toThrow()
    expect(decodeLibrary(null)).toEqual(emptyLibrary)
  })

  it("keeps a single undo step for a continuous edit and safely resets comparisons", () => {
    const first = { ...sample, name: "First" }
    const last = { ...sample, name: "Last" }
    const history = recordTheme(
      recordTheme(startHistory(sample), first),
      last,
      true,
    )
    const undone = stepHistory(history, "undo")
    expect(undone.current).toEqual(sample)
    expect(stepHistory(undone, "redo").current).toEqual(last)
  })

  it("uses actual weight ranges and rejects malformed font headers", () => {
    const font = fontById("inter")!
    expect(font.variable).toBe(true)
    expect(supportedWeight(font, 1500)).toBe(900)
    expect(fonts.length).toBeGreaterThanOrEqual(28)
    const bogus = new ArrayBuffer(40)
    new DataView(bogus).setUint32(0, 0x774f4632)
    expect(validateFontSignature(bogus)).toBe(false)
  })

  it("duplicates built-ins without sharing mutable overrides", () => {
    const base = preset("rabit-midnight")!
    const draft = editable(base)
    expect(draft.id).not.toBe(base.id)
    expect(draft.baseTheme).toBe(base.id)
    expect(draft.colors).toBeUndefined()
    expect(resolveStyles(draft)["--background"]).toBe("#0d1223")
  })
})
