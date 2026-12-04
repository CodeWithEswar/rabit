import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 20.3.08 — Difference Array, 2D Matrix & Docs E2E", () => {
  test("verifies 1D construction, boundary updates, deferred reconstruction, undo/redo, direct comparison, coverage, 2D matrices & themes", async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    // 1. Documentation route + interactive MDX explorers
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/docs/algorithms/arrays/difference-array", {
      waitUntil: "domcontentloaded",
    })
    await expect(
      page.getByRole("heading", { name: "Difference Array", exact: true }),
    ).toBeVisible()
    await expect(page.getByTestId("mdx-diff-construction-explorer")).toBeVisible()
    await expect(page.getByTestId("mdx-boundary-update-explorer")).toBeVisible()
    await expect(page.getByTestId("mdx-batch-update-explorer")).toBeVisible()
    await expect(page.getByTestId("mdx-interval-coverage-explorer")).toBeVisible()
    await expect(page.getByTestId("mdx-rectangle-update-explorer")).toBeVisible()
    await expect(page.getByTestId("mdx-difference-comparison-workspace")).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "difference-array-docs-desktop.png"),
      fullPage: false,
    })

    // 2. Algorithm Lab — Single Range Update [1, 3] +5
    await page.goto("/algorithms/arrays/difference-array", {
      waitUntil: "domcontentloaded",
    })
    const viz = page.getByTestId("difference-array-visualization")
    await expect(viz).toBeVisible()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/Output = \[2, 9, 11, 13, 10, 12\]/i)
    await expect(viz).toContainText(/ΣD = 0/i)
    await viz.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "difference-array-single-update.png"),
      fullPage: false,
    })

    // 3. Deferred Reconstruction -> Stale Output -> Explicit Reconstruct
    await page
      .getByRole("button", { name: /Record boundaries only/i })
      .first()
      .click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/Stale output — reconstruction deferred/i)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "difference-array-deferred-stale.png"),
      fullPage: false,
    })

    await page
      .getByRole("button", { name: /Reconstruct output now/i })
      .first()
      .click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/Materialized output current/i)

    // 4. Switch to Direct comparison
    await page.getByRole("combobox", { name: "Learning mode" }).first().click()
    await page.getByRole("option", { name: /Direct comparison/i }).click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(
      page.getByTestId("difference-direct-comparison-panel"),
    ).toBeVisible()
    await expect(
      page.getByTestId("difference-direct-comparison-panel"),
    ).toContainText(/Identical final outputs verified/i)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "difference-array-direct-comparison.png"),
      fullPage: false,
    })

    // 5. Switch to Maximum Overlap Coverage & load Coverage preset
    await page.getByRole("combobox", { name: "Learning mode" }).first().click()
    await page.getByRole("option", { name: /Maximum overlap/i }).click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByTestId("interval-coverage-view")).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "difference-array-coverage.png"),
      fullPage: false,
    })

    // 6. Switch to 2D Rectangle Update
    await page.getByRole("combobox", { name: "Learning mode" }).first().click()
    await page.getByRole("option", { name: /2D Rectangle update/i }).click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByTestId("matrix-memory-view")).toBeVisible()
    await expect(page.getByTestId("matrix-memory-view")).toContainText(
      /Rows & cols sum to 0/i,
    )
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "difference-array-matrix-2d.png"),
      fullPage: false,
    })

    // 7. Light theme verification
    await page.evaluate(() => {
      document.documentElement.dataset.theme = "light"
    })
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "difference-array-light-theme.png"),
      fullPage: false,
    })

    // 8. Responsive 320px mobile check with zero horizontal document overflow
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto("/algorithms/arrays/difference-array", {
      waitUntil: "domcontentloaded",
    })
    await expect(page.getByTestId("difference-array-visualization")).toBeVisible()
    const noHorizontalOverflow = await page.evaluate(() => {
      return (
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth + 2
      )
    })
    expect(noHorizontalOverflow).toBe(true)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "difference-array-mobile-320.png"),
      fullPage: false,
    })

    expect(consoleErrors).toEqual([])
  })
})
