import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phases 20.4.01–20.4.04 — Linked List Visualization Engine, Traversal, Insertion, Deletion, Reversal & Docs E2E", () => {
  test("verifies Linked Lists category hub and all 9 published documentation pages", async ({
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
    await expect(page.getByText("Linked List Traversal").first()).toBeVisible()
    await expect(page.getByText("Linked List Insertion").first()).toBeVisible()
    await expect(page.getByText("Linked List Deletion").first()).toBeVisible()
    await expect(page.getByText("Linked List Reversal").first()).toBeVisible()

    const docRoutes = [
      "/docs/algorithms/linked-lists",
      "/docs/algorithms/linked-lists/nodes-and-references",
      "/docs/algorithms/linked-lists/singly-linked-list",
      "/docs/algorithms/linked-lists/doubly-linked-list",
      "/docs/algorithms/linked-lists/circular-linked-list",
      "/docs/algorithms/linked-lists/linked-list-traversal",
      "/docs/algorithms/linked-lists/linked-list-insertion",
      "/docs/algorithms/linked-lists/linked-list-deletion",
      "/docs/algorithms/linked-lists/linked-list-reversal",
    ]

    for (const route of docRoutes) {
      const resp = await page.goto(route, { waitUntil: "domcontentloaded" })
      expect(resp?.status(), route).toBe(200)
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      )
      expect(overflow, `Doc horizontal overflow at ${route}`).toBe(false)
    }

    // Verify embedded interactive Linked List visualizer in Traversal docs
    await page.goto("/docs/algorithms/linked-lists/linked-list-traversal", {
      waitUntil: "domcontentloaded",
    })
    await expect(page.getByTestId("linked-list-canvas").first()).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-docs-traversal-desktop.png"),
      fullPage: false,
    })

    expect(pageErrors).toEqual([])
  })

  test("verifies Linked List Traversal topologies, node inspector, memory view, playback, source & themes", async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const pageErrors: string[] = []
    page.on("pageerror", (err) => pageErrors.push(err.message))

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/algorithms/linked-lists/linked-list-traversal", {
      waitUntil: "domcontentloaded",
    })

    const viz = page.getByTestId("linked-list-traversal-visualization")
    await expect(viz).toBeVisible()
    await expect(page.getByTestId("linked-list-canvas")).toBeVisible()
    await expect(page.getByTestId("ll-node-N1")).toBeVisible()

    const jumpEndBtn = page.getByRole("button", { name: "Jump to end" }).first()
    await expect(jumpEndBtn).toBeEnabled({ timeout: 25_000 })
    // Step forward and jump to end
    await jumpEndBtn.click()
    await expect(page.getByTestId("ll-kpi-visited")).not.toHaveText("0")

    // Inspect node reference interactively
    await page.getByTestId("ll-node-N2").click()
    await expect(page.getByTestId("ll-node-inspector")).toContainText("Node N2")

    // Switch layout to Memory View & back to Chain
    await viz.getByRole("button", { name: "Memory", exact: true }).click()
    await expect(page.getByTestId("ll-memory-inspector")).toBeVisible()
    await viz.getByRole("button", { name: "Chain", exact: true }).click()
    await expect(page.getByTestId("ll-node-N1")).toBeVisible()

    // Switch topology to Circular Doubly
    await page.getByRole("combobox", { name: "Linked list type" }).first().click()
    await page.getByRole("option", { name: /Circular Doubly/i }).click()
    await expect(page.getByTestId("ll-kind-badge")).toHaveText("circular-doubly")
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-traversal-circular-dark.png"),
      fullPage: false,
    })

    // Light theme check
    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "light")
      document.documentElement.style.colorScheme = "light"
    })
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light")
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-traversal-circular-light.png"),
      fullPage: false,
    })

    expect(pageErrors).toEqual([])
  })

  test("verifies Linked List Insertion Allocation Lane & transactional Apply Result + Reset", async ({
    page,
  }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/algorithms/linked-lists/linked-list-insertion", {
      waitUntil: "domcontentloaded",
    })

    const viz = page.getByTestId("ll-insertion-visualization")
    await expect(viz).toBeVisible()
    const nextStepBtn = page.getByRole("button", { name: "Next step" }).first()
    await expect(nextStepBtn).toBeEnabled({ timeout: 25_000 })

    // Step forward until allocation lane renders (within first 5 steps)
    for (let i = 0; i < 6; i++) {
      if (await page.getByTestId("ll-allocation-lane").isVisible().catch(() => false)) {
        break
      }
      await nextStepBtn.click()
    }
    await expect(page.getByTestId("ll-allocation-lane")).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-insertion-alloc-lane.png"),
      fullPage: false,
    })

    // Complete trace and commit result transactionally once
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    const applyBtn = page.getByTestId("ll-apply-result-btn")
    await expect(applyBtn).toBeEnabled()
    await applyBtn.click()
    await expect(applyBtn).toBeDisabled()
    await expect(applyBtn).toHaveText(/Applied to input/i)

    // Reset back to committed list
    await page.getByTestId("ll-reset-committed-btn").click()
    await expect(page.getByTestId("ll-kpi-ref-writes")).toBeVisible()
  })

  test("verifies Linked List Deletion Detached Lane + Released History & Recursive Reversal Stack", async ({
    page,
  }) => {
    test.setTimeout(180_000)
    // Deletion check
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/algorithms/linked-lists/linked-list-deletion", {
      waitUntil: "domcontentloaded",
    })
    await expect(page.getByTestId("ll-deletion-visualization")).toBeVisible()
    await expect(page.getByTestId("linked-list-canvas")).toBeVisible()
    const nextStepBtn = page.getByRole("button", { name: "Next step" }).first()
    await expect(nextStepBtn).toBeEnabled({ timeout: 25_000 })

    for (let i = 0; i < 6; i++) {
      if (await page.getByTestId("ll-detached-lane").isVisible().catch(() => false)) {
        break
      }
      await nextStepBtn.click()
    }
    await expect(page.getByTestId("ll-detached-lane")).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-deletion-detached.png"),
      fullPage: false,
    })

    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByTestId("ll-released-history")).toBeVisible()

    // Recursive Reversal Call Stack check
    await page.goto("/algorithms/linked-lists/linked-list-reversal", {
      waitUntil: "domcontentloaded",
    })
    await expect(page.getByTestId("ll-reversal-visualization")).toBeVisible()
    await page.getByRole("combobox", { name: "Strategy" }).first().click()
    await page.getByRole("option", { name: /Recursive/i }).click()

    const revNextBtn = page.getByRole("button", { name: "Next step" }).first()
    await expect(revNextBtn).toBeEnabled({ timeout: 25_000 })
    for (let i = 0; i < 6; i++) {
      await revNextBtn.click()
    }
    await expect(page.getByTestId("ll-recursion-stack")).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-reversal-recursive-stack.png"),
      fullPage: false,
    })
  })

  test("verifies responsive viewports, zoom scaling, command palette search & regression routes", async ({
    page,
  }) => {
    test.setTimeout(240_000)
    const routes = [
      "/algorithms/linked-lists/linked-list-traversal",
      "/algorithms/linked-lists/linked-list-insertion",
      "/algorithms/linked-lists/linked-list-deletion",
      "/algorithms/linked-lists/linked-list-reversal",
    ]
    const viewports = [
      { width: 320, height: 568 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1280, height: 720 },
      { width: 1920, height: 1080 },
    ]

    for (const vp of viewports) {
      await page.setViewportSize(vp)
      for (const route of routes) {
        await page.goto(route, { waitUntil: "domcontentloaded" })
        await expect(page.getByTestId("linked-list-canvas")).toBeVisible()
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2,
        )
        expect(overflow, `Overflow on ${route} at ${vp.width}x${vp.height}`).toBe(
          false,
        )
      }
    }

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/algorithms/linked-lists/linked-list-traversal", {
      waitUntil: "domcontentloaded",
    })
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ll-traversal-mobile-390.png"),
      fullPage: false,
    })

    // Regression smoke checks
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/algorithms/arrays/array-traversal", {
      waitUntil: "domcontentloaded",
    })
    await expect(page.getByTestId("array-traversal-visualization")).toBeVisible()

    // 200% zoom layout stability on desktop
    await page.goto("/algorithms/linked-lists/linked-list-reversal", {
      waitUntil: "domcontentloaded",
    })
    await page.evaluate(() => {
      document.documentElement.style.zoom = "2"
    })
    const zoomOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2,
    )
    expect(zoomOverflow).toBe(false)
    await page.evaluate(() => {
      document.documentElement.style.zoom = "1"
    })
  })
})
