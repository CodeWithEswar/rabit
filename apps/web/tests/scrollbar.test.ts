import {
  clampScroll,
  scrollFromThumb,
  scrollbarMetrics,
  scrollbarProgress,
} from "@rabit/ui/lib/scrollbar"
import { expect, it } from "vitest"

it("sizes the thumb proportionally and applies a minimum without exceeding the track", () => {
  expect(scrollbarMetrics(400, 1_000, 200)).toEqual({
    range: 600,
    size: 80,
    travel: 120,
  })
  expect(scrollbarMetrics(100, 20_000, 150)).toEqual({
    range: 19_900,
    size: 32,
    travel: 118,
  })
  expect(scrollbarMetrics(100, 200, 12)).toEqual({
    range: 100,
    size: 12,
    travel: 0,
  })
  expect(scrollbarMetrics(100, 100, 180)).toEqual({
    range: 0,
    size: 180,
    travel: 0,
  })
})

it("maps native scroll offsets and reverses horizontal geometry for RTL", () => {
  expect(clampScroll(-25, 100)).toBe(0)
  expect(scrollbarProgress(25, 100)).toBe(0.25)
  expect(scrollbarProgress(130, 100)).toBe(1)
  expect(scrollbarProgress(20, 0)).toBe(0)
  expect(scrollFromThumb(25, 100, 800)).toBe(200)
  expect(scrollFromThumb(25, 100, 800, true)).toBe(600)
  expect(scrollFromThumb(110, 100, 800, true)).toBe(0)
  expect(scrollFromThumb(0, 0, 800)).toBe(0)
})
