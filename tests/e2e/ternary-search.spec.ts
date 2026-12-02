import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 20.2.07 — Ternary Search E2E & Responsive Matrix", () => {
  test("verifies dual midpoints, three-way partitions, ViewOptions, AlgorithmPlaybackToolbar, first-occurrence & screenshots", async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/algorithms/searching/ternary-search", {
      waitUntil: "networkidle",
    })

    await expect(page.getByTestId("algo-status-badge")).toHaveText(
      /ready|paused|completed/,
      { timeout: 15_000 },
    )
    await expect(
      page.getByRole("heading", { name: "Ternary Search" }),
    ).toBeVisible()

    const stage = page.getByTestId("ternary-search-visualization")
    await expect(stage).toBeVisible()
    await expect(stage.getByTestId("ts-boundary-inspector")).toBeVisible()
    await expect(stage.getByTestId("ts-partition-bar-panel")).toBeVisible()

    // Compact shared playback toolbar & View dropdown
    const toolbar = page.getByRole("toolbar", {
      name: "Execution playback controls",
    })
    await expect(toolbar).toBeVisible()
    await expect(
      page.getByRole("button", { name: "View options" }).first(),
    ).toBeVisible()

    // Step to final frame on Fixture A ([10..100], target 80) -> Found at [7]
    await toolbar.getByTestId("playback-step-counter").click()
    await page.keyboard.press("End")
    await expect(stage.getByText(/Found at \[7\]/)).toBeVisible()
    await expect(stage.getByTestId("ts-partition-history")).toBeVisible()

    await stage.scrollIntoViewIfNeeded()
    await stage.screenshot({
      path: path.join(SCREENSHOT_DIR, "ternary-desktop-canvas.png"),
    })
    const statusPanel = page.getByTestId("ternary-status-panel")
    await statusPanel.scrollIntoViewIfNeeded()
    const statusRect = await statusPanel.boundingBox()
    const firstStatRect = await statusPanel
      .locator(".rabit-algo-grid-metrics > *")
      .first()
      .boundingBox()
    expect(statusRect && firstStatRect).toBeTruthy()
    expect(firstStatRect!.width).toBeLessThan(statusRect!.width * 0.6)
    await statusPanel.screenshot({
      path: path.join(SCREENSHOT_DIR, "ternary-status-panel.png"),
    })
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ternary-desktop-workspace.png"),
    })

    // Toggle View Options without resetting step
    const beforeCounter = await toolbar
      .getByTestId("playback-step-counter")
      .innerText()
    await page.getByRole("button", { name: "View options" }).first().click()
    await page
      .getByRole("menuitemcheckbox", { name: /Show partition history/i })
      .click()
    await expect(stage.getByTestId("ts-partition-history")).toBeHidden()
    await page
      .getByRole("menuitemcheckbox", { name: /Show partition history/i })
      .click()
    await expect(stage.getByTestId("ts-partition-history")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(toolbar.getByTestId("playback-step-counter")).toHaveText(
      beforeCounter,
    )

    // Switch Search mode to First occurrence on duplicates [1,2,4,4,4,4,7,9] -> target 4 returns index 2
    const arrayInput = page
      .getByRole("textbox", { name: "Array values input" })
      .first()
    await arrayInput.fill("1, 2, 4, 4, 4, 4, 7, 9")
    await page.getByLabel("Target value").first().fill("4")
    await page.getByRole("combobox", { name: "Search mode" }).first().click()
    await page.getByRole("option", { name: "First occurrence" }).click()
    await page.getByRole("button", { name: "Run trace" }).first().click()
    await toolbar.getByTestId("playback-step-counter").click()
    await page.keyboard.press("End")
    await expect(stage.getByText(/Found at \[2\]/)).toBeVisible()

    // Unsorted rejection
    await arrayInput.fill("40, 10, 30")
    await expect(
      page.getByText(/Non-decreasing sorted order/i).first(),
    ).toBeVisible()

    expect(consoleErrors).toEqual([])
  })

  test("verifies MDX documentation, explorers, 7-way comparison, knowledge check & responsive matrix", async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto("/docs/algorithms/searching/ternary-search")

    await expect(
      page.getByTestId("ternary-midpoint-explorer").first(),
    ).toBeVisible()
    await expect(
      page.getByTestId("ternary-partition-explorer").first(),
    ).toBeVisible()
    await expect(
      page.getByTestId("ternary-complexity-explorer").first(),
    ).toBeVisible()
    await expect(page.getByTestId("search-algorithm-comparison")).toBeVisible()
    await expect(
      page
        .getByTestId("search-algorithm-comparison")
        .getByRole("columnheader", { name: "Ternary Search" }),
    ).toBeVisible()
    await expect(page.getByText("Diagram unavailable")).toHaveCount(0)

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "ternary-mdx-docs.png"),
    })

    // Knowledge check interactive scoring
    const knowledgeCard = page.getByTestId("knowledge-check-multi")
    await knowledgeCard
      .getByRole("button", { name: /M1 = 3 and M2 = 6/i })
      .click()
    await knowledgeCard
      .getByRole("button", { name: /low = M1 \+ 1 and high = M2 - 1/i })
      .click()
    await knowledgeCard
      .getByRole("button", { name: /\[low, M2 - 1\]/i })
      .click()
    await knowledgeCard
      .getByRole("button", {
        name: /No — fewer iterations/i,
      })
      .click()
    await knowledgeCard.getByRole("button", { name: "Check answers" }).click()
    await expect(knowledgeCard.getByText("Score: 4 / 4")).toBeVisible()

    // Responsive check across key viewports (320px through 2560px)
    for (const vp of [
      { width: 320, height: 568 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1280, height: 720 },
      { width: 1920, height: 1080 },
      { width: 2560, height: 1440 },
    ]) {
      await page.setViewportSize(vp)
      await page.goto("/algorithms/searching/ternary-search")
      await expect(page.getByTestId("algo-status-badge")).toHaveText(
        /ready|paused|completed/,
        { timeout: 15_000 },
      )
      await expect(
        page.getByTestId("ternary-search-visualization"),
      ).toBeVisible()
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      )
      expect(overflow, `Horizontal overflow at ${vp.width}x${vp.height}`).toBe(
        false,
      )
      if (vp.width === 320 || vp.width === 390) {
        const mobileToolbar = page.getByRole("toolbar", {
          name: "Execution playback controls",
        })
        await mobileToolbar.getByTestId("playback-step-counter").click()
        await page.keyboard.press("End")
        const boundaryInspector = page.getByTestId("ts-boundary-inspector")
        await expect(boundaryInspector).toBeVisible()
        const kickerRect = await boundaryInspector
          .locator(".rabit-algo-kicker")
          .first()
          .boundingBox()
        expect(kickerRect).toBeTruthy()
        expect(kickerRect!.width).toBeGreaterThan(120)
        expect(kickerRect!.height).toBeLessThan(48)
        const postStepOverflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth,
        )
        expect(
          postStepOverflow,
          `Post-step overflow at ${vp.width}x${vp.height}`,
        ).toBe(false)
        if (vp.width === 390) {
          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, "ternary-mobile-workspace.png"),
          })
          await boundaryInspector.scrollIntoViewIfNeeded()
          await boundaryInspector.screenshot({
            path: path.join(SCREENSHOT_DIR, "ternary-mobile-active.png"),
          })
        }
      }
      if (vp.width === 768) {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "ternary-tablet-workspace.png"),
        })
      }
    }

    expect(consoleErrors).toEqual([])
  })
})
