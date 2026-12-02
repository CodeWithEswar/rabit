import { expect, test, type Locator, type Page } from "@playwright/test"
import { resolve } from "node:path"

const studio = "/settings/appearance"
const swatch = (page: Page, label: string) =>
  page.getByRole("textbox", { name: label, exact: true })
const preview = (page: Page) =>
  page.frameLocator('iframe[title="Rabit theme preview"]')

async function choose(page: Page, label: string, value: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click()
  await page.getByRole("option", { name: value, exact: true }).click()
}
async function section(page: Page, name: string) {
  await page
    .getByRole("navigation", { name: "Theme categories" })
    .getByRole("button", { name, exact: true })
    .click()
}
async function setting(page: Page, name: string) {
  await page.getByRole("button", { name: "Theme actions", exact: true }).click()
  await page.getByRole("menuitem", { name, exact: true }).click()
}
async function openStudio(page: Page) {
  await page.setViewportSize({ width: 1440, height: 980 })
  await page.goto(studio, { timeout: 120_000 })
  await expect(
    page.getByRole("button", { name: "Save theme", exact: true }),
  ).toBeEnabled({ timeout: 60_000 })
  await expect(
    preview(page).getByRole("heading", { name: "Binary Search" }),
  ).toBeVisible({ timeout: 60_000 })
}
async function setColor(page: Page, label: string, value: string) {
  const field = swatch(page, label)
  await field.fill(value)
  await field.press("Tab")
}

async function expectPreviewFits(frame: Locator, width: number) {
  await expect
    .poll(() =>
      frame.evaluate((element: HTMLIFrameElement) => {
        const bounds = element.getBoundingClientRect()
        const panel = element
          .closest(".studio-preview-window")!
          .getBoundingClientRect()
        return {
          viewport: element.contentWindow?.innerWidth,
          fits:
            bounds.left >= panel.left - 1 && bounds.right <= panel.right + 1,
        }
      }),
    )
    .toEqual({ viewport: width, fits: true })
}

test("fits preview presets without cropping and keeps editor actions reachable", async ({
  page,
}) => {
  await openStudio(page)
  await page.setViewportSize({ width: 1024, height: 740 })
  const frame = page.locator('iframe[title="Rabit theme preview"]')
  const editor = page.getByRole("region", { name: "Global colors" })

  await choose(page, "Preview viewport", "430 px")
  await section(page, "Global colors")
  await editor.evaluate((panel) => {
    panel.scrollTop = panel.scrollHeight
  })
  await expect
    .poll(() => editor.evaluate((panel) => panel.scrollTop))
    .toBeGreaterThan(0)
  await expect(
    page.getByRole("button", { name: "Save theme" }),
  ).toBeInViewport()
  await expect(
    page.getByRole("button", { name: "Reset appearance" }),
  ).toBeInViewport()
  await section(page, "Typography")
  await expect(
    page.getByRole("heading", { name: "Typography", exact: true }),
  ).toBeInViewport()

  for (const width of [1536, 1024, 768]) {
    await page.setViewportSize({ width, height: 740 })
    await expectPreviewFits(frame, 430)
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBe(width)
  }

  await page.setViewportSize({ width: 390, height: 740 })
  await page
    .getByRole("region", { name: "Theme actions" })
    .getByRole("button", { name: "Preview", exact: true })
    .click()
  const dialog = page.getByRole("dialog", { name: "Fullscreen preview" })
  await expect(dialog).toBeVisible()
  const fullscreen = dialog.locator("iframe")
  await expectPreviewFits(fullscreen, 430)
  await expect(
    fullscreen.contentFrame().getByRole("heading", { name: "Binary Search" }),
  ).toBeVisible({ timeout: 30_000 })
})

