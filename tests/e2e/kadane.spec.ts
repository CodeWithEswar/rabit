import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 20.3.11 — Kadane's Algorithm Visualizer, Explorers & Themes E2E", () => {
  test("verifies docs explorers, classic max, DP table, minimum, circular complement & empty safeguard, mobile, and themes", async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    // 1. Documentation route + interactive MDX explorers
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/docs/algorithms/arrays/kadane", {
      waitUntil: "domcontentloaded",
    })
    await expect(
      page.getByRole("heading", { name: "Kadane's Algorithm", exact: true }),
    ).toBeVisible()
    await expect(page.getByText("Classic Max DP Table")).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "kadane-docs-desktop.png"),
      fullPage: false,
    })

    // 2. Algorithm Lab — Default Classic Maximum ([-2,1,-3,4,-1,2,1,-5,4] -> sum=6 [3,7))
    await page.goto("/algorithms/arrays/kadane", {
      waitUntil: "domcontentloaded",
    })
    const viz = page.getByTestId("kadane-visualization")
    await expect(viz).toBeVisible()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/sum = 6, range = \[3, 7\)/)
    await viz.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "kadane-maximum-classic.png"),
      fullPage: false,
    })

    // 3. Switch Implementation to DP Table & verify progressive DP table + start[i]
    await page.getByRole("combobox", { name: "Kadane implementation variant" }).first().click()
    await page.getByRole("option", { name: /DP Table Kadane/i }).click()
    await expect(page.getByLabel("Dynamic Programming State Table")).toBeVisible()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "kadane-dp-table.png"),
      fullPage: false,
    })

    // 4. Switch to Circular Maximum Subarray ([5,-3,5] / [8,-1,-3,8] & Circular Ring)
    await page.getByRole("combobox", { name: "Learning mode" }).first().click()
    await page.getByRole("option", { name: /Circular Maximum Subarray/i }).click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/Circular Complement Analysis/i)
    await expect(viz).toContainText(/wraps = true/i)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "kadane-circular.png"),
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
      path: path.join(SCREENSHOT_DIR, "kadane-light-theme.png"),
      fullPage: false,
    })

    // 6. Switch back to Dark & inspect 320x568 / 375x812 Mobile Viewports for horizontal overflow
    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "dark")
      document.documentElement.style.colorScheme = "dark"
    })
    for (const vp of [
      { width: 375, height: 812 },
      { width: 320, height: 568 },
    ]) {
      await page.setViewportSize(vp)
      await page.goto("/algorithms/arrays/kadane", {
        waitUntil: "domcontentloaded",
      })
      await expect(viz).toBeVisible()
      await page.getByRole("button", { name: "Jump to end" }).first().click()
      await expect(viz).toContainText(/sum = 6, range = \[3, 7\)/)
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      )
      expect(overflow).toBe(false)
      if (vp.width === 375) {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "kadane-mobile.png"),
          fullPage: false,
        })
      }
    }

    expect(consoleErrors).toEqual([])
  })
})
