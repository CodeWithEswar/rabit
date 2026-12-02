import { expect, test, type Page } from "@playwright/test"

function activeSurfaceColor(page: Page) {
  return page.evaluate(() => {
    const sample = document.createElement("span")
    sample.style.backgroundColor = "var(--surface-active)"
    document.body.append(sample)
    const color = getComputedStyle(sample).backgroundColor
    sample.remove()
    return color
  })
}

test("applies the shared select sizes and keeps widths stable as values change", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 820 },
    hasTouch: true,
    isMobile: true,
  })
  try {
    await page.goto("/design-system/forms/select")
    for (const [name, height] of [
      ["Compact view", "28px"],
      ["Environment", "36px"],
      ["Large sort order", "44px"],
    ]) {
      await expect(page.getByRole("combobox", { name, exact: true })).toHaveCSS(
        "height",
        height!,
      )
    }
    const select = page.getByRole("combobox", {
      name: "Environment",
      exact: true,
    })
    const width = (await select.boundingBox())?.width
    await select.click()
    const production = page.getByRole("option", {
      name: "Production",
      exact: true,
    })
    await expect(production).toHaveCSS("height", "32px")
    await production.click()
    await expect(select).toHaveText("Production")
    expect((await select.boundingBox())?.width).toBe(width)
  } finally {
    await page.close()
  }
})

const production = process.env.PLAYWRIGHT_USE_PRODUCTION === "1"

test("renders MDX with navigation, live Select, properties, and an outline", async ({
  page,
}) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text())
  })
  await page.goto("/design-system/forms/select")
  await expect(
    page.getByRole("heading", { level: 1, name: "Select" }),
  ).toBeVisible()
  await expect(
    page
      .getByRole("navigation", { name: "Design system components" })
      .getByRole("link", { name: "Select", exact: true }),
  ).toHaveAttribute("aria-current", "page")
  await expect(
    page
      .getByRole("navigation", { name: "On this page" })
      .getByRole("link", { name: "Properties" }),
  ).toHaveAttribute("href", "#properties")
  await expect(page.getByRole("button", { name: "Appearance" })).toBeEnabled()
  const select = page.getByRole("combobox", { name: "Environment" })
  await select.press("ArrowDown")
  await expect(page.getByRole("listbox")).toBeVisible()
  const preview = page.getByRole("option", { name: "Preview", exact: true })
  const production = page.getByRole("option", {
    name: "Production",
    exact: true,
  })
  const activeSurface = await activeSurfaceColor(page)
  await preview.hover()
  await expect(preview).toHaveCSS("background-color", activeSurface)
  await page.keyboard.press("ArrowDown")
  await expect(production).toHaveCSS("background-color", activeSurface)
  await expect(preview).not.toHaveCSS("background-color", activeSurface)
  await preview.click()
  await expect(select).toHaveText("Preview")
  await expect(page.getByText("Selected environment: Preview")).toBeVisible()
  await expect(page.getByRole("table")).toContainText("onValueChange")
  await expect(page.getByRole("heading", { name: "Use cases" })).toBeVisible()
  expect(errors).toEqual([])
})

test("restores focus and fires feedback only after confirming an alert dialog", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/design-system/overlays/alert-dialog")
  const trigger = page.getByRole("button", {
    name: "Remove draft",
    exact: true,
  })
  await trigger.click()
  const dialog = page.getByRole("alertdialog")
  await expect(dialog).toHaveCSS("animation-name", "ui-fade, ui-arrive")
  const cancel = dialog.getByRole("button", { name: "Keep draft" })
  await expect(cancel).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(
    dialog.getByRole("button", { name: "Remove draft" }),
  ).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await expect(page.getByText("Draft removed", { exact: true })).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await trigger.click()
  await expect(dialog).toHaveCSS("animation-name", "none")
  await dialog.getByRole("button", { name: "Remove draft" }).click()
  await expect(page.getByText("Draft removed", { exact: true })).toBeVisible()
})

test("searches the reference and copies and wraps actual example code", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/design-system")
  await page.getByRole("button", { name: "Search components" }).click()
  const search = page.getByRole("combobox", { name: /Search Rabit/i })
  await expect(search).toBeFocused()
  await search.fill("CodeContainer")
  await page
    .getByRole("option", { name: /CodeContainer/i })
    .first()
    .click()
  await expect(page).toHaveURL(/\/design-system\/developer\/code-container$/, {
    timeout: 20_000,
  })
  await page.getByRole("tab", { name: "Code", exact: true }).click()
  await expect(
    page
      .locator(
        ".rc-code-text [style*='--syntax-dark'][style*='--syntax-light']",
      )
      .first(),
  ).toBeVisible()
  const wrap = page.getByRole("button", { name: "Wrap", exact: true })
  await wrap.click()
  await expect(wrap).toHaveAttribute("aria-pressed", "true")
  await expect(page.locator("pre[data-wrapped]")).toBeVisible()
  await page.getByRole("button", { name: "Copy code" }).click()
  await expect(
    page.getByText("Copied to clipboard", { exact: true }),
  ).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "<UI.CodeContainer",
  )
})

test("uses searchable options and keyboard selection in Combobox", async ({
  page,
}) => {
  await page.goto("/design-system/forms/combobox")
  await page.getByRole("button", { name: "Framework" }).click()
  const filter = page
    .getByRole("dialog", { name: "Framework" })
    .getByRole("combobox", { name: "Framework" })
  await filter.fill("Astro")
  await expect(page.getByRole("option", { name: "Astro" })).toBeVisible()
  await page.keyboard.press("Enter")
  await expect(
    page.getByRole("button", { name: "Framework: Astro" }),
  ).toBeFocused()
})

