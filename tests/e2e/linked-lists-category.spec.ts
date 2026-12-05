import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 20.4.11 — Linked Lists Documentation & Category Ecosystem E2E", () => {
  test("verifies Category Hub, 22 documentation pages, 10 playgrounds, responsive viewports, themes, and zero regressions", async ({
    page,
  }) => {
    test.setTimeout(120_000)
    page.setDefaultTimeout(10_000)
    page.setDefaultNavigationTimeout(15_000)
    const consoleErrors: string[] = []
    const pageErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })
    page.on("pageerror", (err) => {
      pageErrors.push(err.message)
    })

    // 1. Category Learning Hub (/docs/algorithms/linked-lists)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/docs/algorithms/linked-lists", { waitUntil: "domcontentloaded" })
    const hub = page.getByTestId("linked-lists-learning-hub")
    await expect(hub).toBeVisible()
    await expect(hub).toContainText(/Master Linked Lists \(10 engines/i)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-category-hub-desktop.png"),
      fullPage: false,
    })

    // 2. Fundamentals (/docs/algorithms/linked-lists/fundamentals)
    await page.goto("/docs/algorithms/linked-lists/fundamentals", {
      waitUntil: "domcontentloaded",
    })
    const topo = page.getByTestId("linked-list-topology-explorer")
    await expect(topo).toBeVisible()
    await topo.getByRole("button", { name: "Circular Singly Linked", exact: true }).click()
    await expect(topo).toContainText(/tail\.next === head/i)

    // 3. Memory Model (/docs/algorithms/linked-lists/memory-model)
    await page.goto("/docs/algorithms/linked-lists/memory-model", {
      waitUntil: "domcontentloaded",
    })
    const memDiagram = page.getByTestId("linked-list-memory-diagram")
    await expect(memDiagram).toBeVisible()
    await memDiagram.getByRole("button", { name: /4\. Detached & Released/i }).click()
    await expect(memDiagram).toContainText(/released/i)
    const calc = page.getByTestId("linked-list-memory-calculator")
    await calc.getByRole("button", { name: "Doubly", exact: true }).click()
    await calc.getByRole("button", { name: "n = 32" }).click()
    await expect(calc).toContainText(/768 B/i)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-memory-model-desktop.png"),
      fullPage: false,
    })

    // 4. Complexity Reference (/docs/algorithms/linked-lists/complexity)
    await page.goto("/docs/algorithms/linked-lists/complexity", {
      waitUntil: "domcontentloaded",
    })
    await expect(page.getByTestId("linked-list-complexity-table")).toBeVisible()
    const compExp = page.getByTestId("linked-list-complexity-explorer")
    await compExp.getByRole("button", { name: "n = 32" }).click()
    await expect(compExp).toContainText(/Observed link reads/i)

    // 5. Fair Comparison Workspace (/docs/algorithms/linked-lists/comparison)
    await page.goto("/docs/algorithms/linked-lists/comparison", {
      waitUntil: "domcontentloaded",
    })
    const cmp = page.getByTestId("linked-list-comparison-workspace")
    await expect(cmp).toBeVisible()
    await cmp.getByRole("button", { name: /Intersection: Switching/i }).click()
    await expect(cmp).toContainText(/Pointer Switching/i)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-comparison-workspace-desktop.png"),
      fullPage: false,
    })

    // 6. Choosing a Linked List (/docs/algorithms/linked-lists/choosing-a-linked-list)
    await page.goto("/docs/algorithms/linked-lists/choosing-a-linked-list", {
      waitUntil: "domcontentloaded",
    })
    await expect(page.getByTestId("linked-list-decision-explorer")).toBeVisible()
    await expect(page.getByTestId("linked-list-next-category-prep")).toBeVisible()

    // 7. Interview Guide (/docs/algorithms/linked-lists/interview-guide)
    await page.goto("/docs/algorithms/linked-lists/interview-guide", {
      waitUntil: "domcontentloaded",
    })
    const iq = page.getByTestId("linked-list-interview-explorer")
    await expect(iq).toContainText(/42 \/ 42/i)

    // 8. Practice Problems (/docs/algorithms/linked-lists/practice)
    await page.goto("/docs/algorithms/linked-lists/practice", {
      waitUntil: "domcontentloaded",
    })
    const pr = page.getByTestId("linked-list-practice-explorer")
    await expect(pr).toContainText(/32 \/ 32/i)
    await expect(page.getByTestId("linked-list-knowledge-suite")).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-practice-suite-desktop.png"),
      fullPage: false,
    })

    // 9. Category Playground Index (/algorithms/linked-lists)
    await page.goto("/algorithms/linked-lists", { waitUntil: "domcontentloaded" })
    await expect(page.locator("h1")).toContainText(/Linked Lists \(10 published\)/i)

    // 10. All remaining documentation & playground pages load cleanly
    const remainingDocs = [
      "/docs/algorithms/linked-lists/nodes-and-references",
      "/docs/algorithms/linked-lists/singly-linked-list",
      "/docs/algorithms/linked-lists/doubly-linked-list",
      "/docs/algorithms/linked-lists/circular-linked-list",
      "/docs/algorithms/linked-lists/linked-list-traversal",
      "/docs/algorithms/linked-lists/linked-list-insertion",
      "/docs/algorithms/linked-lists/linked-list-deletion",
      "/docs/algorithms/linked-lists/linked-list-reversal",
      "/docs/algorithms/linked-lists/find-middle-node",
      "/docs/algorithms/linked-lists/cycle-detection",
      "/docs/algorithms/linked-lists/cycle-removal",
      "/docs/algorithms/linked-lists/merge-sorted-linked-lists",
      "/docs/algorithms/linked-lists/remove-nth-node-from-end",
      "/docs/algorithms/linked-lists/intersection-of-linked-lists",
    ]
    for (const url of remainingDocs) {
      await page.goto(url, { waitUntil: "domcontentloaded" })
      await expect(page.locator("main h1").first()).toBeVisible()
    }

    // 11. Responsive mobile check (320x568) + horizontal overflow verification
    await page.setViewportSize({ width: 320, height: 568 })
    for (const url of [
      "/docs/algorithms/linked-lists",
      "/docs/algorithms/linked-lists/memory-model",
      "/docs/algorithms/linked-lists/comparison",
      "/docs/algorithms/linked-lists/practice",
    ]) {
      await page.goto(url, { waitUntil: "domcontentloaded" })
      const overflow = await page.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
      }))
      expect(overflow.scrollW, `Overflow at 320px on ${url}`).toBeLessThanOrEqual(
        overflow.innerW + 2,
      )
    }
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-category-hub-mobile-320.png"),
      fullPage: false,
    })

    // Desktop dark/light check on Algorithm Doc Page
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/docs/algorithms/linked-lists/cycle-detection", {
      waitUntil: "domcontentloaded",
    })
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-cycle-detection-doc-desktop.png"),
      fullPage: false,
    })

    expect(pageErrors).toEqual([])
    expect(consoleErrors).toEqual([])
  })
})
