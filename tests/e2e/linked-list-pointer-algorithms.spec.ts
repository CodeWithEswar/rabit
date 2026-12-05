import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phases 20.4.05–20.4.07 — Find Middle Node, Floyd's Cycle Detection & Cycle Removal E2E", () => {
  test("verifies hub routes and all 3 new documentation pages with zero overflow", async ({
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
    await expect(page.getByText("Find Middle Node").first()).toBeVisible()
    await expect(page.getByText("Floyd's Cycle Detection").first()).toBeVisible()
    await expect(page.getByText("Cycle Removal").first()).toBeVisible()

    for (const slug of ["find-middle-node", "cycle-detection", "cycle-removal"]) {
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

  test("verifies Find Middle Node policies, strategies, timeline seek & views", async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const pageErrors: string[] = []
    page.on("pageerror", (err) => pageErrors.push(err.message))

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/algorithms/linked-lists/find-middle-node", {
      waitUntil: "domcontentloaded",
    })

    const viz = page.getByTestId("ll-find-middle-node-visualization")
    await expect(viz).toBeVisible()
    await expect(page.getByRole("button", { name: "Jump to end" }).first()).toBeEnabled({
      timeout: 25_000,
    })
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByTestId("ll-kpi-primary-node")).toHaveText("N3")
    await expect(page.getByTestId("ll-apply-result-btn")).toHaveCount(0)

    // Switch to Even Length preset [10, 20, 30, 40, 50, 60] -> run trace -> second policy gives N4, first gives N3
    await page.getByRole("combobox", { name: "Input preset" }).first().click()
    await page.getByRole("option", { name: /Middle Even/i }).click()
    await page.getByRole("button", { name: "Run trace" }).first().click()
    await expect(page.getByRole("button", { name: "Jump to end" }).first()).toBeEnabled({
      timeout: 25_000,
    })
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByTestId("ll-kpi-primary-node")).toHaveText("N4")

    await page
      .getByRole("combobox", { name: "Even-length middle policy" })
      .first()
      .click()
    await page.getByRole("option", { name: /First Middle/i }).click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByTestId("ll-kpi-primary-node")).toHaveText("N3")

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-find-middle-desktop.png"),
      fullPage: false,
    })

    expect(pageErrors).toEqual([])
  })

  test("verifies Floyd Cycle Detection vs Visited Map, modular lab & timeline seek", async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const pageErrors: string[] = []
    page.on("pageerror", (err) => pageErrors.push(err.message))

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/algorithms/linked-lists/cycle-detection", {
      waitUntil: "domcontentloaded",
    })

    const viz = page.getByTestId("ll-cycle-detection-visualization")
    await expect(viz).toBeVisible()
    await expect(page.getByRole("button", { name: "Jump to end" }).first()).toBeEnabled({
      timeout: 25_000,
    })

    // Step 0 must not leak cycle entry before discovery
    await expect(page.getByTestId("ll-kpi-primary-node")).toHaveText("pending")

    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByTestId("ll-kpi-primary-node")).toHaveText("N3")
    await expect(page.getByTestId("ll-modular-lab")).toBeVisible()
    await expect(page.getByTestId("ll-pointer-timeline")).toBeVisible()

    // Switch strategy to Visited Map
    await page
      .getByRole("combobox", { name: /Algorithm variant|Method|Strategy/i })
      .first()
      .click()
    await page.getByRole("option", { name: /Visited Map/i }).click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByTestId("ll-visited-map-inspector")).toBeVisible()

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-cycle-detection-desktop.png"),
      fullPage: false,
    })

    // Clear cycle -> No cycle (linear)
    await page.getByTestId("ll-cycle-toggle-btn").first().click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByTestId("ll-kpi-result")).toContainText(/No cycle/i)

    expect(pageErrors).toEqual([])
  })

  test("verifies Cycle Removal repair, circular confirmation gate & responsive viewports", async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const pageErrors: string[] = []
    page.on("pageerror", (err) => pageErrors.push(err.message))

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/algorithms/linked-lists/cycle-removal", {
      waitUntil: "domcontentloaded",
    })

    const viz = page.getByTestId("ll-cycle-removal-visualization")
    await expect(viz).toBeVisible()
    await expect(page.getByRole("button", { name: "Jump to end" }).first()).toBeEnabled({
      timeout: 25_000,
    })
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByTestId("ll-kpi-primary-node")).toContainText(".next → null")

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-cycle-removal-desktop.png"),
      fullPage: false,
    })

    // Switch topology to Circular Singly and verify confirmation checkbox gates Apply result
    await page
      .getByRole("combobox", { name: "Linked list topology" })
      .first()
      .click()
    await page.getByRole("option", { name: /Circular Singly/i }).click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByTestId("ll-circular-confirm-toggle")).toBeVisible()
    await expect(page.getByTestId("ll-apply-result-btn")).toBeDisabled()

    await page
      .getByTestId("ll-circular-confirm-toggle")
      .locator("input")
      .check()
    await expect(page.getByTestId("ll-apply-result-btn")).toBeEnabled()
    await page.getByTestId("ll-apply-result-btn").click()
    await expect(page.getByTestId("ll-apply-result-btn")).toHaveText("Applied to input")

    // Responsive check across 320px..1440px viewports on /cycle-removal
    for (const vp of [
      { width: 320, height: 568 },
      { width: 375, height: 812 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(vp)
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      )
      expect(overflow, `Overflow at ${vp.width}x${vp.height}`).toBe(false)
    }

    await page.setViewportSize({ width: 375, height: 812 })
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-cycle-removal-mobile.png"),
      fullPage: false,
    })

    expect(pageErrors).toEqual([])
  })
})
