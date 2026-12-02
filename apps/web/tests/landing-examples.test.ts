import { expect, it } from "vitest"
import {
  binarySearchFrames,
  requestFlow,
  sortedValues,
} from "@/lib/landing/examples"

it("finds every real array position and preserves the true absent result", () => {
  sortedValues.forEach((value, index) => {
    const frame = binarySearchFrames(sortedValues, value).at(-1)
    expect(frame).toMatchObject({ outcome: "found", middle: index })
    expect(frame!.comparisons).toBeLessThanOrEqual(4)
  })
  const missing = binarySearchFrames(sortedValues, 26).at(-1)!
  expect(missing.outcome).toBe("missing")
  expect(missing.left).toBeGreaterThan(missing.right)
})

it("routes cache hits and misses through the correct services", () => {
  expect(requestFlow(true)).toEqual([
    "client",
    "gateway",
    "service",
    "cache",
    "service",
    "queue",
  ])
  expect(requestFlow(false)).toEqual([
    "client",
    "gateway",
    "service",
    "cache",
    "database",
    "service",
    "queue",
  ])
})
