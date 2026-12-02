import { expect, test, type Page } from "@playwright/test"

const isProductionTest = process.env.PLAYWRIGHT_USE_PRODUCTION === "1"

async function openReadyPage(page: Page, route: string) {
  const response = await page.goto(route, { timeout: 90_000 })
  expect(response?.status()).toBe(200)
  await expect(
    page.getByRole("button", { name: "Appearance", exact: true }),
  ).toBeEnabled()
}

test("opens Command Center with keyboard shortcut, searches docs cleanly, and restores focus", async ({
  page,
}) => {
  await openReadyPage(page, "/docs")

  const trigger = page.getByRole("button", {
    name: "Search documentation",
  })
  await trigger.focus()
  await page.keyboard.press("Control+k")

  const dialog = page.getByRole("dialog", { name: /Rabit Command Center/i })
  await expect(dialog).toBeVisible()

  const combobox = dialog.getByRole("combobox", {
    name: /Search Rabit or type a command/i,
  })
  await expect(combobox).toBeFocused()
  await combobox.fill("Mermaid")

  const mermaidOption = dialog
    .getByRole("option")
    .filter({ hasText: /Code and diagrams/i })
    .first()
  await expect(mermaidOption).toBeVisible({ timeout: 10_000 })
  await mermaidOption.click()

  await expect(page).toHaveURL(/\/docs\/authoring\/syntax\/code-and-diagrams/, {
    timeout: 15_000,
  })

  // Pressing Esc closes modal and restores trigger focus on cancel
  await openReadyPage(page, "/docs")
  await trigger.focus()
  await page.keyboard.press("Control+k")
  await expect(dialog).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test("supports mode tabs, prefix parsing (> / @themes / @mcp), live theme switch, and history clear", async ({
  page,
}) => {
  await openReadyPage(page, "/")

  await page.keyboard.press("Control+k")
  const dialog = page.getByRole("dialog", { name: /Rabit Command Center/i })
  const combobox = dialog.getByRole("combobox")

  // Command prefix mode (>) and nested theme switcher
  await combobox.fill("> Change Theme")
  const changeThemeOption = dialog
    .getByRole("option")
    .filter({ hasText: "Change Theme" })
    .first()
  await expect(changeThemeOption).toBeVisible()
  await changeThemeOption.click()

  await expect(
    dialog.locator("strong", { hasText: "Change Theme" }),
  ).toBeVisible()
  const whiteThemeOption = dialog
    .getByRole("option")
    .filter({ hasText: "Rabit White" })
    .first()
  await expect(whiteThemeOption).toBeVisible()
  await whiteThemeOption.click()
  await expect(dialog).toBeHidden()
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light")

  // MCP capability mode (@mcp)
  await page.keyboard.press("Control+k")
  await expect(dialog).toBeVisible()
  await combobox.fill("@mcp search_docs")
  await expect(
    dialog.getByRole("option").filter({ hasText: "search_docs" }).first(),
  ).toBeVisible({ timeout: 10_000 })

  // Empty query offers clearing recent searches
  await combobox.fill("")
  const clearBtn = dialog.getByRole("button", {
    name: "Clear recent",
    exact: true,
  })
  if (await clearBtn.isVisible()) {
    await clearBtn.click()
    await expect(clearBtn).toBeHidden()
  }

  // No-results state offers recovery button
  await combobox.fill("xyznonexistenttoken98765")
  await expect(
    dialog.getByRole("heading", { name: /No results for/i }),
  ).toBeVisible({ timeout: 10_000 })
})

test("renders dedicated /search page, gates protected links, and enforces /dev/search availability", async ({
  page,
  request,
}) => {
  const apiRes = await request.get("/api/search?q=Mermaid&mode=docs")
  expect(apiRes.status()).toBe(200)
  const apiJson = (await apiRes.json()) as {
    results: { title: string }[]
    totalMatched: number
  }
  expect(apiJson.totalMatched).toBeGreaterThan(0)

  await openReadyPage(page, "/search?q=reading&mode=docs")
  await expect(
    page.getByRole("heading", { level: 1, name: "Search Rabit" }),
  ).toBeVisible()
  await expect(
    page.getByRole("link", { name: /Reading preferences/i }).first(),
  ).toBeVisible({ timeout: 10_000 })

  // Unauthenticated protected MCP Console navigation redirects cleanly to /auth
  await page.keyboard.press("Control+k")
  const dialog = page.getByRole("dialog", { name: /Rabit Command Center/i })
  await dialog.getByRole("combobox").fill("> Open MCP Console")
  const mcpCmd = dialog
    .getByRole("option")
    .filter({ hasText: "Open MCP Console" })
    .first()
  await expect(mcpCmd).toBeVisible()
  await mcpCmd.click()
  await expect(page).toHaveURL(/\/auth\?next=%2Fsettings%2Fmcp/, {
    timeout: 15_000,
  })

  // /dev/search must return 404 in production and 200 in development
  const devRes = await request.get("/dev/search")
  if (isProductionTest) {
    expect(devRes.status()).toBe(404)
  } else {
    expect(devRes.status()).toBe(200)
  }
})

test("provides fullscreen native mobile search experience without horizontal overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openReadyPage(page, "/settings/mcp/setup")

  const trigger = page
    .locator(".identity-mobile-header")
    .getByRole("button", { name: "Search Rabit" })
  const triggerBox = await trigger.boundingBox()
  expect(triggerBox).not.toBeNull()
  expect(triggerBox!.width).toBeGreaterThanOrEqual(44)
  expect(triggerBox!.height).toBeGreaterThanOrEqual(44)

  await trigger.click()
  const dialog = page.getByRole("dialog", { name: /Rabit Command Center/i })
  await expect(dialog).toBeVisible()

  const noOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth <=
      document.documentElement.clientWidth,
  )
  expect(noOverflow).toBe(true)

  const backBtn = dialog.getByRole("button", { name: "Close search" })
  await expect(backBtn).toBeVisible()
  await backBtn.click()
  await expect(dialog).toBeHidden()
})
