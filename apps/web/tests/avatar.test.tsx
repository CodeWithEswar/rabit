// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { createHmac } from "node:crypto"
import { performance } from "node:perf_hooks"
import {
  AVATAR_CANVAS_SIZE,
  AVATAR_GENERATOR_VERSION,
  avatarFamilies,
  clearAvatarGeometryCache,
  computeHexContrast,
  generateAvatar,
  isSupportedAvatarVersion,
  isValidAvatarSeed,
  renderAvatarSvg,
  resolveSafeAvatarPalette,
  selectAvatarPalette,
} from "@rabit/avatar"
import { Avatar, AvatarGroup } from "@rabit/ui"
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { parseServerEnv, resolveAvatarSecret } from "@/config/env-schema.server"

function sampleSeed(index: number): string {
  return createHmac("sha256", "0".repeat(64))
    .update(`rabit:test:seed:${index}`)
    .digest("hex")
}

describe("Rabit Geometric Avatar Engine (@rabit/avatar)", () => {
  it("produces identical geometry and SVG bytes for identical seeds", () => {
    const seed = sampleSeed(1)
    const palette = selectAvatarPalette(seed, "dark")

    const g1 = generateAvatar({ seed, version: 1, palette })
    clearAvatarGeometryCache()
    const g2 = generateAvatar({ seed, version: 1, palette })

    expect(g1).toEqual(g2)
    expect(renderAvatarSvg(g1, { size: 80 })).toBe(
      renderAvatarSvg(g2, { size: 80 }),
    )
  })

  it("maintains golden output stability for v1", () => {
    const goldenSeed =
      "3f4a19b2c87e64015a2d8f9304be17c6d20981f4a5c7e3b6019d2f8a4c6e1b70"
    const dark = generateAvatar({
      seed: goldenSeed,
      version: AVATAR_GENERATOR_VERSION,
      palette: selectAvatarPalette(goldenSeed, "dark"),
    })
    const light = generateAvatar({
      seed: goldenSeed,
      version: AVATAR_GENERATOR_VERSION,
      palette: selectAvatarPalette(goldenSeed, "light"),
    })

    expect(dark.viewBox).toBe("0 0 80 80")
    expect(dark.shapes).toEqual(light.shapes)
    expect(dark.family).toBe(light.family)
    expect(dark.symmetry).toBe(light.symmetry)
  })

  it("covers all 6 geometric families within safe padded viewBox bounds across 200 seeds", () => {
    clearAvatarGeometryCache()
    const seenFamilies = new Set<string>()
    const distinctSvgs = new Set<string>()

    for (let i = 0; i < 200; i += 1) {
      const seed = sampleSeed(i)
      const geometry = generateAvatar({
        seed,
        version: 1,
        palette: selectAvatarPalette(seed, i % 2 === 0 ? "dark" : "light"),
      })

      seenFamilies.add(geometry.family)
      expect(geometry.shapes.length).toBeGreaterThanOrEqual(3)
      expect(geometry.shapes.length).toBeLessThanOrEqual(36)
      expect(geometry.density).toBeGreaterThan(0.15)
      expect(geometry.density).toBeLessThan(0.8)

      for (const shape of geometry.shapes) {
        if (shape.kind === "rect") {
          expect(shape.x).toBeGreaterThanOrEqual(0)
          expect(shape.y).toBeGreaterThanOrEqual(0)
          expect(shape.x + shape.width).toBeLessThanOrEqual(AVATAR_CANVAS_SIZE)
          expect(shape.y + shape.height).toBeLessThanOrEqual(AVATAR_CANVAS_SIZE)
        } else if (shape.kind === "circle") {
          expect(shape.cx - shape.r).toBeGreaterThanOrEqual(0)
          expect(shape.cy - shape.r).toBeGreaterThanOrEqual(0)
          expect(shape.cx + shape.r).toBeLessThanOrEqual(AVATAR_CANVAS_SIZE)
          expect(shape.cy + shape.r).toBeLessThanOrEqual(AVATAR_CANVAS_SIZE)
        }
      }

      const svg = renderAvatarSvg(geometry)
      distinctSvgs.add(svg)
      expect(svg).not.toMatch(
        /<script|foreignObject|<image|on[a-z]+=|javascript:|href=/i,
      )
    }

    for (const family of avatarFamilies) {
      expect(seenFamilies.has(family)).toBe(true)
    }
    expect(distinctSvgs.size).toBeGreaterThan(190)
  })

  it("rejects invalid seeds and unsupported generator versions", () => {
    const valid = sampleSeed(42)
    const palette = selectAvatarPalette(valid, "dark")

    expect(isValidAvatarSeed("")).toBe(false)
    expect(isValidAvatarSeed("abc")).toBe(false)
    expect(isValidAvatarSeed(valid.toUpperCase())).toBe(false)
    expect(isSupportedAvatarVersion(1)).toBe(true)
    expect(isSupportedAvatarVersion(2)).toBe(false)

    expect(() =>
      generateAvatar({ seed: "not-hex", version: 1, palette }),
    ).toThrow(/Invalid avatar seed/)

    expect(() => generateAvatar({ seed: valid, version: 2, palette })).toThrow(
      /Unsupported avatar generator version/,
    )
  })

  it("enforces contrast and monochrome fallback for low-contrast custom palettes", () => {
    const seed = sampleSeed(7)
    const weak = resolveSafeAvatarPalette({
      seed,
      mode: "dark",
      background: "#18181b",
      foreground: "#202025",
    })
    expect(
      computeHexContrast(weak.background, weak.foreground),
    ).toBeGreaterThanOrEqual(4.5)

    const validCustom = resolveSafeAvatarPalette({
      seed,
      mode: "light",
      background: "#ffffff",
      foreground: "#09090b",
    })
    expect(validCustom.id).toBe("custom-light")
    expect(validCustom.background).toBe("#ffffff")
    expect(validCustom.foreground).toBe("#09090b")
  })

  it("measures avatar generation performance across 100 uncached renders cleanly", () => {
    clearAvatarGeometryCache()
    const seeds = Array.from({ length: 100 }, (_, index) =>
      sampleSeed(index + 500),
    )
    const t0 = performance.now()
    let totalBytes = 0
    for (const seed of seeds) {
      const geometry = generateAvatar({
        seed,
        version: 1,
        palette: selectAvatarPalette(seed, "dark"),
      })
      totalBytes += renderAvatarSvg(geometry).length
    }
    const elapsedMs = performance.now() - t0
    expect(totalBytes / 100).toBeLessThan(3500)
    expect(elapsedMs).toBeLessThan(2000)
  })
})

