import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 20.3.04 — Array Reversal Workspace, Recursion, Out-of-Place & Docs E2E", () => {
  test("verifies iterative, partial, recursive stack, out-of-place dual buffers, MDX explorers & mobile responsiveness", async ({
    page,
  }) => {
    test.setTimeout(150_000)
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    // 1. MDX Documentation route + all interactive explorers
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/docs/algorithms/arrays/array-reversal", {
      waitUntil: "domcontentloaded",
    })
    await expect(
      page.getByRole("heading", { name: "Array Reversal", exact: true }),
    ).toBeVisible()
    await expect(page.getByTestId("reversal-swap-explorer")).toBeVisible()
    await expect(page.getByTestId("reversal-math-explorer")).toBeVisible()
    await expect(page.getByTestId("symmetric-mapping-explorer")).toBeVisible()
    await expect(page.getByTestId("reversal-recursion-explorer")).toBeVisible()
    await expect(page.getByTestId("reversal-strategy-comparison")).toBeVisible()
    await expect(page.getByTestId("double-reversal-demo")).toBeVisible()
    await expect(page.getByTestId("reversal-mistakes-demo")).toBeVisible()

    // Test DoubleReversalDemo interactive progression
    await page.getByRole("button", { name: /2\. Second reverse/i }).click()
    await expect(page.getByTestId("double-reversal-demo")).toContainText(
      "After 2nd reverse (restored)",
    )

    // 2. Interactive Algorithm Workspace — Iterative Full & Partial Range
    await page.goto("/algorithms/arrays/array-reversal", {
      waitUntil: "domcontentloaded",
    })
    const viz = page.getByTestId("array-reversal-visualization")
    await expect(viz).toBeVisible()
    await expect(page.getByTestId("reversal-operation-inspector")).toBeVisible()
    await expect(page.getByTestId("reversal-temp-register")).toBeVisible()

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-reversal-desktop.png"),
      fullPage: false,
    })

    // Switch to Partial range [2..5] and run trace
    await page
      .getByRole("combobox", { name: "Reversal range mode" })
      .first()
      .click()
    await page.getByRole("option", { name: /Partial range/i }).click()
    await page.getByRole("button", { name: "Run trace" }).first().click()
    await expect(viz).toContainText(/Partial \[2\.\.5\]/)

    // Switch to Recursive strategy and verify CallStackRenderer appears when stepping
    await page
      .getByRole("combobox", { name: "Strategy" })
      .first()
      .click()
    await page.getByRole("option", { name: /Recursive reversal/i }).click()
    await expect(page.getByTestId("reversal-call-stack-panel")).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-reversal-recursive.png"),
      fullPage: false,
    })

    // Switch to Out-of-place strategy and verify dual buffers render
    await page
      .getByRole("combobox", { name: "Strategy" })
      .first()
      .click()
    await page.getByRole("option", { name: /Out-of-place copy/i }).click()
    await expect(page.getByTestId("out-of-place-dual-buffers")).toBeVisible()

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-reversal-out-of-place.png"),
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
      path: path.join(SCREENSHOT_DIR, "array-reversal-mobile.png"),
      fullPage: false,
    })

    expect(consoleErrors).toEqual([])
  })
})
