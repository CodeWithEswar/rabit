import { describe, expect, it } from "vitest"
import {
  approach,
  buildMask,
  buildParticleBuffer,
  plateau,
  pointerPosition,
  reduceParticleCount,
  seededRandom,
  storyProgress,
  stride,
} from "@/lib/particles/shapes"

describe("Rabit particle choreography", () => {
  it("samples only opaque title pixels and rejects empty SVG masks", () => {
    const pixels = new Uint8ClampedArray(4 * 3 * 2)
    pixels[3] = 255
    pixels[23] = 200
    const mask = buildMask(pixels, 3, 2)
    expect(mask.coordinates.length).toBe(4)
    expect(mask.coordinates[0]).toBeCloseTo(-2 / 3)
    expect(mask.coordinates[3]).toBeCloseTo(-1 / 3)
    expect(mask.aspect).toBe(1.5)
    expect(() => buildMask(new Uint8ClampedArray(16), 2, 2)).toThrow("empty")
  })

  it("keeps the same grain identities when count changes, with five packed attributes", () => {
    const mask = {
      coordinates: Float32Array.of(-0.4, 0, 0.1, 0.3, 0.6, -0.4),
      aspect: 1,
    }
    const desktop = buildParticleBuffer(mask, mask, 1_500)
    const mobile = buildParticleBuffer(mask, mask, 700)
    expect(desktop.length).toBe(1_500 * stride)
    expect(desktop.subarray(0, mobile.length)).toEqual(mobile)
    expect(desktop.every(Number.isFinite)).toBe(true)
    const random = seededRandom(24)
    const copy = seededRandom(24)
    expect(Array.from({ length: 12 }, random)).toEqual(
      Array.from({ length: 12 }, copy),
    )
    let atmosphere = 0
    for (let offset = 0; offset < desktop.length; offset += stride) {
      if (desktop[offset + 15]! >= 0.02) continue
      atmosphere++
      expect(desktop.slice(offset, offset + 3)).toEqual(
        desktop.slice(offset + 9, offset + 12),
      )
    }
    expect(atmosphere).toBeGreaterThan(12)
  })

  it("holds shapes at chapter boundaries with reversible progress and a fixed endpoint", () => {
    expect(plateau(0.18)).toBe(0)
    expect(plateau(0.5)).toBeCloseTo(0.5)
    expect(plateau(0.83)).toBe(1)
    const stops = [0, 800, 1_880, 2_960]
    const positions = [0, 400, 800, 1_340, 1_880, 2_420, 2_960, 5_200]
    const forward = positions.map((y) => storyProgress(y, stops))
    expect(forward.map((value) => Math.round(value * 10))).toEqual([
      0, 5, 10, 15, 20, 25, 30, 30,
    ])
    expect(positions.reverse().map((y) => storyProgress(y, stops))).toEqual(
      forward.reverse(),
    )
  })

  it("smooths consistently across frame rates and clamps the adaptive population", () => {
    let value = 0
    for (let index = 0; index < 60; index++) value = approach(value, 3, 1 / 60)
    expect(value).toBeCloseTo(approach(0, 3, 1), 8)
    expect(reduceParticleCount(150_000, 150_000)).toBe(123_000)
    expect(reduceParticleCount(60_000, 150_000)).toBe(60_000)
    const viewport = { left: 10, top: 20, width: 200, height: 100 }
    expect(pointerPosition(110, 70, viewport)).toEqual([0, 0])
    expect(pointerPosition(10, 20, viewport)).toEqual([-1, 1])
  })
})
