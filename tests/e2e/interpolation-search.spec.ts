import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 20.2.04 — Interpolation Search E2E & Responsive Matrix", () => {
  test("executes formula estimation, View Options, first-occurrence duplicates, unsorted rejection, and equal boundaries on workspace", async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/algorithms/searching/interpolation-search", {
      waitUntil: "networkidle",
    })

    await expect(page.getByTestId("algo-status-badge")).toHaveText(
      /ready|paused|completed/,
      { timeout: 15_000 },
    )
    await expect(
      page.getByRole("heading", { name: "Interpolation Search" }),
    ).toBeVisible()
    const stage = page.getByTestId("interpolation-search-visualization")
    await expect(stage).toBeVisible()
    await expect(page.getByTestId("interp-distribution-graph")).toBeVisible()

    const toolbar = page.getByRole("toolbar", {
      name: "Execution playback controls",
    })
    await expect(toolbar).toBeVisible()
    await expect(toolbar.getByTestId("playback-step-counter")).toHaveText(
      /^0\//,
    )

    // Jump to final step on default Fixture A -> verifies index 6 & exact operands 540 / 90 -> 6
    await toolbar.getByTestId("playback-step-counter").click()
    await page.keyboard.press("End")
    await expect(stage.getByText(/Found at \[6\]/)).toBeVisible()
    await expect(stage.getByTestId("interp-operands")).toContainText("540")
    await expect(stage.getByTestId("interp-operands")).toContainText("90")
    await expect(stage.getByTestId("interp-operands")).toContainText("6")
    await expect(page.getByTestId("interp-secant-line")).toBeVisible()
    await expect(page.getByTestId("interp-probe-projection")).toBeVisible()

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "interpolation-desktop-workspace.png"),
    })

    // Switch source language to Python cleanly
    await page
      .getByRole("combobox", { name: /Source code language/i })
      .first()
      .click()
    await page.getByRole("option", { name: "Python" }).click()
    await expect(
      page.getByText(/def interpolation_search/).first(),
    ).toBeVisible()

    // View Options toggles Estimation lines without resetting playback step
    const beforeCounter = await toolbar
      .getByTestId("playback-step-counter")
      .innerText()
    await page.getByRole("button", { name: "View options" }).first().click()
    await page
      .getByRole("menuitemcheckbox", { name: /Estimation lines/i })
      .click()
    await expect(page.getByTestId("interp-secant-line")).toBeHidden()
    await page
      .getByRole("menuitemcheckbox", { name: /Estimation lines/i })
      .click()
    await expect(page.getByTestId("interp-secant-line")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(toolbar.getByTestId("playback-step-counter")).toHaveText(
      beforeCounter,
    )

    // Equal-boundary protection scenario from Additional actions menu
    await page
      .getByRole("button", { name: "Additional actions" })
      .first()
      .click()
    await page.getByRole("menuitem", { name: /Load equal-boundary/i }).click()

    await toolbar.getByTestId("playback-step-counter").click()
    await page.keyboard.press("End")
    await expect(stage.getByTestId("equal-boundaries-notice")).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "interpolation-equal-boundaries.png"),
    })

    // First-occurrence mode on duplicates [1,2,4,4,4,4,7,9] -> target 4 returns index 2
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
    await arrayInput.fill("20, 5, 30")
    await expect(
      page.getByText(/Non-decreasing sorted order/i).first(),
    ).toBeVisible()
    await expect(
      page.getByRole("button", { name: "Sort input ascending" }).first(),
    ).toBeVisible()

    expect(consoleErrors).toEqual([])
  })

  test("verifies MDX documentation, explorers, 4-way comparison, knowledge check, and responsive widths (320px-2560px)", async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto("/docs/algorithms/searching/interpolation-search")

    await expect(
      page.getByTestId("interpolation-formula-explorer"),
    ).toBeVisible()
    await expect(
      page.getByTestId("interpolation-complexity-explorer"),
    ).toBeVisible()
    await expect(page.getByTestId("search-algorithm-comparison")).toBeVisible()
    await expect(
      page.getByRole("columnheader", { name: "Interpolation Search" }),
    ).toBeVisible()

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "interpolation-mdx-docs.png"),
    })

    // Answer all knowledge check questions and submit
    const knowledgeCard = page.getByTestId("knowledge-check-multi")
    await knowledgeCard
      .getByRole("button", {
        name: /Keys are reasonably uniformly distributed/i,
      })
      .click()
    await knowledgeCard
      .getByRole("button", {
        name: /Numerator = 540, Denominator = 90, Position = 6/i,
      })
      .click()
    await knowledgeCard
      .getByRole("button", {
        name: /Target-range checks pass, then a\[low\] === a\[high\]/i,
      })
      .click()
    await knowledgeCard
      .getByRole("button", {
        name: /Record bestMatch = 3 and update high = pos - 1/i,
      })
      .click()
    await knowledgeCard.getByRole("button", { name: "Check answers" }).click()
    await expect(knowledgeCard.getByText("Score: 4 / 4")).toBeVisible()
    await expect(
      knowledgeCard.getByText(/Sublogarithmic O\(log log n\)/i),
    ).toBeVisible()

    // Responsive check on workspace across breakpoints including mobile 320px and 2560px
    for (const vp of [
      { width: 320, height: 568 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1280, height: 720 },
      { width: 2560, height: 1440 },
    ]) {
      await page.setViewportSize(vp)
      await page.goto("/algorithms/searching/interpolation-search")
      await expect(
        page.getByTestId("interpolation-search-visualization"),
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
          path: path.join(SCREENSHOT_DIR, "interpolation-mobile-workspace.png"),
        })
      }
    }

    expect(consoleErrors).toEqual([])
  })
})
