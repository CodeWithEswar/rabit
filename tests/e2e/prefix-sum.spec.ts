import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 20.3.06 — Prefix Sum, Subarray Map, 2D Matrix & Docs E2E", () => {
  test("verifies exclusive/inclusive prefix, cached snapshot reuse, invalid bounds, Subarray K, 2D matrix, themes & responsive views", async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    // 1. Documentation route + explorers
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/docs/algorithms/arrays/prefix-sum", {
      waitUntil: "domcontentloaded",
    })
    await expect(
      page.getByRole("heading", { name: "Prefix Sum", exact: true }),
    ).toBeVisible()
    await expect(page.getByTestId("prefix-construction-studio")).toBeVisible()

    // 2. Interactive Algorithm Workspace — Exclusive Range Query [2, 5] = 17
    await page.goto("/algorithms/arrays/prefix-sum", {
      waitUntil: "domcontentloaded",
    })
    const viz = page.getByTestId("prefix-sum-visualization")
    await expect(viz).toBeVisible()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/Sum: 17/i)
    await viz.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "prefix-sum-range-desktop.png"),
      fullPage: false,
    })

    // Invalid reversed range [5, 2] must disable Run trace cleanly
    await page.getByLabel("Query left endpoint").first().fill("5")
    await page.getByLabel("Query right endpoint").first().fill("2")
    await expect(page.getByRole("button", { name: "Run trace" }).first()).toBeDisabled()
    await page.getByLabel("Query left endpoint").first().fill("0")
    await page.getByLabel("Query right endpoint").first().fill("6")
    await expect(page.getByRole("button", { name: "Run trace" }).first()).toBeEnabled()

    // Cached snapshot O(1) query button avoids rebuild
    const cachedBtn = page.getByRole("button", {
      name: /Execute query on cached prefix O\(1\)/i,
    }).first()
    await expect(cachedBtn).toBeVisible()
    await cachedBtn.click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/Reused cached prefix snapshot/i)
    await expect(viz).toContainText(/inReads 0/i)
    await expect(viz).toContainText(/Sum: 23/i)

    // Switch to Subarray Sum = K
    await page.getByRole("combobox", { name: "Learning mode" }).first().click()
    await page.getByRole("option", { name: /Subarray sum equals K/i }).click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/Matches:/i)
    await viz.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "prefix-sum-subarray-k.png"),
      fullPage: false,
    })

    // Switch to 2D Matrix Prefix
    await page.getByRole("combobox", { name: "Learning mode" }).first().click()
    await page.getByRole("option", { name: /2D Matrix/i }).click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/Rect sum: 28/i)
    await viz.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "prefix-sum-matrix-2d.png"),
      fullPage: false,
    })

    // Light theme check
    await page.evaluate(() => {
      document.documentElement.dataset.theme = "light"
    })
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "prefix-sum-light-theme.png"),
      fullPage: false,
    })

    // Mobile 390px responsiveness check
    await page.setViewportSize({ width: 390, height: 844 })
    await expect
      .poll(async () =>
        viz.evaluate((el) => el.scrollWidth <= el.clientWidth + 2),
      )
      .toBe(true)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "prefix-sum-mobile-390.png"),
      fullPage: false,
    })

    expect(consoleErrors).toEqual([])
  })
})
