import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 20.2.05 — Exponential Search E2E & Responsive Matrix", () => {
  test("verifies expansion sequence, candidate interval, nested Binary Search, ViewOptions, AlgorithmPlaybackToolbar & screenshots", async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/algorithms/searching/exponential-search", {
      waitUntil: "networkidle",
    })

    await expect(page.getByTestId("algo-status-badge")).toHaveText(
      /ready|paused|completed/,
      { timeout: 15_000 },
    )
    await expect(
      page.getByRole("heading", { name: "Exponential Search" }),
    ).toBeVisible()
    const stage = page.getByTestId("exponential-search-visualization")
    await expect(stage).toBeVisible()
    await expect(page.getByTestId("exp-arc-svg")).toBeVisible()

    // Compact shared playback toolbar & View dropdown present (no oversized checkbox walls)
    const toolbar = page.getByRole("toolbar", {
      name: "Execution playback controls",
    })
    await expect(toolbar).toBeVisible()
    await expect(
      page.getByRole("button", { name: "View options" }).first(),
    ).toBeVisible()

    // Step to final frame on Fixture A ([10..100], target 70) -> Found at [6]
    await toolbar.getByTestId("playback-step-counter").click()
    await page.keyboard.press("End")
    await expect(stage.getByText(/Found at \[6\]/)).toBeVisible()
    await expect(stage.getByTestId("exp-doubling-inspector")).toContainText(
      "Interval [5, 8]",
    )

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "exponential-desktop-workspace.png"),
    })

    // Toggle View Options without resetting step
    const beforeCounter = await toolbar
      .getByTestId("playback-step-counter")
      .innerText()
    await page.getByRole("button", { name: "View options" }).first().click()
    await page
      .getByRole("menuitemcheckbox", { name: /Show expansion paths/i })
      .click()
    await expect(page.getByTestId("exp-arc-svg")).toBeHidden()
    await page
      .getByRole("menuitemcheckbox", { name: /Show expansion paths/i })
      .click()
    await expect(page.getByTestId("exp-arc-svg")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(toolbar.getByTestId("playback-step-counter")).toHaveText(
      beforeCounter,
    )

    // Switch Search mode to First occurrence on duplicates [1,2,3,4,7,7,7,7,7,9] -> target 7 returns index 4
    const arrayInput = page
      .getByRole("textbox", { name: "Array values input" })
      .first()
    await arrayInput.fill("1, 2, 3, 4, 7, 7, 7, 7, 7, 9")
    await page.getByLabel("Target value").first().fill("7")
    await page.getByRole("combobox", { name: "Search mode" }).first().click()
    await page.getByRole("option", { name: "First occurrence" }).click()
    await page.getByRole("button", { name: "Run trace" }).first().click()
    await toolbar.getByTestId("playback-step-counter").click()
    await page.keyboard.press("End")
    await expect(stage.getByText(/Found at \[4\]/)).toBeVisible()

    // Unsorted rejection
    await arrayInput.fill("20, 5, 30")
    await expect(
      page.getByText(/Non-decreasing sorted order/i).first(),
    ).toBeVisible()

    expect(consoleErrors).toEqual([])
  })

  test("verifies MDX documentation, explorers, 5-way comparison, knowledge check & responsive widths", async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto("/docs/algorithms/searching/exponential-search")

    await expect(
      page.getByTestId("exponential-complexity-explorer").first(),
    ).toBeVisible()
    await expect(page.getByTestId("search-algorithm-comparison")).toBeVisible()
    await expect(
      page.getByRole("columnheader", { name: "Exponential Search" }),
    ).toBeVisible()

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "exponential-mdx-docs.png"),
    })

    // Answer all knowledge check questions and submit
    const knowledgeCard = page.getByTestId("knowledge-check-multi")
    await knowledgeCard
      .getByRole("button", { name: /\[5, 8\] \(low = floor\(8 \/ 2\) \+ 1/i })
      .click()
    await knowledgeCard
      .getByRole("button", {
        name: /Stop expansion without reading a\[16\]/i,
      })
      .click()
    await knowledgeCard
      .getByRole("button", {
        name: /Beats Binary Search when target appears near index 0/i,
      })
      .click()
    await knowledgeCard.getByRole("button", { name: "Check answers" }).click()
    await expect(knowledgeCard.getByText("Score: 3 / 3")).toBeVisible()
    await expect(
      knowledgeCard.getByText(/a\[4\] = 50 was already proven < 70/i),
    ).toBeVisible()

    // Responsive check across viewports
    for (const vp of [
      { width: 320, height: 568 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1280, height: 720 },
      { width: 2560, height: 1440 },
    ]) {
      await page.setViewportSize(vp)
      await page.goto("/algorithms/searching/exponential-search")
      await expect(
        page.getByTestId("exponential-search-visualization"),
      ).toBeVisible()
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      )
      expect(overflow, `Horizontal overflow at ${vp.width}x${vp.height}`).toBe(
        false,
      )
      if (vp.width === 390) {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "exponential-mobile-workspace.png"),
        })
      }
    }

    expect(consoleErrors).toEqual([])
  })
})