test("uses the themed color picker with touch-sized controls and grouped undo", async ({
  page,
}) => {
  await openStudio(page)
  await section(page, "Global colors")
  const canvas = swatch(page, "Canvas")
  const startingColor = await canvas.inputValue()
  await page.setViewportSize({ width: 390, height: 820 })
  await page.getByRole("button", { name: "Pick Canvas", exact: true }).click()
  const picker = page.locator(".studio-color-popover")
  await expect(picker.getByRole("slider", { name: "Hue" })).toBeVisible()
  expect(
    await picker.evaluate((element) => ({
      width: getComputedStyle(element, "::-webkit-scrollbar").width,
      arrows: getComputedStyle(element, "::-webkit-scrollbar-button").display,
    })),
  ).toEqual({ width: "4px", arrows: "none" })
  const plane = picker.locator(".studio-color-plane")
  const box = (await plane.boundingBox())!
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.7)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.24, {
    steps: 5,
  })
  await page.mouse.up()
  await expect(canvas).not.toHaveValue(startingColor)
  await picker.getByRole("button", { name: "Close color picker" }).click()
  await setting(page, "Undo theme edit")
  await expect(canvas).toHaveValue(startingColor)

  await page.setViewportSize({ width: 320, height: 760 })
  await page.getByRole("button", { name: "Pick Canvas", exact: true }).click()
  const bounds = (await picker.boundingBox())!
  expect(bounds.x).toBeGreaterThanOrEqual(0)
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(320)
  await picker.getByRole("slider", { name: "Opacity" }).press("Home")
  await expect(canvas).toHaveValue(/^#[\da-f]{6}00$/)
  await page.keyboard.press("Escape")
  await expect(picker).toBeHidden()
  await expect(
    page.getByRole("button", { name: "Save theme" }),
  ).toBeInViewport()
})

test("keeps the compact category selector reachable while scrolling", async ({
  page,
}) => {
  await openStudio(page)
  const categoryBar = page.locator(".studio-category-mobile")
  const heading = page.getByRole("heading", {
    name: "Buttons and controls",
    exact: true,
  })
  for (const width of [390, 768]) {
    await page.setViewportSize({ width, height: 820 })
    await choose(page, "Customization category", "Code syntax")
    const editor = page.getByRole("region", {
      name: "Code syntax",
      exact: true,
    })

    if (width === 390) {
      await page.evaluate(() =>
        window.scrollTo({ top: 1100, behavior: "instant" }),
      )
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(200)
    } else {
      await editor.evaluate((element) => {
        element.scrollTop = 1100
      })
      await expect
        .poll(() => editor.evaluate((element) => element.scrollTop))
        .toBeGreaterThan(200)
    }
    await expect(categoryBar.getByRole("combobox")).toBeInViewport({ ratio: 1 })
    await choose(page, "Customization category", "Buttons and controls")
    await expect(heading).toBeInViewport({ ratio: 1 })
    const bar = (await categoryBar.boundingBox())!
    const title = (await heading.boundingBox())!
    expect(title.y).toBeGreaterThanOrEqual(bar.y + bar.height)
  }
})

test("previews locally, applies across navigation, and cancels without committing", async ({
  page,
}) => {
  await openStudio(page)
  const app = page.locator("html")
  const sample = preview(page).locator("html")
  await expect(app).toHaveCSS("background-color", "rgb(9, 9, 11)")
  await section(page, "Global colors")
  await setColor(page, "Canvas", "#202942")
  await expect(sample).toHaveCSS("background-color", "rgb(32, 41, 66)")
  await expect(app).toHaveCSS("background-color", "rgb(9, 9, 11)")
  await choose(page, "Preview scope", "Entire app")
  await expect(app).toHaveCSS("background-color", "rgb(32, 41, 66)")
  await page
    .getByRole("navigation", { name: "Workspace navigation" })
    .getByRole("link", { name: "Knowledge Library" })
    .click()
  await page.waitForURL((url) => url.pathname === "/docs", {
    timeout: 90_000,
    waitUntil: "commit",
  })
  await expect(app).toHaveCSS("background-color", "rgb(32, 41, 66)")
  await page.goBack({ timeout: 90_000 })
  await expect(
    page.getByRole("button", { name: "Cancel", exact: true }),
  ).toBeVisible()
  await page.getByRole("button", { name: "Cancel", exact: true }).click()
  await page
    .getByRole("button", { name: "Discard changes", exact: true })
    .click()
  await expect(app).toHaveCSS("background-color", "rgb(9, 9, 11)")
  await expect(sample).toHaveCSS("background-color", "rgb(9, 9, 11)")
})

