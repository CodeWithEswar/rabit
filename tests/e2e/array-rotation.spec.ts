import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 20.3.05 — Array Rotation Circular Ring, Four Strategies & Docs E2E", () => {
  test("verifies circular ring, linear/split views, reversal, juggling GCD, aux buffer, negative distance, themes & mobile responsiveness", async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    // 1. MDX Documentation route + all 7 interactive explorers
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/docs/algorithms/arrays/array-rotation", {
      waitUntil: "domcontentloaded",
    })
    await expect(
      page.getByRole("heading", { name: "Array Rotation", exact: true }),
    ).toBeVisible()
    await expect(page.getByTestId("rotation-mapping-explorer")).toBeVisible()
    await expect(page.getByTestId("reversal-phase-explorer")).toBeVisible()
    await expect(page.getByTestId("gcd-cycle-explorer")).toBeVisible()
    await expect(page.getByTestId("rotation-operation-explorer")).toBeVisible()
    await expect(page.getByTestId("rotation-strategy-comparison")).toBeVisible()
    await expect(page.getByTestId("inverse-rotation-demo")).toBeVisible()
    await expect(page.getByTestId("rotation-mistakes-demo")).toBeVisible()

    // Check GCD cycle explorer preset interaction
    await page.getByRole("button", { name: "n=8, d=2 (2 cycles)" }).click()
    await expect(page.getByTestId("gcd-cycle-explorer")).toContainText(
      "gcd(8, 2) = 2",
    )

    // 2. Interactive Algorithm Workspace — Circular Three-Reversal Default (Left by 3)
    await page.goto("/algorithms/arrays/array-rotation", {
      waitUntil: "domcontentloaded",
    })
    await expect(page.getByRole("button", { name: "Run trace" }).first()).toBeVisible()
    const viz = page.getByTestId("array-rotation-visualization")
    await expect(viz).toBeVisible()
    await expect(page.getByTestId("circular-array-view")).toBeVisible()
    await expect(page.getByTestId("rotation-reversal-phases")).toBeVisible()
    await expect(page.getByTestId("rotation-operation-inspector")).toBeVisible()
    await expect(page.getByTestId("rotation-normalization-readout")).toBeVisible()

    // Jump to end first so phases/history populate, then seek into phase 2 for an active swap view
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await page.getByRole("button", { name: /Seek phase/i }).nth(1).click()
    await viz.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-rotation-circular-desktop.png"),
      fullPage: false,
    })

    // Toggle Split View to show circular + linear side-by-side
    await page.getByRole("button", { name: "Split view" }).click()
    await expect(viz.locator(".rabit-circular-split")).toBeVisible()
    await viz.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-rotation-split-desktop.png"),
      fullPage: false,
    })

    // Test negative distance (-3) with Right direction -> Normalized k = 5
    await page.getByRole("combobox", { name: "Rotation direction" }).first().click()
    await page.getByRole("option", { name: /Right/i }).click()
    const distInput = page.getByLabel("Rotation distance").first()
    await distInput.fill("-3")
    await page.getByRole("button", { name: "Run trace" }).first().click()
    await expect(page.getByRole("button", { name: "Run trace" }).first()).toBeVisible()
    await expect(page.getByTestId("rotation-normalization-readout")).toContainText(
      "Normalized k = 5",
    )

    // Switch to Juggling GCD strategy with distance = 2 (gcd(8,2)=2) and advance to completion
    await page.getByRole("combobox", { name: "Rotation direction" }).first().click()
    await page.getByRole("option", { name: /Left/i }).click()
    await distInput.fill("2")
    await page.getByRole("combobox", { name: "Strategy" }).first().click()
    await page.getByRole("option", { name: /Juggling/i }).click()
    await expect(page.getByRole("button", { name: "Run trace" }).first()).toBeVisible()
    await expect(page.getByTestId("rotation-gcd-inspector")).toBeVisible()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(page.getByTestId("rotation-gcd-inspector")).toContainText(
      "GCD(8, 2) = 2",
    )
    await viz.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-rotation-juggling.png"),
      fullPage: false,
    })

    // Switch to Auxiliary Buffer strategy and verify Dual Buffers (A & B)
    await page.getByRole("combobox", { name: "Strategy" }).first().click()
    await page.getByRole("option", { name: /Auxiliary buffer/i }).click()
    await expect(page.getByRole("button", { name: "Run trace" }).first()).toBeVisible()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/Output buffer B/i)
    await viz.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-rotation-aux-buffer.png"),
      fullPage: false,
    })

    // Check Light theme parity on circular view
    await page.evaluate(() => {
      document.documentElement.dataset.theme = "light"
    })
    await page.getByRole("button", { name: "Circular" }).click()
    await viz.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-rotation-light-theme.png"),
      fullPage: false,
    })

    // 3. Mobile 390px responsiveness check
    await page.setViewportSize({ width: 390, height: 844 })
    await expect
      .poll(async () =>
        viz.evaluate((el) => el.scrollWidth <= el.clientWidth + 2),
      )
      .toBe(true)

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-rotation-mobile-390.png"),
      fullPage: false,
    })

    expect(consoleErrors).toEqual([])
  })
})
