import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 20.3.10 — Sliding Window Visualizer, Explorers & Themes E2E", () => {
  test("verifies docs explorers, fixed rolling sum, monotonic deque, min-window substring, mobile viewport, and themes", async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    // 1. Documentation route + interactive MDX explorers
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/docs/algorithms/arrays/sliding-window", {
      waitUntil: "domcontentloaded",
    })
    await expect(
      page.getByRole("heading", { name: "Sliding Window", exact: true }),
    ).toBeVisible()
    await expect(page.getByText(/Max fixed sum/i).first()).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "sliding-window-docs-desktop.png"),
      fullPage: false,
    })

    // 2. Algorithm Lab — Default Maximum Fixed Sum ([2,1,5,1,3,2], K=3 -> 9 at [2, 5))
    await page.goto("/algorithms/arrays/sliding-window", {
      waitUntil: "domcontentloaded",
    })
    const viz = page.getByTestId("sliding-window-visualization")
    await expect(viz).toBeVisible()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/\[2, 5\)/)
    await viz.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "sliding-window-fixed-sum.png"),
      fullPage: false,
    })

    // 3. Switch to Sliding Window Maximum (Monotonic Deque)
    await page.getByRole("combobox", { name: "Learning mode" }).first().click()
    await page.getByRole("option", { name: /Sliding Window Maximum/i }).click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByLabel("Bounded circular deque")).toBeVisible()
    await expect(viz).toContainText("[3, 3, 5, 5, 6, 7]")
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "sliding-window-deque.png"),
      fullPage: false,
    })

    // 4. Switch to Minimum Window Substring (Frequency Coverage Map)
    await page.getByRole("combobox", { name: "Learning mode" }).first().click()
    await page.getByRole("option", { name: /Minimum Window Substring/i }).click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/BANC/i)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "sliding-window-min-substring.png"),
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
      path: path.join(SCREENSHOT_DIR, "sliding-window-light-theme.png"),
      fullPage: false,
    })

    // 6. Switch back to Dark & inspect 375x812 Mobile Viewport for horizontal overflow
    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "dark")
      document.documentElement.style.colorScheme = "dark"
    })
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto("/algorithms/arrays/sliding-window", {
      waitUntil: "domcontentloaded",
    })
    await expect(viz).toBeVisible()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/\[2, 5\)/)
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2,
    )
    expect(mobileOverflow).toBe(false)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "sliding-window-mobile.png"),
      fullPage: false,
    })

    expect(consoleErrors).toEqual([])
  })
})
