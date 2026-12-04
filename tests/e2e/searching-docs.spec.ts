import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

const SEARCHING_DOC_ROUTES = [
  "/docs/algorithms/searching",
  "/docs/algorithms/searching/fundamentals",
  "/docs/algorithms/searching/complexity-analysis",
  "/docs/algorithms/searching/linear-search",
  "/docs/algorithms/searching/binary-search",
  "/docs/algorithms/searching/jump-search",
  "/docs/algorithms/searching/interpolation-search",
  "/docs/algorithms/searching/exponential-search",
  "/docs/algorithms/searching/fibonacci-search",
  "/docs/algorithms/searching/ternary-search",
  "/docs/algorithms/searching/hash-based-search",
  "/docs/algorithms/searching/comparison-guide",
  "/docs/algorithms/searching/choosing-an-algorithm",
  "/docs/algorithms/searching/interview-questions",
  "/docs/algorithms/searching/practice",
] as const

test.describe("Phase 20.2.09 — Searching Documentation & Knowledge Engine E2E", () => {
  test("verifies all 15 searching doc routes, interactive MDX components, Hash-based Search lab, and responsive layouts", async ({
    page,
  }) => {
    test.setTimeout(120_000)
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    await page.setViewportSize({ width: 1440, height: 900 })

    // 1. All 15 searching documentation pages render cleanly
    for (const route of SEARCHING_DOC_ROUTES) {
      const response = await page.goto(route, { waitUntil: "domcontentloaded" })
      expect(response?.status(), `Non-200 status for ${route}`).toBe(200)
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()
    }

    // 2. Overview directory, asymptotic explorer & comparison matrix
    await page.goto("/docs/algorithms/searching", { waitUntil: "networkidle" })
    await expect(page.getByTestId("searching-directory")).toBeVisible()
    const complexityExplorer = page.getByTestId("search-complexity-explorer")
    await expect(complexityExplorer).toBeVisible()
    await complexityExplorer.getByRole("button", { name: "n = 0" }).click()
    await expect(complexityExplorer).toContainText("n = 0")
    await complexityExplorer.getByRole("button", { name: "n = 4096" }).click()
    await expect(complexityExplorer).toContainText("n = 4096")
    await expect(page.getByTestId("searching-comparison-table")).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "searching-docs-overview.png"),
    })

    // 3. Hash-based Search MDX chapter interactive controls & embed
    await page.goto("/docs/algorithms/searching/hash-based-search", {
      waitUntil: "networkidle",
    })
    const bucketDiagram = page.getByTestId("hash-bucket-diagram")
    await expect(bucketDiagram).toBeVisible()
    await bucketDiagram.getByRole("button", { name: "Linear Probing" }).click()
    await bucketDiagram.getByRole("button", { name: "35" }).click()
    await expect(bucketDiagram).toContainText("-1 (miss)")

    const embed = page.getByLabel("Hash-based Search interactive embed")
    await expect(embed).toBeVisible()
    await embed.getByRole("button", { name: /Next step/i }).click()
    await expect(embed).toContainText(/Step \d+ \/ \d+/)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "searching-hash-doc.png"),
    })

    // 4. Choosing an algorithm interactive assistant
    await page.goto("/docs/algorithms/searching/choosing-an-algorithm", {
      waitUntil: "networkidle",
    })
    const assistant = page.getByTestId("searching-decision-assistant")
    await expect(assistant).toBeVisible()
    await assistant.getByRole("button", { name: /Sorted input: Yes/i }).click()
    await expect(assistant).toContainText("Linear Search")

    // 5. Hash-based Search full Lab visualizer + playback + ViewOptions
    await page.goto("/algorithms/searching/hash-based-search", {
      waitUntil: "networkidle",
    })
    await expect(page.getByTestId("algo-status-badge")).toHaveText(
      /ready|paused|completed/,
      { timeout: 15_000 },
    )
    await expect(
      page.getByRole("heading", { name: "Hash-based Search" }),
    ).toBeVisible()
    await expect(page.getByTestId("hash-bucket-0")).toBeVisible()
    await page
      .getByRole("toolbar", { name: "Execution playback controls" })
      .getByTestId("playback-step-counter")
      .click()
    await page.keyboard.press("End")
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "searching-hash-lab-dark.png"),
    })

    // Light theme check via Rabit Appearance switcher
    await page.getByRole("button", { name: "Appearance", exact: true }).click()
    await page.getByRole("menuitem", { name: "Light", exact: true }).click()
    await expect(page.getByRole("menu", { name: "Appearance" })).toBeHidden()
    await page.waitForTimeout(150)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "searching-hash-lab-light.png"),
    })

    // 6. Global Search Command Center lookup
    await page.keyboard.press("Control+k")
    const cmdDialog = page.getByRole("dialog", { name: /Rabit Command Center/i })
    await expect(cmdDialog).toBeVisible()
    const cmdInput = cmdDialog.getByRole("combobox", {
      name: /Search Rabit or type a command/i,
    })
    await cmdInput.fill("Hash-based Search")
    await expect(
      cmdDialog.getByRole("option").filter({ hasText: /Hash-based Search/i }).first(),
    ).toBeVisible()
    await page.keyboard.press("Escape")

    // 7. Responsive viewport matrix (zero horizontal document overflow)
    for (const vp of [
      { name: "mobile-320", width: 320, height: 568 },
      { name: "mobile-390", width: 390, height: 844 },
      { name: "tablet-768", width: 768, height: 1024 },
      { name: "wide-2560", width: 2560, height: 1440 },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto("/docs/algorithms/searching/hash-based-search", {
        waitUntil: "networkidle",
      })
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow, `Overflow at ${vp.name}`).toBeLessThanOrEqual(2)
      if (vp.name === "mobile-390") {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "searching-hash-doc-mobile.png"),
        })
      }
    }

    expect(consoleErrors).toEqual([])
  })
})
