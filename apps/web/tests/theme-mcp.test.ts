import { afterEach, describe, expect, it } from "vitest"
import {
  applyThemePatch,
  assertSafeAppearanceInput,
  computeProposalDigest,
  computeThemeDiff,
  evaluateThemeAccessibility,
  generateThemePaletteByIntention,
  preset,
  suggestAccessibilityFixes,
} from "@rabit/theme"
import {
  hasUnsavedStudioDraft,
  reconcileRemoteAppearanceUpdate,
  useAppearanceSyncStore,
} from "@/features/identity/appearance-sync"
import { useEditor } from "@/components/theme-studio/model"
import { useThemeStudio } from "@/lib/theme/store"

describe("Phase 16 @rabit/theme Engine, Security & Draft Protection Tests", () => {
  afterEach(() => {
    useThemeStudio.getState().preview(null)
    useEditor.setState({ history: null, original: null, imported: false })
    useAppearanceSyncStore.setState({
      status: "idle",
      lastKnownRevision: null,
      pendingExternalUpdate: null,
    })
  })

  it("generates deterministic intention-based palettes and valid WCAG checks", () => {
    const a = generateThemePaletteByIntention({
      intention: "oled",
      appearance: "dark",
      format: "hex",
    })
    const b = generateThemePaletteByIntention({
      intention: "oled",
      appearance: "dark",
      format: "hex",
    })
    expect(a.tokens).toEqual(b.tokens)
    expect(a.tokens.background).toBe("#000000")
    expect(Object.keys(a.formattedTokens).length).toBeGreaterThan(8)

    const oklch = generateThemePaletteByIntention({
      intention: "monochrome",
      appearance: "light",
      format: "oklch",
    })
    expect(oklch.formattedTokens.background).toMatch(/^oklch\(/)
  })

  it("detects failing WCAG contrast pairs and generates minimal valid fixes", () => {
    const base = preset("rabit-black")!
    const broken = applyThemePatch(base, {
      "colors.background": "#111214",
      "colors.foreground": "#222428",
    })
    const report = evaluateThemeAccessibility(broken)
    expect(report.hasCriticalFailures).toBe(true)
    expect(report.failingCount).toBeGreaterThan(0)

    const suggestions = suggestAccessibilityFixes(broken)
    expect(suggestions.fixCount).toBeGreaterThan(0)
    const patch = Object.fromEntries(
      Object.entries(suggestions.proposedColors).map(([k, v]) => [
        `colors.${k}`,
        v,
      ]),
    )
    const fixed = applyThemePatch(broken, patch)
    const afterReport = evaluateThemeAccessibility(fixed)
    expect(afterReport.failingCount).toBeLessThan(report.failingCount)
  })

  it("computes semantic diffs and tamper-evident proposal digests", async () => {
    const base = preset("rabit-black")!
    const next = applyThemePatch(base, {
      "colors.sidebarBackground": "#101216",
      "surfaces.radius": 14,
    })
    const diff = computeThemeDiff(base, next)
    expect(diff.map((d) => d.path)).toEqual(
      expect.arrayContaining(["colors.sidebarBackground", "surfaces.radius"]),
    )

    const digestA = await computeProposalDigest({
      targetThemeId: null,
      operation: "update_theme_tokens",
      baseRevision: 1,
      changes: diff,
      candidateConfiguration: next,
    })
    const tampered = applyThemePatch(next, {
      "colors.sidebarBackground": "#101217",
    })
    const digestB = await computeProposalDigest({
      targetThemeId: null,
      operation: "update_theme_tokens",
      baseRevision: 1,
      changes: diff,
      candidateConfiguration: tampered,
    })
    expect(digestA).toHaveLength(64)
    expect(digestA).not.toBe(digestB)
  })

  it("rejects prototype pollution keys and unsafe CSS value expressions", () => {
    const evilObj = JSON.parse('{"__proto__":{"polluted":true}}') as unknown
    expect(() => assertSafeAppearanceInput(evilObj)).toThrow(/unsafe/i)
    expect(() =>
      assertSafeAppearanceInput({ background: "url(https://evil.test/x.png)" }),
    ).toThrow(/unsafe/i)
    expect(() =>
      assertSafeAppearanceInput({ border: "expression(alert(1))" }),
    ).toThrow(/unsafe/i)
  })

  it("protects unsaved local Studio drafts from being overwritten by remote updates", () => {
    const base = preset("rabit-black")!
    const edited = applyThemePatch(base, { "colors.background": "#191B20" })
    useEditor.getState().start(base)
    useEditor.getState().change(edited)

    expect(hasUnsavedStudioDraft()).toBe(true)

    let appliedMode = ""
    const outcome = reconcileRemoteAppearanceUpdate({
      cloudAppearance: {
        user_id: "u1",
        appearance_mode: "light",
        active_custom_theme_id: null,
        builtin_theme_key: "rabit-white",
        system_light_theme_key: "rabit-white",
        system_dark_theme_key: "rabit-black",
        interface_font_key: "geist",
        reading_font_key: "geist",
        code_font_key: "geist-mono",
        density: "comfortable",
        revision: 9,
        updated_at: new Date().toISOString(),
      },
      cloudThemes: [],
      favoriteBuiltins: [],
      setPreference: (m) => {
        appliedMode = m
      },
    })

    expect(outcome).toBe("deferred_draft")
    expect(appliedMode).toBe("")
    expect(
      useAppearanceSyncStore.getState().pendingExternalUpdate?.revision,
    ).toBe(9)

    // Once user saves or cleans editor, remote updates apply normally
    useEditor.getState().clean(edited)
    expect(hasUnsavedStudioDraft()).toBe(false)
    const cleanOutcome = reconcileRemoteAppearanceUpdate({
      cloudAppearance: {
        user_id: "u1",
        appearance_mode: "light",
        active_custom_theme_id: null,
        builtin_theme_key: "rabit-white",
        system_light_theme_key: "rabit-white",
        system_dark_theme_key: "rabit-black",
        interfaceFontKey: "geist",
      } as never,
      cloudThemes: [],
      favoriteBuiltins: [],
      setPreference: (m) => {
        appliedMode = m
      },
    })
    expect(cleanOutcome).toBe("applied")
    expect(appliedMode).toBe("light")
  })
})
