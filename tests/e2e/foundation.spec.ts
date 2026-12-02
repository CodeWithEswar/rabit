import { expect, test, type Page } from "@playwright/test"

const production = process.env.PLAYWRIGHT_USE_PRODUCTION === "1"
const preview = (page: Page) =>
  page.frameLocator('iframe[title="Foundation preview"]')
const category = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Foundation categories" })
    .getByRole("button", { name, exact: true })

test("protects Foundation Studio routes at the server boundary", async ({
  request,
}) => {
  const [studio, frame, assets] = await Promise.all([
    request.get("/dev/foundation"),
    request.get("/dev/foundation/preview"),
    request.get("/dev/foundation/assets?limit=2"),
  ])
  if (production) {
    for (const result of [studio, frame, assets])
      expect(result.status()).toBe(404)
  } else {
    for (const result of [studio, frame, assets]) expect(result.ok()).toBe(true)
    const payload = await assets.json()
    expect(payload.count).toBeGreaterThan(2)
    expect(payload.assets).toHaveLength(2)
    expect(
      (await request.get("/dev/foundation/assets?limit=999")).status(),
    ).toBe(422)
  }
})

test.describe("Foundation Studio in development", () => {
  test.skip(production, "Foundation Studio is a development tool")

  test("uses inspector sizing, density, and states on the live surface action", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/dev/foundation")
    await category(page, "Surfaces").click()
    const frame = preview(page)
    const action = frame.getByRole("button", { name: "Copy preview settings" })
    await expect(action).toBeEnabled()

    async function choose(label: string, value: string) {
      await page.getByRole("combobox", { name: label, exact: true }).click()
      await page.getByRole("option", { name: value, exact: true }).click()
    }

    const initialHeight = (await action.boundingBox())?.height ?? 0
    await choose("Action size", "Large")
    await expect
      .poll(async () => (await action.boundingBox())?.height ?? 0)
      .toBeGreaterThan(initialHeight)
    await choose("Preview density", "Spacious")
    await expect(frame.getByRole("main")).toHaveAttribute(
      "data-density",
      "spacious",
    )
    await choose("Action state", "Disabled")
    await expect(action).toBeDisabled()
    await choose("Action state", "Loading")
    await expect(action).toHaveAttribute("aria-busy", "true")
    await choose("Action state", "Error")
    await expect(
      frame.getByText("Example error · Clipboard unavailable"),
    ).toBeVisible()
  })

  test("restores nested dialog focus and synchronizes local preferences across tabs", async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/dev/foundation")
    await category(page, "Overlays and feedback").click()
    const frame = preview(page)
    const opener = frame.getByRole("button", {
      name: "Open dialog",
      exact: true,
    })
    await opener.click()
    const parent = frame.getByRole("dialog", { name: "Layered dialog" })
    const nestedOpener = parent.getByRole("button", {
      name: "Open nested dialog",
    })
    await nestedOpener.click()
    const nested = frame.getByRole("dialog", { name: "Nested dialog" })
    await expect(nested).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(nested).toBeHidden()
    await expect(nestedOpener).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(opener).toBeFocused()

    const other = await context.newPage()
    await other.setViewportSize({ width: 1440, height: 900 })
    await other.goto("/dev/foundation")
    await category(other, "Storage and preferences").click()
    const preferences = preview(other)
    await expect(
      preferences.getByText("comfortable", { exact: true }),
    ).toBeVisible()
    await page.getByRole("combobox", { name: "Preview density" }).click()
    await page.getByRole("option", { name: "Compact", exact: true }).click()
    await expect(
      preferences.getByText("compact", { exact: true }),
    ).toBeVisible()
    await other.close()
  })

  test("validates conditional workflows, saves a review, and supports a live isolated theme", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/dev/foundation")
    await expect(
      page.getByRole("heading", { name: "Foundation Studio", exact: true }),
    ).toBeVisible()
    await expect(
      preview(page).getByRole("heading", {
        name: "Build with the same pieces",
      }),
    ).toBeVisible()
    await category(page, "Forms and workflows").click()
    const frame = preview(page)
    await expect(
      frame.getByRole("heading", { name: "Record an asset review" }),
    ).toBeVisible()
    await frame.getByRole("button", { name: "Continue", exact: true }).click()
    await expect(frame.locator(".foundation-form-errors")).toContainText(
      "Enter at least 3 characters",
    )
    await expect(
      frame.getByRole("textbox", { name: "Review title" }),
    ).toBeFocused()
    await frame
      .getByRole("textbox", { name: "Review title" })
      .fill("Review Rabit contrast")
    const notesToggle = frame.getByRole("checkbox", {
      name: "Include a notes step",
    })
    await notesToggle.click()
    await expect(notesToggle).toBeChecked()
    await expect(
      frame.getByRole("list", { name: "Workflow progress" }),
    ).toContainText("Notes")

    await page.getByRole("combobox", { name: "Preview theme" }).click()
    await page.getByRole("option", { name: "Rabit White", exact: true }).click()
    await expect(frame.locator("html")).toHaveAttribute("data-theme", "light")
    await expect(
      frame.getByRole("textbox", { name: "Review title" }),
    ).toHaveValue("Review Rabit contrast")
    await frame.getByRole("button", { name: "Continue", exact: true }).click()
    const reviewNotes = frame.getByRole("textbox", { name: "Review notes" })
    await expect(reviewNotes).toBeVisible()
    await reviewNotes.fill("Verify the ear and accessory colors.")
    await frame.getByRole("button", { name: "Continue", exact: true }).click()
    await frame
      .getByRole("button", { name: "Save review", exact: true })
      .click()
    await expect(frame.getByText("Last saved review")).toContainText(
      "Review Rabit contrast",
    )
    await page.reload()
    await expect(
      preview(page).getByRole("heading", {
        name: "Build with the same pieces",
      }),
    ).toBeVisible()
    await category(page, "Forms and workflows").click()
    await expect(preview(page).getByText("Last saved review")).toContainText(
      "Review Rabit contrast",
    )
  })

  test("loads the real catalog, runs commands, and fits the mobile inspector", async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/dev/foundation")
    await expect(
      preview(page).getByRole("heading", {
        name: "Build with the same pieces",
      }),
    ).toBeVisible()
    await page.getByRole("button", { name: "Commands", exact: true }).click()
    await page.getByRole("option", { name: "Open the asset registry" }).click()
    const frame = preview(page)
    await expect(
      frame.getByRole("heading", { name: "Asset registry" }),
    ).toBeVisible()
    const search = frame.getByRole("searchbox", { name: "Search Rabit assets" })
    await search.fill("Rabit logo")
    const row = frame.getByRole("row").filter({ hasText: "Rabit logo" }).first()
    await expect(row).toBeVisible()
    await row.getByRole("checkbox").click()
    await expect(frame.getByText("1 selected", { exact: true })).toBeVisible()
    await row.getByRole("button", { name: "Details", exact: true }).click()
    await expect(
      frame.getByText("/assets/rabit/brand/logo.svg", { exact: true }),
    ).toBeVisible()

    await context.setOffline(true)
    await search.fill("no matches for this asset")
    await expect(
      frame.getByText("Offline · showing available records"),
    ).toBeVisible()
    await context.setOffline(false)
    await expect(
      frame.getByText("No assets match the current filters."),
    ).toBeVisible()

    await page.setViewportSize({ width: 320, height: 760 })
    await page.getByRole("button", { name: "Properties", exact: true }).click()
    const inspector = page.getByRole("dialog", { name: "Preview properties" })
    await inspector.getByRole("combobox", { name: "Preview viewport" }).click()
    await page.getByRole("option", { name: "320 px", exact: true }).click()
    await inspector.getByRole("button", { name: "Close dialog" }).click()
    await expect
      .poll(() =>
        page
          .locator('iframe[title="Foundation preview"]')
          .evaluate(
            (element: HTMLIFrameElement) => element.contentWindow?.innerWidth,
          ),
      )
      .toBe(320)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320)
  })

  test("rejects unsupported files and previews a local JSON file as text", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto("/dev/foundation")
    await expect(
      preview(page).getByRole("heading", {
        name: "Build with the same pieces",
      }),
    ).toBeVisible()
    await category(page, "File management").click()
    const frame = preview(page)
    const input = frame.locator('input[type="file"]')
    await input.setInputFiles({
      name: "unsafe.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from("<svg/>"),
    })
    await expect(frame.locator(".foundation-field-error")).toContainText(
      "unsupported file extension",
    )
    await input.setInputFiles({
      name: "example.json",
      mimeType: "application/json",
      buffer: Buffer.from('{"value":"<b>example</b>"}'),
    })
    await frame
      .getByRole("button", { name: "Read first file", exact: true })
      .click()
    await expect(
      frame.getByRole("region", { name: "example.json" }),
    ).toContainText("<b>example</b>")
  })

  test("renders Phase 15.3 mandatory 2FA preview steps without overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/dev/foundation")
    await category(page, "Overlays and feedback").click()
    const frame = preview(page)
    await expect(
      frame.getByRole("heading", { name: "Secure your account" }),
    ).toBeVisible()
    await frame.getByRole("button", { name: "Step: qr" }).click()
    await expect(
      frame.getByRole("heading", { name: "Scan authenticator code" }),
    ).toBeVisible()
    await frame.getByRole("button", { name: "Step: verify" }).click()
    await expect(
      frame.getByRole("heading", { name: "Verify authenticator" }),
    ).toBeVisible()
    await frame.getByRole("button", { name: "Step: recovery" }).click()
    await expect(
      frame.getByRole("heading", { name: "Recovery options" }),
    ).toBeVisible()
    await frame.getByRole("button", { name: "Step: success" }).click()
    await expect(
      frame.getByRole("heading", { name: "Two-factor authentication enabled" }),
    ).toBeVisible()
  })
})
