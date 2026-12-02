import { expect, test } from "@playwright/test"

const responsiveViewports = [
  { width: 320, height: 568 },
  { width: 360, height: 800 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
] as const

test("renders unified Framed Workspace shell across internal modules, supports collapse/resize/persistence, and navigates cleanly", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width: 1440, height: 900 })

  // 1. Open Knowledge Library inside Framed Workspace
  await page.goto("/docs", { timeout: 90_000 })
  await expect(page.locator(".rabit-app-shell")).toBeVisible()
  await expect(page.locator(".rabit-workspace-frame")).toBeVisible()
  await expect(page.locator(".rabit-app-toolbar")).toHaveCSS("height", "50px")

  // Verify main desktop shell is fixed at 100dvh while the inset workspace frame scrolls internally
  const shellGeometry = await page.evaluate(() => {
    const frame = document.getElementById("rabit-workspace-scroll")!
    frame.scrollTo(0, frame.scrollHeight)
    const rect = frame.getBoundingClientRect()
    return {
      docHeight: document.documentElement.scrollHeight,
      viewportHeight: window.innerHeight,
      windowScrollY: window.scrollY,
      frameTop: rect.top,
      frameBottom: rect.bottom,
      frameScrollTop: frame.scrollTop,
    }
  })
  expect(shellGeometry.docHeight).toBe(shellGeometry.viewportHeight)
  expect(shellGeometry.windowScrollY).toBe(0)
  expect(shellGeometry.frameTop).toBe(50)
  expect(shellGeometry.frameBottom).toBe(shellGeometry.viewportHeight - 8)
  expect(shellGeometry.frameScrollTop).toBeGreaterThan(0)

  // Collapse sidebar with keyboard Ctrl+B and persist across reload
  await page.keyboard.press("Control+b")
  await expect(page.locator(".rabit-app-shell")).toHaveAttribute(
    "data-sidebar-collapsed",
    "true",
  )
  await page.reload()
  await expect(page.locator(".rabit-app-shell")).toHaveAttribute(
    "data-sidebar-collapsed",
    "true",
  )

  // Expand sidebar cleanly via toolbar button
  await page.getByRole("button", { name: "Expand sidebar" }).click()
  await expect(page.locator(".rabit-app-shell")).not.toHaveAttribute(
    "data-sidebar-collapsed",
    "true",
  )

  // 2. Open Command Center (Ctrl+K) and run Open Theme Studio command
  await page.keyboard.press("Control+k")
  const dialog = page.getByRole("dialog", { name: /Rabit Command Center/i })
  await expect(dialog).toBeVisible()
  await dialog.getByRole("combobox").fill("Theme Studio")
  await dialog
    .getByRole("option", { name: /Theme Studio/i })
    .first()
    .click()
  await expect(page).toHaveURL(/\/settings\/appearance/, { timeout: 25_000 })
  await expect(page.locator(".rabit-app-shell")).toHaveAttribute(
    "data-workspace",
    "studio",
  )
  await expect(page.locator(".studio-header")).toHaveCount(0)

  // 3. Navigate via Back workspace history button back to /docs
  const backBtn = page.getByRole("button", { name: "Go back", exact: true })
  await expect(backBtn).toBeEnabled()
  await backBtn.click()
  await expect(page).toHaveURL(/\/docs$/, { timeout: 20_000 })

  // 4. Switch to Design System workspace without duplicate header
  await page.goto("/design-system", { timeout: 90_000 })
  await expect(page.locator(".rabit-app-shell")).toHaveAttribute(
    "data-workspace",
    "design-system",
  )
  await expect(page.locator(".ds-header")).toHaveCount(0)

  // 5. Protected settings still enforce server authentication redirect
  await page.goto("/settings/account")
  await expect(page).toHaveURL(/\/auth\?next=/)
})

