import { expect, test } from "@playwright/test"

import { themeStorageKey } from "../../apps/web/src/config/theme"

test("Rabit starts with dark Solid Bevel and serves both Geist fonts locally", async ({
  page,
}) => {
  const errors: string[] = []
  const fontRequests: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text())
  })
  page.on("request", (request) => {
    if (request.resourceType() === "font") fontRequests.push(request.url())
  })

  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" })
  const response = await page.goto("/")
  expect(response?.status()).toBe(200)
  await expect(page).toHaveTitle(/Rabit — Computer Science/)
  await expect(
    page.getByRole("heading", { name: "Follow your curiosity.", level: 1 }),
  ).toBeVisible()
  await expect(page.getByRole("main")).toContainText("Learn. Build. Evolve.")
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark")
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(9, 9, 11)",
  )
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark")
  await expect(page.locator("html")).toHaveCSS(
    "--duration-normal",
    /^0(?:ms|s)$/,
  )
  await expect(page.locator("html")).toHaveCSS(
    "--duration-spring",
    /^0(?:ms|s)$/,
  )

  const loadedFonts = await page.evaluate(async () => {
    const style = getComputedStyle(document.body)
    const families = ["--font-geist-sans", "--font-geist-mono"].map((token) =>
      style.getPropertyValue(token).split(",")[0]?.trim(),
    )
    const fonts = await Promise.all(
      families.map((family) => document.fonts.load(`16px ${family}`)),
    )
    return fonts.map((faces) => faces.some(({ status }) => status === "loaded"))
  })

  expect(loadedFonts).toEqual([true, true])
  expect(fontRequests.length).toBeGreaterThanOrEqual(2)
  expect(
    fontRequests.every(
      (url) => new URL(url).origin === new URL(page.url()).origin,
    ),
  ).toBe(true)
  expect(errors).toEqual([])
})

test("saved light preference applies before Next client bundles run", async ({
  page,
}) => {
  await page.addInitScript(
    (key) => localStorage.setItem(key, "light"),
    themeStorageKey,
  )
  await page.route("**/_next/static/**/*.js", (route) => route.abort())

  await page.goto("/")

  await expect(page.locator("html")).toHaveAttribute("data-theme", "light")
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  )
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light")
})

test("system preference follows appearance changes during the session", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" })
  await page.addInitScript(
    (key) => localStorage.setItem(key, "system"),
    themeStorageKey,
  )
  await page.goto("/")
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light")

  await page.emulateMedia({ colorScheme: "dark" })
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark")
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark")
  expect(
    await page.evaluate((key) => localStorage.getItem(key), themeStorageKey),
  ).toBe("system")
})

test("a narrow viewport has no page overflow and the 404 is accessible", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 })
  const response = await page.goto("/missing-page")
  expect(response?.status()).toBe(404)
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible()
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
    "content",
    /width=device-width/,
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  )

  await page.keyboard.press("Tab")
  await expect(page.getByRole("link", { name: "Rabit home" })).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(page.getByRole("button", { name: "Appearance" })).toBeFocused()
  await page.keyboard.press("Tab")
  const returnLink = page.getByRole("link", { name: "Return to Rabit" })
  await expect(returnLink).toBeFocused()
  await expect(returnLink).toHaveCSS("outline-style", "solid")
  await page.keyboard.press("Enter")
  await expect(
    page.getByRole("heading", { name: "Follow your curiosity.", level: 1 }),
  ).toBeVisible()
})

test("reports a lost connection and replaces the notice on reconnect", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width: 390, height: 780 })
  await page.goto("/docs")
  const notice = page.locator(".rabit-connection-toast")
  await expect(notice).toHaveCount(0)

  await context.setOffline(true)
  await expect(
    notice.getByRole("heading", { name: "You're offline" }),
  ).toBeVisible()
  await expect(
    notice.locator('[data-scene="offline"] svg.rabit-status-drawing'),
  ).toBeVisible()
  await expect(
    notice.getByRole("button", { name: "Close toast" }),
  ).toBeVisible()
  await expect(
    page.getByRole("heading", {
      name: "Understand the fundamentals.",
      exact: true,
    }),
  ).toBeVisible()

  await context.setOffline(false)
  await expect(notice).toHaveCount(1)
  await expect(
    notice.getByRole("heading", { name: "You're back online" }),
  ).toBeVisible()
  await expect(notice).toHaveCount(0, { timeout: 9_000 })
})
