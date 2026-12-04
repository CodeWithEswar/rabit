import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 20.3.09 — Two Pointers Visualizer, Explorers & Themes E2E", () => {
  test("verifies docs explorers, pair sum, container water, cycle graph, mobile viewport, and themes", async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    // 1. Documentation route + interactive MDX explorers
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/docs/algorithms/arrays/two-pointers", {
      waitUntil: "domcontentloaded",
    })
    await expect(
      page.getByRole("heading", { name: "Two Pointers", exact: true }),
    ).toBeVisible()
    await expect(
      page.getByText("Opposite-Direction Convergence", { exact: true }),
    ).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "two-pointers-docs-desktop.png"),
      fullPage: false,
    })

    // 2. Algorithm Lab — Default Sorted Pair Sum ([1,2,4,6,9,11,14], T=13 -> [1,5])
    await page.goto("/algorithms/arrays/two-pointers", {
      waitUntil: "domcontentloaded",
    })
    const viz = page.getByTestId("two-pointers-visualization")
    await expect(viz).toBeVisible()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/A\[1\] \+ A\[5\] = 13/i)
    await viz.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "two-pointers-pair-sum.png"),
      fullPage: false,
    })

    // 3. Switch to Container With Most Water
    await page.getByRole("combobox", { name: "Learning mode" }).first().click()
    await page.getByRole("option", { name: /Container With Most Water/i }).click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/bestArea = 49/i)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "two-pointers-container-water.png"),
      fullPage: false,
    })

    // 4. Switch to Floyd Cycle Detection & verify Successor Graph
    await page.getByRole("combobox", { name: "Learning mode" }).first().click()
    await page.getByRole("option", { name: /Floyd Cycle Detection/i }).click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByLabel("Successor pointer graph")).toBeVisible()
    await expect(viz).toContainText(/entry = 2, L = 4/i)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "two-pointers-cycle-detection.png"),
      fullPage: false,
    })

    // 5. Switch to Light Mode & capture desktop light theme
    const html = page.locator("html")
    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "light")
      document.documentElement.style.colorScheme = "light"
    })
    await expect(html).toHaveAttribute("data-theme", "light")
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "two-pointers-light-theme.png"),
      fullPage: false,
    })

    // 6. Switch back to Dark & check 375x812 Mobile Viewport for horizontal overflow
    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "dark")
      document.documentElement.style.colorScheme = "dark"
    })
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto("/algorithms/arrays/two-pointers", {
      waitUntil: "domcontentloaded",
    })
    await expect(viz).toBeVisible()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/A\[1\] \+ A\[5\] = 13/i)
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2,
    )
    expect(mobileOverflow).toBe(false)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "two-pointers-mobile.png"),
      fullPage: false,
    })

    expect(consoleErrors).toEqual([])
  })
})