test("maintains zero horizontal overflow and usable mobile drawer across responsive viewports", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })

  for (const route of [
    "/docs",
    "/docs/algorithms/searching/binary-search",
    "/settings/mcp/setup",
  ]) {
    for (const viewport of responsiveViewports) {
      await page.setViewportSize(viewport)
      await page.goto(route, { waitUntil: "domcontentloaded", timeout: 90_000 })
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )
      expect(
        overflow,
        `${route} overflow at ${viewport.width}x${viewport.height}`,
      ).toBe(false)
    }
  }

  // Mobile drawer test on /settings/appearance at 390x844
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/settings/appearance", { timeout: 90_000 })
  const mobileSearchBtn = page.locator(
    ".rabit-app-toolbar .rabit-toolbar-search",
  )
  const mobileAccountBtn = page.locator(
    ".rabit-toolbar-right .docs-account-action",
  )
  await expect(mobileSearchBtn).toBeVisible()
  await expect(mobileAccountBtn).toBeVisible()
  const mobileSearchBox = await mobileSearchBtn.boundingBox()
  const mobileAccountBox = await mobileAccountBtn.boundingBox()
  expect(mobileSearchBox?.width).toBe(mobileAccountBox?.width)
  expect(mobileSearchBox?.height).toBe(mobileAccountBox?.height)
  const mobileIconBox = await mobileAccountBtn
    .locator("svg")
    .first()
    .boundingBox()
  expect(mobileIconBox?.width ?? 0).toBeGreaterThan(0)
  expect(mobileIconBox?.height ?? 0).toBeGreaterThan(0)
  await page.getByRole("button", { name: "Open workspace navigation" }).click()
  const drawer = page.getByRole("dialog", { name: "Workspace navigation" })
  await expect(drawer).toBeVisible()
  await expect(
    drawer.getByRole("link", { name: "Knowledge Library" }),
  ).toHaveAttribute("href", "/docs")
  await page.keyboard.press("Escape")
  await expect(drawer).toBeHidden()
})

test("renders universal keyboard and hover tooltips on toolbar controls and collapsed sidebar without clipping", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/docs", { timeout: 90_000 })

  const toggleBtn = page.getByRole("button", { name: "Collapse sidebar" })
  await expect(toggleBtn).not.toHaveAttribute("title")
  await toggleBtn.hover()
  const sidebarTip = page.getByRole("tooltip", { name: /Collapse sidebar/i })
  await expect(sidebarTip).toBeVisible({ timeout: 5_000 })
  await expect(sidebarTip).toContainText("Ctrl B")

  // Escape dismisses active tooltip
  await page.keyboard.press("Escape")
  await expect(sidebarTip).toBeHidden()

  // Keyboard focus opens tooltip cleanly
  const searchBtn = page
    .locator(".rabit-app-toolbar")
    .getByRole("button", { name: /Search documentation/i })
  await searchBtn.focus()
  const searchTip = page.getByRole("tooltip", {
    name: /Search documentation/i,
  })
  await expect(searchTip).toBeVisible({ timeout: 5_000 })
  await expect(searchTip).toContainText("Ctrl K")
  await page.keyboard.press("Escape")

  // Collapse sidebar and verify right-placed destination tooltip fits inside viewport
  await toggleBtn.click()
  const collapsedKnowledge = page
    .locator(".rabit-sidebar-collapsed-rail")
    .getByRole("link", { name: "Knowledge Library" })
  await expect(collapsedKnowledge).toBeVisible()
  await collapsedKnowledge.hover()
  const railTip = page.getByRole("tooltip", { name: /Knowledge Library/i })
  await expect(railTip).toBeVisible({ timeout: 5_000 })
  const tipBox = await railTip.boundingBox()
  expect(tipBox).not.toBeNull()
  expect(tipBox!.x).toBeGreaterThanOrEqual(0)
  expect(tipBox!.x + tipBox!.width).toBeLessThanOrEqual(1440)
})
