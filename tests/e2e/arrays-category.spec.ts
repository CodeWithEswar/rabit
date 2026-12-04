import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 20.3.13 — Array Algorithms Category & 20-Page Ecosystem E2E", () => {
  test("verifies Array Learning Hub, 8 reference guides, 12 playgrounds, responsive views, themes, and regressions", async ({
    page,
  }) => {
    test.setTimeout(240_000)
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    // 1. Category Learning Hub (/docs/algorithms/arrays)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/docs/algorithms/arrays", { waitUntil: "domcontentloaded" })
    const hub = page.getByTestId("arrays-learning-hub")
    await expect(hub).toBeVisible()
    await expect(hub).toContainText(/Master Array Algorithms \(12 engines · 8 guides\)/i)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "arrays-category-hub-desktop.png"),
      fullPage: false,
    })

    // 2. Array Memory Fundamentals (/docs/algorithms/arrays/fundamentals)
    await page.goto("/docs/algorithms/arrays/fundamentals", {
      waitUntil: "domcontentloaded",
    })
    const memExp = page.getByTestId("array-memory-fundamentals-explorer")
    await expect(memExp).toBeVisible()
    await memExp.getByRole("button", { name: /2D Matrix/i }).click()
    await expect(memExp).toContainText(/Row-Major/i)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "arrays-fundamentals-memory.png"),
      fullPage: false,
    })

    // 3. Mathematical Foundations (/docs/algorithms/arrays/mathematical-foundations)
    await page.goto("/docs/algorithms/arrays/mathematical-foundations", {
      waitUntil: "domcontentloaded",
    })
    const mathExp = page.getByTestId("array-math-inverse-explorer")
    await expect(mathExp).toBeVisible()
    await expect(mathExp).toContainText(/sum\(D'\)=0/i)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "arrays-math-foundations.png"),
      fullPage: false,
    })

    // 4. Complexity Reference (/docs/algorithms/arrays/complexity)
    await page.goto("/docs/algorithms/arrays/complexity", {
      waitUntil: "domcontentloaded",
    })
    await expect(page.getByTestId("arrays-complexity-table")).toBeVisible()
    await page.getByTestId("arrays-complexity-explorer").getByRole("button", { name: "n = 128" }).click()
    await expect(page.getByTestId("arrays-complexity-explorer")).toContainText(/8,256/i)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "arrays-complexity-reference.png"),
      fullPage: false,
    })

    // 5. Problem-Based Comparison Workspace (/docs/algorithms/arrays/comparison)
    await page.goto("/docs/algorithms/arrays/comparison", {
      waitUntil: "domcontentloaded",
    })
    const cmp = page.getByTestId("arrays-comparison-workspace")
    await expect(cmp).toBeVisible()
    for (const label of [
      "Range Queries",
      "Range Updates",
      "Pair Sum",
      "Fixed-Window Computation",
      "Array Rotation",
      "Multiple Deletions",
      "Three-Value Sorting",
      "Maximum Subarray",
    ]) {
      await cmp.getByRole("button", { name: label, exact: true }).click()
    }
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "arrays-comparison-workspace.png"),
      fullPage: false,
    })

    // 6. Selection Guide (/docs/algorithms/arrays/choosing)
    await page.goto("/docs/algorithms/arrays/choosing", {
      waitUntil: "domcontentloaded",
    })
    await expect(page.getByTestId("arrays-decision-assistant")).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "arrays-choosing-guide.png"),
      fullPage: false,
    })

    // 7. Interview Preparation (/docs/algorithms/arrays/interview-preparation)
    await page.goto("/docs/algorithms/arrays/interview-preparation", {
      waitUntil: "domcontentloaded",
    })
    await expect(page.getByText(/Why does amortized O\(1\) append NOT mean/i)).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "arrays-interview-prep.png"),
      fullPage: false,
    })

    // 8. Practice Problems 60-Bank (/docs/algorithms/arrays/practice)
    await page.goto("/docs/algorithms/arrays/practice", {
      waitUntil: "domcontentloaded",
    })
    const prac = page.getByTestId("arrays-practice-explorer")
    await expect(prac).toBeVisible()
    await expect(prac).toContainText(/Array Algorithms Practice Bank \(60 \/ 60\)/i)
    await prac.getByRole("button", { name: "Show Hint" }).first().click()
    await prac.getByRole("button", { name: "Show Reference Solution" }).first().click()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "arrays-practice-60.png"),
      fullPage: false,
    })

    // 9. Array Algorithms Roadmap Auth Guard + Light Theme
    await page.goto("/learning/roadmaps/array-algorithms", {
      waitUntil: "domcontentloaded",
    })
    expect(page.url()).toContain("/auth?next=%2Flearning%2Froadmaps%2Farray-algorithms")
    await page.goto("/docs/algorithms/arrays", { waitUntil: "domcontentloaded" })
    await expect(hub).toBeVisible()
    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "light")
      document.documentElement.style.colorScheme = "light"
    })
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "arrays-hub-light-theme.png"),
      fullPage: false,
    })

    // 10. Dark theme restore + Mobile responsiveness (320x568, 375x812) + zero overflow
    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "dark")
      document.documentElement.style.colorScheme = "dark"
    })
    for (const vp of [
      { width: 375, height: 812 },
      { width: 320, height: 568 },
    ]) {
      await page.setViewportSize(vp)
      await page.goto("/docs/algorithms/arrays/comparison", {
        waitUntil: "domcontentloaded",
      })
      await expect(page.getByTestId("arrays-comparison-workspace")).toBeVisible()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      )
      expect(overflow).toBe(false)
      if (vp.width === 375) {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "arrays-mobile-375.png"),
          fullPage: false,
        })
      }
    }

    // 11. Algorithm Lab category + all 20 Array Docs HTTP 200 + Sorting/Searching regression checks
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/algorithms/arrays", { waitUntil: "domcontentloaded" })
    await expect(page.getByText(/Arrays \(12 published\)/i)).toBeVisible()
    for (const route of [
      "/docs/algorithms/arrays",
      "/docs/algorithms/arrays/fundamentals",
      "/docs/algorithms/arrays/array-traversal",
      "/docs/algorithms/arrays/array-insertion",
      "/docs/algorithms/arrays/array-deletion",
      "/docs/algorithms/arrays/array-reversal",
      "/docs/algorithms/arrays/array-rotation",
      "/docs/algorithms/arrays/prefix-sum",
      "/docs/algorithms/arrays/suffix-sum",
      "/docs/algorithms/arrays/difference-array",
      "/docs/algorithms/arrays/two-pointers",
      "/docs/algorithms/arrays/sliding-window",
      "/docs/algorithms/arrays/kadane",
      "/docs/algorithms/arrays/dutch-national-flag",
      "/docs/algorithms/arrays/mathematical-foundations",
      "/docs/algorithms/arrays/complexity",
      "/docs/algorithms/arrays/comparison",
      "/docs/algorithms/arrays/choosing",
      "/docs/algorithms/arrays/interview-preparation",
      "/docs/algorithms/arrays/practice",
    ]) {
      const res = await page.goto(route, { waitUntil: "domcontentloaded" })
      expect(res?.status(), `Non-200 status for ${route}`).toBe(200)
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()
    }
    await page.goto("/docs/algorithms/sorting", { waitUntil: "domcontentloaded" })
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()
    await page.goto("/docs/algorithms/searching", { waitUntil: "domcontentloaded" })
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()

    expect(consoleErrors).toEqual([])
  })
})
