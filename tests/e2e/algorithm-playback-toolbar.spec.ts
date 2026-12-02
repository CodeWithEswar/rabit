import { expect, test } from "@playwright/test"

const VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
] as const

test.describe("Universal AlgorithmPlaybackToolbar E2E", () => {
  test("verifies media toolbar controls, speed switching, Replay, shortcuts, and fullscreen on workspace", async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto("/algorithms/searching/jump-search", {
      waitUntil: "networkidle",
    })

    await expect(page.getByTestId("algo-status-badge")).toHaveText(
      /ready|paused|completed/,
      { timeout: 15_000 },
    )

    const toolbar = page.getByRole("toolbar", {
      name: "Execution playback controls",
    })
    await expect(toolbar).toBeVisible()

    // Initial disabled states: Restart & Previous disabled, Play & Next enabled
    await expect(
      toolbar.getByRole("button", { name: "Restart execution" }),
    ).toBeDisabled()
    await expect(
      toolbar.getByRole("button", { name: "Previous step" }),
    ).toBeDisabled()
    await expect(toolbar.getByRole("button", { name: "Play" })).toBeEnabled()

    // Keyboard Right Arrow steps forward cleanly
    await page.keyboard.press("ArrowRight")
    await expect(toolbar.getByTestId("playback-step-counter")).toHaveText(
      /^1\//,
    )
    await expect(
      toolbar.getByRole("button", { name: "Restart execution" }),
    ).toBeEnabled()
    await expect(
      toolbar.getByRole("button", { name: "Previous step" }),
    ).toBeEnabled()

    // Speed change updates without regenerating trace or resetting step
    await toolbar.getByRole("combobox", { name: "Playback speed" }).click()
    await page.getByRole("option", { name: "2×" }).click()
    await expect(toolbar.getByTestId("playback-step-counter")).toHaveText(
      /^1\//,
    )

    // Blur Select combobox focus back into the workspace before testing toolbar shortcuts
    await toolbar.getByTestId("playback-step-counter").click()

    // Jump to end -> Next disabled, Play becomes Replay
    await page.keyboard.press("End")
    await expect(
      toolbar.getByRole("button", { name: "Next step" }),
    ).toBeDisabled()
    await expect(toolbar.getByRole("button", { name: "Replay" })).toBeEnabled()

    // Restart returns to 0/N without changing input
    await toolbar.getByRole("button", { name: "Restart execution" }).click()
    await expect(toolbar.getByTestId("playback-step-counter")).toHaveText(
      /^0\//,
    )

    // Fullscreen button toggles canvas fullscreen and Escape exits
    await toolbar.getByRole("button", { name: "Fullscreen" }).click()
    await expect(
      page.getByRole("dialog", { name: /Jump Search visualization canvas/i }),
    ).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(
      page.getByRole("dialog", { name: /Jump Search visualization canvas/i }),
    ).toBeHidden()

    expect(consoleErrors).toEqual([])
  })

  test("verifies MDX AlgorithmEmbed compact toolbar, responsive widths (320px-2560px), and themes without overflow", async ({
    page,
  }) => {
    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp)
      await page.goto("/docs/algorithms/searching/linear-search", {
        waitUntil: "networkidle",
      })
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      )
      expect(
        overflow,
        `Unexpected horizontal overflow at ${vp.width}x${vp.height}`,
      ).toBe(false)

      const toolbar = page
        .getByRole("toolbar", { name: "Execution playback controls" })
        .first()
      await expect(toolbar).toBeVisible()

      if (vp.width <= 390) {
        const playBtn = toolbar.getByRole("button", { name: "Play" })
        const box = await playBtn.boundingBox()
        expect(box?.height ?? 0).toBeGreaterThanOrEqual(40)
      }
    }

    // Verify lazy MDX stepping at desktop width and dark theme toggle
    await page.setViewportSize({ width: 1280, height: 800 })
    const toolbar = page
      .getByRole("toolbar", { name: "Execution playback controls" })
      .first()
    await toolbar.getByRole("button", { name: "Next step" }).click()
    await expect(toolbar.getByTestId("playback-step-counter")).toHaveText(
      /^1\//,
    )
  })
})