test("loads real fonts, updates Shiki and Mermaid, then saves across tabs and reloads", async ({
  page,
  context,
}) => {
  const other = await context.newPage()
  await other.goto(studio, { timeout: 120_000 })
  await openStudio(page)
  await section(page, "Fonts")
  await choose(page, "Font family", "Inter")
  await expect(preview(page).locator("body")).toHaveCSS(
    "font-family",
    /Rabit inter/,
    { timeout: 20_000 },
  )
  await choose(page, "Font role", "Code blocks")
  await choose(page, "Font family", "JetBrains Mono")
  await expect(preview(page).locator(".rc-code-lines")).toHaveCSS(
    "font-family",
    /Rabit jetbrains-mono/,
    { timeout: 20_000 },
  )
  await section(page, "Code syntax")
  await setColor(page, "Keyword", "#e35c87")
  await expect(
    preview(page).locator('span[style*="var(--syntax-keyword)"]').first(),
  ).toHaveCSS("color", "rgb(227, 92, 135)", { timeout: 20_000 })
  await section(page, "Mermaid diagrams")
  await setColor(page, "Node fill", "#484578")
  await preview(page)
    .getByRole("figure", { name: "Search steps", exact: true })
    .scrollIntoViewIfNeeded()
  const diagram = preview(page).locator(".rc-diagram-canvas img")
  await diagram.waitFor({ timeout: 30_000 })
  await expect
    .poll(
      () =>
        diagram.evaluate(async (node) =>
          (
            await (await fetch((node as HTMLImageElement).src)).text()
          ).toLowerCase(),
        ),
      { timeout: 30_000 },
    )
    .toContain("#484578")
  await section(page, "Global colors")
  await setColor(page, "Canvas", "#142637")
  await page
    .getByRole("textbox", { name: "Theme name", exact: true })
    .fill("Local Ocean")
  await page.getByRole("button", { name: "Save theme", exact: true }).click()
  await expect(page.locator("html")).toHaveCSS(
    "background-color",
    "rgb(20, 38, 55)",
  )
  await expect(other.locator("html")).toHaveCSS(
    "background-color",
    "rgb(20, 38, 55)",
    { timeout: 20_000 },
  )
  await page.reload({ timeout: 120_000 })
  await expect(page.locator("html")).toHaveCSS(
    "background-color",
    "rgb(20, 38, 55)",
  )
  await expect(page.locator("body")).toHaveCSS("font-family", /Rabit inter/)
})

