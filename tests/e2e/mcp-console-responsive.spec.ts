import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("MCP Console Framed Bevel Cards & Responsive Headers E2E", () => {
  test("verifies framed outer-border cards, page-based client hero aura, breadcrumbs, and zero mobile overflow", async ({
    page,
  }) => {
    test.setTimeout(120_000)
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    // 1. Setup Directory Desktop (1440x900) dark theme
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/settings/mcp/setup", { waitUntil: "domcontentloaded" })

    const header = page.locator(".mcp-page-header")
    await expect(header).toBeVisible()
    const headerCopy = page.locator(".mcp-page-header-copy")
    const headerActions = page.locator(".mcp-page-header-actions")
    await expect(headerCopy).toBeVisible()
    await expect(headerActions).toBeVisible()

    // Framed BevelFrame cards + 6 directory cards
    const framedCards = page.locator(
      'section.ui-surface.mcp-section-frame[data-surface="framed"] > .ui-bevel-frame-inner.mcp-section',
    )
    expect(await framedCards.count()).toBeGreaterThanOrEqual(2)
    expect(await page.locator(".mcp-setup-client-card").count()).toBe(6)

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "mcp-setup-directory-desktop.png"),
      fullPage: false,
    })

    // 2. Client Detail Page with breadcrumb + centered icon theme aura (/settings/mcp/setup/cursor)
    await page.getByRole("link", { name: /Cursor/i }).first().click()
    await page.waitForURL(/\/settings\/mcp\/setup\/cursor$/)
    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible()
    await expect(page.locator(".mcp-setup-hero")).toBeVisible()
    await expect(page.locator(".mcp-setup-hero-aura")).toBeVisible()
    await expect(page.locator(".mcp-setup-hero-icon")).toBeVisible()
    expect(await page.locator(".mcp-setup-step-badge").count()).toBe(2)
    expect(await page.locator(".mcp-tryit-card").count()).toBeGreaterThanOrEqual(3)
    await expect(page.getByText(".cursor/mcp.json").first()).toBeVisible()

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "mcp-client-hero-desktop-dark.png"),
      fullPage: false,
    })

    // 3. Light theme check on Client Hero Page
    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "light")
      document.documentElement.style.colorScheme = "light"
    })
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "mcp-client-hero-desktop-light.png"),
      fullPage: false,
    })

    // 4. Mobile viewports (375x812 and 320x568) in dark theme on Client Hero Page & Directory
    await page.evaluate(() => {
      document.documentElement.setAttribute("data-theme", "dark")
      document.documentElement.style.colorScheme = "dark"
    })

    for (const vp of [
      { width: 375, height: 812 },
      { width: 320, height: 568 },
    ]) {
      await page.setViewportSize(vp)
      await expect(header).toBeVisible()
      await expect(page.locator(".mcp-mobile-subnav-bar")).toBeVisible()

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      )
      expect(overflow).toBe(false)

      // Page header stays side-by-side without wrapping actions below copy
      const [copyBox, actionBox] = await Promise.all([
        headerCopy.boundingBox(),
        headerActions.boundingBox(),
      ])
      expect(copyBox).not.toBeNull()
      expect(actionBox).not.toBeNull()
      if (copyBox && actionBox) {
        expect(actionBox.x).toBeGreaterThanOrEqual(copyBox.x + copyBox.width - 2)
        expect(actionBox.y).toBeLessThan(copyBox.y + copyBox.height)
      }

      // Action button collapses to compact icon-only square on mobile
      const actionBtnBox = await headerActions
        .locator(".mcp-responsive-action")
        .first()
        .boundingBox()
      expect(actionBtnBox).not.toBeNull()
      if (actionBtnBox) {
        expect(actionBtnBox.width).toBeLessThanOrEqual(40)
      }

      // InlineMessage icon aligned with line 1
      const inlineMsg = page.locator(".mcp-section > .ui-inline-message").first()
      if (await inlineMsg.isVisible()) {
        const iconBox = await inlineMsg.locator("svg").first().boundingBox()
        const bodyBox = await inlineMsg
          .locator(".ui-inline-message-body")
          .boundingBox()
        expect(iconBox).not.toBeNull()
        expect(bodyBox).not.toBeNull()
        if (iconBox && bodyBox) {
          expect(iconBox.y - bodyBox.y).toBeLessThanOrEqual(8)
        }
      }

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `mcp-client-hero-mobile-${vp.width}.png`),
        fullPage: false,
      })
    }

    // Mobile screenshot of directory page at 375px too
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto("/settings/mcp/setup", { waitUntil: "domcontentloaded" })
    const dirOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    )
    expect(dirOverflow).toBe(false)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "mcp-setup-directory-mobile-375.png"),
      fullPage: false,
    })

    expect(consoleErrors).toEqual([])
  })
})