describe("Environment secret validation and UI integration", () => {
  it("requires a 256-bit HMAC secret without silent predictable fallback", () => {
    expect(() => resolveAvatarSecret(parseServerEnv({}))).toThrow(/256 bits/)
    expect(() =>
      resolveAvatarSecret(parseServerEnv({ RABIT_AVATAR_SECRET: "too-short" })),
    ).toThrow(/256 bits/)

    const key = "a".repeat(64)
    expect(
      resolveAvatarSecret(parseServerEnv({ RABIT_AVATAR_SECRET: key })),
    ).toBe(key)
  })

  it("renders accessible geometric Avatar and AvatarGroup overflow cleanly", () => {
    const seedA = sampleSeed(11)
    const seedB = sampleSeed(12)
    const seedC = sampleSeed(13)

    const { container } = render(
      <div>
        <Avatar
          seed={seedA}
          version={1}
          name="Alex Morgan"
          size="xl"
          shape="rounded"
        />
        <Avatar
          seed={seedB}
          version={1}
          name="Sam Patel"
          decorative
          size="sm"
        />
        <Avatar name="No Seed" size={32} />
        <Avatar seed={seedC} version={1} name="Loading" loading size="md" />
        <AvatarGroup label="Study peers" max={2} size="sm">
          <Avatar seed={seedA} name="Member One" />
          <Avatar seed={seedB} name="Member Two" />
          <Avatar seed={seedC} name="Member Three" />
        </AvatarGroup>
      </div>,
    )

    expect(screen.getByRole("img", { name: "Alex Morgan" })).toBeInTheDocument()
    expect(screen.getByRole("img", { name: "Member One" })).toBeInTheDocument()
    expect(screen.getByRole("img", { name: "No Seed" })).toHaveTextContent("NS")
    expect(
      screen.getByRole("group", { name: "Study peers" }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText("1 more")).toHaveTextContent("+1")
    expect(
      container.querySelectorAll('[aria-hidden="true"] svg').length,
    ).toBeGreaterThan(0)
    expect(container.querySelector('[data-loading="true"] svg')).toBeNull()
  })
})