test("syncs Monaco edits and imports only mapped VS Code properties", async ({
  page,
  context,
}) => {
  await openStudio(page)
  await page.getByRole("button", { name: "JSON", exact: true }).click()
  const editor = page.locator(".monaco-editor .view-lines")
  await expect(editor).toBeVisible({ timeout: 90_000 })
  await editor.click()
  await page.keyboard.press("Control+End")
  await page.keyboard.insertText("!")
  await expect(
    page.getByRole("button", { name: "Restore valid JSON" }),
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Save theme", exact: true }),
  ).toBeDisabled()
  await page.getByRole("button", { name: "Restore valid JSON" }).click()
  await expect(
    page.getByRole("button", { name: "Save theme", exact: true }),
  ).toBeEnabled()
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await setting(page, "Copy theme JSON")
  await expect(
    page.getByText("Theme JSON copied", { exact: true }),
  ).toBeVisible()
  const configuration = JSON.parse(
    await page.evaluate(() => navigator.clipboard.readText()),
  )
  configuration.colors = { background: "#2b3548" }
  await page.evaluate(
    (source) => navigator.clipboard.writeText(source),
    JSON.stringify(configuration, null, 2),
  )
  await editor.click()
  await page.keyboard.press("Control+a")
  await page.keyboard.press("Control+v")
  await expect(preview(page).locator("html")).toHaveCSS(
    "background-color",
    "rgb(43, 53, 72)",
  )
  await section(page, "Global colors")
  await expect(swatch(page, "Canvas")).toHaveValue("#2b3548")
  await page.getByRole("button", { name: "JSON", exact: true }).click()
  if (await page.evaluate(() => document.fullscreenEnabled)) {
    await page
      .getByRole("button", { name: "Fullscreen JSON", exact: true })
      .click()
    await expect(
      page.getByRole("button", { name: "Exit fullscreen", exact: true }),
    ).toBeVisible()
    await page
      .getByRole("button", { name: "Exit fullscreen", exact: true })
      .click()
  }
  await setting(page, "Import JSON")
  await page.getByRole("textbox", { name: "Pasted theme JSON" }).fill(
    JSON.stringify({
      name: "Imported clay",
      type: "light",
      colors: {
        "editor.background": "#ecdcca",
        focusBorder: "#4d3520",
        "editor.fontFamily": "url(remote)",
      },
      tokenColors: [{ scope: "keyword", settings: { foreground: "#792d56" } }],
    }),
  )
  await page.getByRole("button", { name: "Review import" }).click()
  await expect(page.getByText("1 unsupported properties")).toBeVisible()
  await page.getByRole("button", { name: "Open imported theme" }).click()
  await expect(page.getByRole("textbox", { name: "Theme name" })).toHaveValue(
    "Imported clay",
  )
  await expect(preview(page).locator(".rc-code-scroll")).toHaveCSS(
    "background-color",
    "rgb(236, 220, 202)",
  )
})

test("switches system palettes, validates and uses a local font, and fits mobile", async ({
  page,
}) => {
  await openStudio(page)
  await choose(page, "System light", "Rabit Paper")
  await choose(page, "System dark", "Nord-inspired")
  await page.getByRole("button", { name: "Use system", exact: true }).click()
  await page.emulateMedia({ colorScheme: "light" })
  await expect(page.locator("html")).toHaveCSS(
    "background-color",
    "rgb(251, 247, 239)",
  )
  await page.emulateMedia({ colorScheme: "dark" })
  await expect(page.locator("html")).toHaveCSS(
    "background-color",
    "rgb(38, 44, 55)",
  )
  await section(page, "Fonts")
  await page.getByRole("button", { name: "Upload font" }).click()
  const file = page.getByLabel("Font file", { exact: true })
  await file.setInputFiles({
    name: "not-a-font.woff2",
    mimeType: "font/woff2",
    buffer: Buffer.from("invalid file"),
  })
  await page.getByText("I have permission to use this font.").click()
  await page.getByRole("button", { name: "Add font", exact: true }).click()
  await expect(
    page.getByText("Choose a valid WOFF2, WOFF, TTF or OTF font."),
  ).toBeVisible()
  await file.setInputFiles(
    resolve(
      "apps/web/node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
    ),
  )
  await page.getByRole("button", { name: "Add font", exact: true }).click()
  await expect(
    page.getByRole("dialog", { name: "Upload a local font" }),
  ).toHaveCount(0)
  await choose(page, "Font family", "inter-latin-wght-normal")
  await expect(preview(page).locator("body")).toHaveCSS(
    "font-family",
    /Rabit font-/,
  )
  await page.emulateMedia({ reducedMotion: "reduce" })
  for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 920 })
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBe(width)
  }
  await page.setViewportSize({ width: 390, height: 820 })
  await page
    .getByRole("region", { name: "Theme actions" })
    .getByRole("button", { name: "Preview", exact: true })
    .click()
  await expect(
    page.getByRole("dialog", { name: "Fullscreen preview" }),
  ).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(
    page.getByRole("dialog", { name: "Fullscreen preview" }),
  ).toHaveCount(0)
})
