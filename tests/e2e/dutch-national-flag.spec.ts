import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 20.3.12 — Dutch National Flag Visualizer, Explorers & Themes E2E", () => {
  test("verifies docs explorers, classic 0/1/2, generalized signed pivot, variants, mobile, Quick Sort three-way, and themes", async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    // 1. Documentation route + interactive MDX explorers
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/docs/algorithms/arrays/dutch-national-flag", {
      waitUntil: "domcontentloaded",
    })
    await expect(
      page.getByRole("heading", { name: "Dutch National Flag", exact: true }),
    ).toBeVisible()
    await expect(page.getByText(/Stability Contrast on Input \[2a, 2b, 0\]/i)).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "dnf-docs-desktop.png"),
      fullPage: false,
    })

    // 2. Algorithm Lab — Classic [2,0,2,1,1,0]
    await page.goto("/algorithms/arrays/dutch-national-flag", {
      waitUntil: "domcontentloaded",
    })
    const viz = page.getByTestId("dnf-visualization")
    await expect(viz).toBeVisible()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/Three-Way Partition Complete/i)
    await expect(viz).toContainText(/low=2 · mid=4 · high=3/i)
    await viz.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "dnf-classic-desktop.png"),
      fullPage: false,
    })

    // 3. Switch to Generalized Signed Partition Mode & Signed Pivot
    await page.getByRole("combobox", { name: "Dutch National Flag mode" }).first().click()
    await page.getByRole("option", { name: /Generalized 3-Way Partition/i }).click()
    const pivotInput = page.getByLabel("Dutch National Flag pivot").first()
    await pivotInput.fill("0")
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/Pivot = 0/i)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "dnf-generalized-pivot.png"),
      fullPage: false,
    })

    // 4. Switch to Light Mode & capture desktop light theme
    const html = page.locator("html")
    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "light")
      document.documentElement.style.colorScheme = "light"
    })
    await expect(html).toHaveAttribute("data-theme", "light")
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "dnf-light-theme.png"),
      fullPage: false,
    })

    // 5. Switch back to Dark & inspect 375x812 + 320x568 Mobile Viewports for overflow
    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "dark")
      document.documentElement.style.colorScheme = "dark"
    })
    for (const vp of [
      { width: 375, height: 812 },
      { width: 320, height: 568 },
    ]) {
      await page.setViewportSize(vp)
      await page.goto("/algorithms/arrays/dutch-national-flag", {
        waitUntil: "domcontentloaded",
      })
      await expect(viz).toBeVisible()
      await page.getByRole("button", { name: "Jump to end" }).first().click()
      await expect(viz).toContainText(/low=2 · mid=4 · high=3/i)
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      )
      expect(overflow).toBe(false)
      if (vp.width === 375) {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "dnf-mobile-375.png"),
          fullPage: false,
        })
      }
    }

    // 6. Quick Sort Three-Way Strategy integration smoke check
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/algorithms/sorting/quick-sort", {
      waitUntil: "domcontentloaded",
    })
    await page.getByRole("combobox", { name: "Algorithm variant" }).first().click()
    await page.getByRole("option", { name: /Three-way \(DNF\) pivot/i }).click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByText(/Three-way \(DNF\)/i).first()).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "quicksort-three-way.png"),
      fullPage: false,
    })

    expect(consoleErrors).toEqual([])
  })
})