test("renders the reference at desktop, tablet, and mobile widths in both themes", async ({
  page,
}) => {
  await page.goto("/design-system/actions/button")
  const appearance = page.getByRole("button", {
    name: "Appearance",
    exact: true,
  })
  await appearance.click()
  await page.getByRole("menuitem", { name: "Light", exact: true }).click()
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light")
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  )
  await appearance.click()
  await page.getByRole("menuitem", { name: "Dark", exact: true }).click()
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(9, 9, 11)",
  )

  for (const width of [1440, 900, 360]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(
      page.getByRole("heading", { level: 1, name: "Button" }),
    ).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width)
  }
  await page.getByRole("switch", { name: "Loading" }).click()
  await expect(
    page.getByRole("button", { name: "Save changes" }),
  ).toBeDisabled()
  await page.getByRole("button", { name: "Open component navigation" }).click()
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Select", exact: true })
    .click()
  await expect(page).toHaveURL(/\/design-system\/forms\/select$/, {
    timeout: 15_000,
  })
  await expect(
    page.getByRole("heading", { level: 1, name: "Select" }),
  ).toBeVisible({ timeout: 15_000 })
})

test("shows the development catalog only in development", async ({ page }) => {
  const response = await page.goto("/dev/ui")
  expect(response?.status()).toBe(production ? 404 : 200)
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: production ? "Page not found" : "Design system",
    }),
  ).toBeVisible()
})

test("groups the playgrounds in the shared shell and opens their MDX guides", async ({
  page,
  request,
}) => {
  await page.goto("/design-system")
  const nav = page.getByRole("navigation", { name: "Design system components" })
  const playgrounds = nav.getByRole("region", { name: "Playgrounds" })
  if (production) {
    await expect(playgrounds).toHaveCount(0)
    expect(
      (await request.get("/design-system/playgrounds/foundation")).status(),
    ).toBe(404)
    return
  }

  await expect(playgrounds.getByRole("link")).toHaveText([
    "Foundation Studio",
    "Content playground",
    "Motion playground",
    "Particle playground",
    "Scrollbar playground",
    "Asset library",
    "Recovery preview",
  ])
  const sidebar = page.locator(".ds-sidebar")
  await sidebar.evaluate((element) =>
    element.setAttribute("data-persistence-check", "mounted"),
  )
  await playgrounds.getByRole("link", { name: "Foundation Studio" }).click()
  await expect(page).toHaveURL(/\/design-system\/playgrounds\/foundation$/)
  await expect(sidebar).toHaveAttribute("data-persistence-check", "mounted")
  await expect(
    playgrounds.getByRole("link", { name: "Foundation Studio" }),
  ).toHaveAttribute("aria-current", "page")
  await expect(
    page.getByRole("heading", { name: "Use the studio" }),
  ).toBeVisible()
  await expect(
    page.getByText("Preview isolation", { exact: true }),
  ).toBeVisible()
  await expect(
    page
      .locator(".ds-playground-copy .rc-code-text [style*='--syntax-dark']")
      .first(),
  ).toBeVisible()

  await expect(
    page.getByRole("button", { name: "Commands", exact: true }),
  ).toBeEnabled()
  await page.keyboard.press("Control+Shift+k")
  await expect(
    page.getByRole("dialog", { name: "Commands", exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole("dialog", { name: "Search the design system" }),
  ).toBeHidden()
  await page.keyboard.press("Escape")

  await page.setViewportSize({ width: 360, height: 800 })
  await page.getByRole("button", { name: "Open component navigation" }).click()
  await page
    .getByRole("dialog", { name: "Design system" })
    .getByRole("link", { name: "Content playground" })
    .click()
  await expect(
    page.getByRole("heading", { level: 1, name: "Content playground" }),
  ).toBeVisible()
  await expect(page.getByRole("dialog", { name: "Design system" })).toBeHidden()
  await expect(
    page.getByRole("textbox", { name: "Markdown source" }),
  ).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  )
})

test("highlights dropdown actions under the pointer and with the keyboard", async ({
  page,
}) => {
  await page.goto("/design-system/overlays/dropdown-menu")
  await expect(page.getByRole("button", { name: "Appearance" })).toBeEnabled()
  const trigger = page.getByRole("button", { name: "Draft actions" })
  await trigger.press("ArrowDown")
  const menu = page.getByRole("menu")
  const rename = menu.getByRole("menuitem", { name: "Rename draft" })
  const duplicate = menu.getByRole("menuitem", { name: "Duplicate draft" })
  const activeSurface = await activeSurfaceColor(page)
  await expect(rename).toBeFocused()
  await expect(rename).toHaveCSS("background-color", activeSurface)
  await duplicate.hover()
  await expect(duplicate).toHaveCSS("background-color", activeSurface)
  await expect(rename).not.toHaveCSS("background-color", activeSurface)
  await page.keyboard.press("ArrowUp")
  await expect(rename).toBeFocused()
  await page.keyboard.press("ArrowDown")
  await expect(duplicate).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(
    page.getByText("Draft duplicated", { exact: true }),
  ).toBeVisible()
  await expect(trigger).toBeFocused()
})

test("connects React Hook Form and Zod errors to the shared input", async ({
  page,
}) => {
  await page.goto("/design-system/forms/form-field")
  const field = page.getByRole("textbox", { name: "Component name" })
  await page.getByRole("button", { name: "Validate name" }).click()
  await expect(field).toHaveAttribute("aria-invalid", "true")
  await expect(field).toHaveAccessibleDescription(
    /Enter a PascalCase component name/,
  )
  await field.fill("NavigationItem")
  await page.getByRole("button", { name: "Validate name" }).click()
  await expect(
    page.getByText("NavigationItem is valid", { exact: true }),
  ).toBeVisible()
  await expect(field).not.toHaveAttribute("aria-invalid", "true")
})
