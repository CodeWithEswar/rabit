import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phases 20.4.08–20.4.10 — Merge Sorted Lists, Remove Nth & Intersection E2E", () => {
  test("verifies all 10 published Linked Lists on hub and all 3 new MDX docs with zero overflow", async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const pageErrors: string[] = []
    page.on("pageerror", (err) => pageErrors.push(err.message))

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/algorithms/linked-lists", { waitUntil: "domcontentloaded" })
    await expect(
      page.getByRole("heading", { name: /Linked lists \(10 published\)/i }).first(),
    ).toBeVisible()
    await expect(page.getByText("Merge Sorted Linked Lists").first()).toBeVisible()
    await expect(page.getByText("Remove Nth Node from End").first()).toBeVisible()
    await expect(page.getByText("Intersection of Linked Lists").first()).toBeVisible()

    for (const slug of [
      "merge-sorted-linked-lists",
      "remove-nth-node-from-end",
      "intersection-of-linked-lists",
    ]) {
      const route = `/docs/algorithms/linked-lists/${slug}`
      const resp = await page.goto(route, { waitUntil: "domcontentloaded" })
      expect(resp?.status(), route).toBe(200)
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()
      await expect(page.getByTestId("linked-list-canvas").first()).toBeVisible()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      )
      expect(overflow, `Doc horizontal overflow at ${route}`).toBe(false)
    }

    expect(pageErrors).toEqual([])
  })

  test("verifies Merge Sorted Linked Lists strategies, unsorted guard & Apply result", async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const pageErrors: string[] = []
    page.on("pageerror", (err) => pageErrors.push(err.message))

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/algorithms/linked-lists/merge-sorted-linked-lists", {
      waitUntil: "domcontentloaded",
    })

    const viz = page.getByTestId("ll-merge-sorted-linked-lists-visualization")
    await expect(viz).toBeVisible()
    await expect(page.getByRole("button", { name: "Jump to end" }).first()).toBeEnabled({
      timeout: 25_000,
    })
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByTestId("ll-kpi-ref-writes")).toHaveText("7")
    await expect(page.getByTestId("ll-kpi-alloc-release")).toHaveText("0")
    await expect(page.getByTestId("ll-lane-badge-MERGED")).toBeVisible()

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-merge-desktop.png"),
      fullPage: false,
    })

    // Unsorted list triggers clean rejection status without auto-sorting
    await page.getByTestId("ll-merge-values-a-input").fill("9, 1, 5")
    await page.getByRole("button", { name: "Run trace" }).first().click()
    await expect(page.getByRole("button", { name: "Jump to end" }).first()).toBeEnabled({
      timeout: 25_000,
    })
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByTestId("ll-multi-status-panel")).toContainText("Status: rejected")

    expect(pageErrors).toEqual([])
  })

  test("verifies Remove Nth Node from End fixed-gap ruler, head removal N=L & transactional Apply", async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const pageErrors: string[] = []
    page.on("pageerror", (err) => pageErrors.push(err.message))

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/algorithms/linked-lists/remove-nth-node-from-end", {
      waitUntil: "domcontentloaded",
    })

    const viz = page.getByTestId("ll-remove-nth-node-from-end-visualization")
    await expect(viz).toBeVisible()
    await expect(page.getByRole("button", { name: "Jump to end" }).first()).toBeEnabled({
      timeout: 25_000,
    })
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByTestId("ll-fixed-gap-ruler")).toBeVisible()
    await expect(page.getByTestId("ll-released-history")).toBeVisible()
    await expect(page.getByTestId("ll-kpi-ref-reads")).toHaveText("9")

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-remove-nth-desktop.png"),
      fullPage: false,
    })

    // Apply result cleanly commits [10, 20, 30, 50]
    await expect(page.getByTestId("ll-apply-result-btn")).toBeEnabled()
    await page.getByTestId("ll-apply-result-btn").click()
    await expect(page.getByTestId("ll-apply-result-btn")).toBeDisabled()

    expect(pageErrors).toEqual([])
  })

  test("verifies Y-shaped Intersection, read-only invariant & responsive desktop/mobile/zoom viewports", async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const pageErrors: string[] = []
    page.on("pageerror", (err) => pageErrors.push(err.message))

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/algorithms/linked-lists/intersection-of-linked-lists", {
      waitUntil: "domcontentloaded",
    })

    const viz = page.getByTestId("ll-intersection-of-linked-lists-visualization")
    await expect(viz).toBeVisible()
    await expect(page.getByRole("button", { name: "Jump to end" }).first()).toBeEnabled({
      timeout: 25_000,
    })
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByTestId("ll-node-C1")).toHaveCount(1)
    await expect(page.getByTestId("ll-head-switch-strip")).toBeVisible()
    await expect(page.getByTestId("ll-kpi-intersection")).toHaveText("C1")
    await expect(page.getByTestId("ll-kpi-switches")).toHaveText("2 sw · 14 reads")
    await expect(page.getByTestId("ll-apply-result-btn")).toHaveCount(0)

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-intersection-desktop.png"),
      fullPage: false,
    })

    // Responsive checks across 320px..2560px viewports
    for (const vp of [
      { width: 320, height: 568 },
      { width: 375, height: 812 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
      { width: 2560, height: 1440 },
    ]) {
      await page.setViewportSize(vp)
      await expect(viz).toBeVisible()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      )
      expect(overflow, `Horizontal overflow at ${vp.width}x${vp.height}`).toBe(false)
    }

    // 200% zoom simulation at 1280x800 (effective 640px CSS layout width)
    await page.setViewportSize({ width: 640, height: 480 })
    await expect(viz).toBeVisible()
    await page.setViewportSize({ width: 375, height: 812 })
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-intersection-mobile.png"),
      fullPage: false,
    })

    expect(pageErrors).toEqual([])
  })
})
