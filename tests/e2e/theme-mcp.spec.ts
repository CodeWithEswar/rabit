import { expect, test } from "@playwright/test"

const screenshotDir =
  "C:/Users/hp/.gemini/antigravity/brain/ada1f7b6-352b-44e6-aa45-326df82f81c3/scratch"
const isProduction = process.env.PLAYWRIGHT_USE_PRODUCTION === "1"

test.describe("Phase 16 Theme Studio MCP & Mobile Feedback Button Check", () => {
  test("navigates Theme Studio automation sections and validates proposal review fixture across desktop & mobile", async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/settings/appearance/mcp", { waitUntil: "networkidle" })
    await expect(
      page.getByRole("heading", { name: "MCP Studio" }),
    ).toBeVisible()

    await page.getByRole("button", { name: "Change proposals" }).click()
    await expect(
      page.getByRole("heading", { name: "Change proposals" }),
    ).toBeVisible()

    await page.getByRole("button", { name: "Revision history" }).click()
    await expect(
      page.getByRole("heading", { name: "Revision history" }),
    ).toBeVisible()

    await page.setViewportSize({ width: 390, height: 844 })
    await page.screenshot({
      path: `${screenshotDir}/theme-mcp-studio-mobile.png`,
      fullPage: false,
    })

    if (isProduction) {
      const devRes = await request.get("/dev/foundation/preview?panel=feedback")
      expect(devRes.status()).toBe(404)
      return
    }

    // Open deterministic Phase 16 fixture showcase in Dev Foundation Studio
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/dev/foundation/preview?panel=feedback", {
      waitUntil: "networkidle",
    })
    await expect(page.getByText("Theme Studio MCP Fixture")).toBeVisible()

    await page
      .getByRole("button", { name: "Open proposal review fixture" })
      .click()
    const dialog = page.getByRole("dialog")
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText("colors.background").first()).toBeVisible()
    await page.screenshot({
      path: `${screenshotDir}/theme-mcp-proposal-desktop.png`,
      fullPage: false,
    })

    // Switch to mobile viewport (390x844) and check responsive layout + segmented review tabs
    await page.setViewportSize({ width: 390, height: 844 })
    await page.screenshot({
      path: `${screenshotDir}/theme-mcp-proposal-mobile.png`,
      fullPage: false,
    })
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(mobileOverflow).toBe(false)

    await dialog.getByRole("button", { name: "Close" }).click()
  })

  test("verifies decreased compact button height on mobile recovery/error page", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(isProduction ? "/not-found-check-404" : "/dev/recovery", {
      waitUntil: "networkidle",
    })
    const actionBtn = page.locator(".rabit-feedback-actions .ui-button").first()
    await expect(actionBtn).toBeVisible()
    const box = await actionBtn.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.height).toBeLessThanOrEqual(36)
    await page.screenshot({
      path: `${screenshotDir}/mobile-recovery-buttons.png`,
      fullPage: false,
    })
  })
})
