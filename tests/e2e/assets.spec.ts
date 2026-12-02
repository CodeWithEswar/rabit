import { expect, test, type Page } from "@playwright/test"

const isProduction = process.env.PLAYWRIGHT_USE_PRODUCTION === "1"

async function choose(page: Page, label: string, option: string) {
  const appearance = label === "Appearance"
  await page
    .getByRole(appearance ? "button" : "combobox", { name: label, exact: true })
    .click()
  await page
    .getByRole(appearance ? "menuitem" : "option", {
      name: option,
      exact: true,
    })
    .click()
}

test("serves the branded 404 with independently animated SVG parts", async ({
  page,
  request,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  const response = await page.goto("/asset-route-does-not-exist")
  expect(response?.status()).toBe(404)
  await expect(page.getByText("This rabbit hole leads nowhere.")).toBeVisible()
  const art = page.locator('[data-scene="404"] .rabit-status-drawing')
  await expect(art).toBeVisible()
  await expect(art).toHaveAttribute("aria-hidden", "true")
  const staticAsset = await request.get("/assets/rabit/errors/404.svg")
  expect(staticAsset.ok()).toBeTruthy()
  expect(await staticAsset.text()).toContain('viewBox="0 0 400 400"')
  const ear = art.locator('[data-scene-part="ears"]')
  await expect(ear).toHaveCSS("animation-name", "rabit-scene-ear")
  await expect(art.locator('[data-scene-part="sign"]')).toHaveCSS(
    "animation-name",
    "rabit-scene-sign",
  )
  const artwork = page.locator(".rabit-status-art")
  await artwork.hover()
  await expect(artwork).toHaveAttribute("data-pointer-lit", "")
  await page.getByRole("heading", { name: "Page not found" }).hover()
  await expect(artwork).not.toHaveAttribute("data-pointer-lit")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(ear).toHaveCSS("animation-name", "none")
  await expect(page.locator('link[rel="icon"][sizes="any"]')).toHaveAttribute(
    "href",
    "/assets/rabit/brand/favicon.svg",
  )
  await page.getByRole("button", { name: "Search docs" }).click()
  const search = page.getByRole("dialog", { name: "Rabit Command Center" })
  await search.getByRole("combobox").fill("Code and diagrams")
  await search
    .getByRole("option", { name: /Code and diagrams/i })
    .first()
    .click()
  await expect(page).toHaveURL(/\/docs\/authoring\/syntax\/code-and-diagrams$/)
})

test("hides the gallery in production", async ({ page }) => {
  test.skip(!isProduction, "Production-only route check")

  const response = await page.goto("/dev/assets")
  expect(response?.status()).toBe(404)
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible()
  await expect(
    page.getByRole("heading", { name: "Asset library" }),
  ).toHaveCount(0)
})

test("searches, filters, inspects, copies, and downloads registry assets", async ({
  page,
  context,
}) => {
  test.skip(isProduction, "The asset gallery runs in development")

  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text())
  })
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  const response = await page.goto("/dev/assets")
  expect(response?.status()).toBe(200)
  await expect(
    page.getByRole("heading", { name: "Asset library" }),
  ).toBeVisible()
  await expect(page.locator("main [role=status]")).toHaveText(
    "47 SVGs · 42 icons",
  )
  for (const name of [
    "Brand identity",
    "Landing illustrations",
    "Error illustrations",
    "Empty states",
    "System and utility",
    "Functional icons",
  ]) {
    await expect(page.getByRole("heading", { name, exact: true })).toBeVisible()
  }

  await choose(page, "Category", "Error illustrations")
  await expect(page.locator("main [role=status]")).toHaveText(
    "8 SVGs · 0 icons",
  )
  await page.getByRole("searchbox").fill("404")
  const card = page.getByRole("button", { name: /Inspect Page not found/ })
  await expect(card).toBeVisible()
  await expect(card.locator('[data-appearance="light"]')).toHaveCSS(
    "color-scheme",
    "light",
  )
  await expect(card.locator('[data-appearance="dark"]')).toHaveCSS(
    "color-scheme",
    "dark",
  )
  await choose(page, "SVG size", "32px")
  await expect(card.locator("img").first()).toHaveCSS("width", "32px")
  await card.click()

  const dialog = page.getByRole("dialog", { name: "Page not found" })
  await expect(dialog.getByText("400 × 400")).toBeVisible()
  const assetPath = "/assets/rabit/errors/404.svg"
  const svgResponse = await page.request.get(assetPath)
  const actualBytes = (await svgResponse.body()).byteLength
  await expect(
    dialog.getByText(`${actualBytes.toLocaleString("en")} bytes`),
  ).toBeVisible()
  await dialog.getByRole("button", { name: "Copy path" }).click()
  await expect(dialog.getByRole("status")).toHaveText("Asset path copied")
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    assetPath,
  )
  await dialog.getByRole("button", { name: "Copy usage" }).click()
  await expect(dialog.getByRole("status")).toHaveText("Component usage copied")
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    'name="404"',
  )

  const download = page.waitForEvent("download")
  await dialog.getByRole("link", { name: "Download SVG" }).click()
  expect((await download).suggestedFilename()).toBe("404.svg")
  await page.keyboard.press("Escape")
  await expect(dialog).toHaveCount(0)

  await choose(page, "Appearance", "Light")
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light")
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  )
  await choose(page, "Appearance", "Dark")
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(9, 9, 11)",
  )

  await choose(page, "Category", "Functional icons")
  await page.getByRole("searchbox").fill("wrap")
  await choose(page, "Icon size", "16px")
  const icon = page.getByRole("button", { name: "Inspect Wrap text icon" })
  await expect(icon.locator("svg")).toHaveAttribute("width", "16")
  await icon.click()
  await expect(page.getByRole("dialog", { name: "Wrap text" })).toBeVisible()
  expect(errors).toEqual([])
})
