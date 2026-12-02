import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 20.2.06 — Fibonacci Search E2E & Responsive Matrix", () => {
  test("verifies Fibonacci window generation, offset = -1, clamped probes, ViewOptions, AlgorithmPlaybackToolbar & screenshots", async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/algorithms/searching/fibonacci-search", {
      waitUntil: "networkidle",
    })

    await expect(page.getByTestId("algo-status-badge")).toHaveText(
      /ready|paused|completed/,
      { timeout: 15_000 },
    )
    await expect(
      page.getByRole("heading", { name: "Fibonacci Search" }),
    ).toBeVisible()
    const stage = page.getByTestId("fibonacci-search-visualization")
    await expect(stage).toBeVisible()
    await expect(stage.getByTestId("fib-sequence-strip")).toBeVisible()
    await expect(stage.getByTestId("fib-partition-inspector")).toBeVisible()

    // Compact shared playback toolbar & View dropdown present (no permanent checkbox group)
    const toolbar = page.getByRole("toolbar", {
      name: "Execution playback controls",
    })
    await expect(toolbar).toBeVisible()
    await expect(
      page.getByRole("button", { name: "View options" }).first(),
    ).toBeVisible()

    // Step to final frame on Fixture A ([10..100], target 70) -> Found at [6] via final candidate offset + 1
    await toolbar.getByTestId("playback-step-counter").click()
    await page.keyboard.press("End")
    await expect(stage.getByText(/Found at \[6\]/)).toBeVisible()

    await stage.scrollIntoViewIfNeeded()
    await stage.screenshot({
      path: path.join(SCREENSHOT_DIR, "fibonacci-desktop-canvas.png"),
    })
    const statusPanel = page.getByTestId("fibonacci-status-panel")
    await statusPanel.scrollIntoViewIfNeeded()
    const statusRect = await statusPanel.boundingBox()
    const firstStatRect = await statusPanel
      .locator(".rabit-algo-grid-metrics > *")
      .first()
      .boundingBox()
    expect(statusRect && firstStatRect).toBeTruthy()
    expect(firstStatRect!.width).toBeLessThan(statusRect!.width * 0.6)
    await statusPanel.screenshot({
      path: path.join(SCREENSHOT_DIR, "fibonacci-status-panel.png"),
    })
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "fibonacci-desktop-workspace.png"),
    })

    // Toggle View Options without resetting step
    const beforeCounter = await toolbar
      .getByTestId("playback-step-counter")
      .innerText()
    await page.getByRole("button", { name: "View options" }).first().click()
    await page
      .getByRole("menuitemcheckbox", { name: /Show Fibonacci sequence/i })
      .click()
    await expect(stage.getByTestId("fib-sequence-strip")).toBeHidden()
    await page
      .getByRole("menuitemcheckbox", { name: /Show Fibonacci sequence/i })
      .click()
    await expect(stage.getByTestId("fib-sequence-strip")).toBeVisible()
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
    await arrayInput.fill("30, 5, 20")
    await expect(
      page.getByText(/Non-decreasing sorted order/i).first(),
    ).toBeVisible()

    expect(consoleErrors).toEqual([])
  })

  test("verifies MDX documentation, explorers, 6-way comparison, knowledge check & responsive widths", async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto("/docs/algorithms/searching/fibonacci-search")

    await expect(
      page.getByTestId("fibonacci-sequence-explorer").first(),
    ).toBeVisible()
    await expect(
      page.getByTestId("fibonacci-partition-explorer").first(),
    ).toBeVisible()
    await expect(
      page.getByTestId("fibonacci-probe-explorer").first(),
    ).toBeVisible()
    await expect(
      page.getByTestId("fibonacci-complexity-explorer").first(),
    ).toBeVisible()
    await expect(page.getByTestId("search-algorithm-comparison")).toBeVisible()
    await expect(
      page.getByRole("columnheader", { name: "Fibonacci Search" }),
    ).toBeVisible()
    await expect(page.getByText("Diagram unavailable")).toHaveCount(0)

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "fibonacci-mdx-docs.png"),
    })

    // Answer all knowledge check questions and submit
    const knowledgeCard = page.getByTestId("knowledge-check-multi")
    await knowledgeCard
      .getByRole("button", { name: /first probe i = min\(-1 \+ 5, 9\) = 4/i })
      .click()
    await knowledgeCard
      .getByRole("button", {
        name: /Right partition \(a\[i\] < target\) shifts down 1 step/i,
      })
      .click()
    await knowledgeCard
      .getByRole("button", {
        name: /When fibM1 == 1 and offset \+ 1 < n/i,
      })
      .click()
    await knowledgeCard.getByRole("button", { name: "Check answers" }).click()
    await expect(knowledgeCard.getByText("Score: 3 / 3")).toBeVisible()

    // Responsive check across viewports
    for (const vp of [
      { width: 320, height: 568 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1280, height: 720 },
      { width: 2560, height: 1440 },
    ]) {
      await page.setViewportSize(vp)
      await page.goto("/algorithms/searching/fibonacci-search")
      await expect(page.getByTestId("algo-status-badge")).toHaveText(
        /ready|paused|completed/,
        { timeout: 15_000 },
      )
      await expect(
        page.getByTestId("fibonacci-search-visualization"),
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
          path: path.join(SCREENSHOT_DIR, "fibonacci-mobile-workspace.png"),
        })
      }
      if (vp.width === 768) {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "fibonacci-tablet-workspace.png"),
        })
      }
    }

    expect(consoleErrors).toEqual([])
  })
})
