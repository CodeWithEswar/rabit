import { expect, test, type Page } from "@playwright/test"

const authoring = "/docs/authoring"
const codePage = authoring + "/syntax/code-and-diagrams"

async function openDoc(page: Page, route: string) {
  const response = await page.goto(route, { timeout: 90_000 })
  expect(response?.status()).toBe(200)
  await expect(
    page.getByRole("button", { name: "Appearance", exact: true }),
  ).toBeEnabled()
}

test("indexes published subjects, valid article links, and documentation metadata", async ({
  page,
  request,
}) => {
  await openDoc(page, "/docs")
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Understand the fundamentals.",
    }),
  ).toBeVisible()
  const subjects = page.getByRole("region", { name: "Subjects" })
  await expect(subjects.getByRole("link")).toHaveCount(4)
  await expect(
    subjects.getByRole("link", { name: /Content authoring/ }),
  ).toContainText("2 articles")
  await subjects.getByRole("link", { name: /Getting started/ }).click()
  await expect(
    page.getByRole("heading", { level: 1, name: "Getting started" }),
  ).toBeVisible()
  await expect(page).toHaveTitle(/Getting started/)
  const passport = page.getByRole("navigation", {
    name: "Previous and next articles",
  })
  await expect(
    passport.getByRole("link", { name: /Next Reading preferences/ }),
  ).toHaveAttribute("href", "/docs/getting-started/reading")
  await passport.getByRole("link", { name: /Next Reading preferences/ }).click()
  await expect(
    page
      .getByRole("navigation", { name: "Breadcrumb" })
      .getByRole("link", { name: "Getting started" }),
  ).toHaveAttribute("href", "/docs/getting-started")
  await expect(
    page
      .getByRole("navigation", { name: "Previous and next articles" })
      .getByRole("link", { name: /Previous Getting started/ }),
  ).toBeVisible()

  const [missing, sitemap, robots] = await Promise.all([
    request.get("/docs/unpublished/article"),
    request.get("/sitemap.xml"),
    request.get("/robots.txt"),
  ])
  expect(missing.status()).toBe(404)
  expect(await missing.text()).toContain("Documentation page not found")
  const xml = await sitemap.text()
  expect(xml).toContain(codePage)
  expect(xml).not.toContain("/dev/")
  expect(await robots.text()).toContain("Disallow: /dev/")
})

test("switches subjects and filters the hierarchical sidebar", async ({
  page,
}) => {
  await openDoc(page, "/docs/getting-started/reading")
  const sidebar = page.getByRole("complementary", {
    name: "Documentation sidebar",
  })
  const subject = sidebar.getByRole("button", { name: /Documentation subject/ })
  await subject.click()
  const authoringOption = page.getByRole("option", {
    name: "Content authoring",
  })
  await expect(authoringOption).toHaveCSS("opacity", "1")
  await page
    .getByRole("combobox", { name: "Documentation subject" })
    .fill("Content")
  await authoringOption.click()
  await expect(page).toHaveURL(new RegExp(authoring + "$"), { timeout: 20_000 })
  const navigation = sidebar.getByRole("navigation", {
    name: "Documentation navigation",
  })
  const filter = sidebar.getByRole("searchbox", { name: "Filter navigation" })
  await filter.fill("no article matches this")
  await expect(navigation.getByText("No matching pages")).toBeVisible()
  await sidebar.getByRole("button", { name: "Clear navigation filter" }).click()
  await expect(filter).toBeFocused()
  await navigation.getByRole("button", { name: "Syntax reference" }).click()
  await expect(
    navigation.getByRole("link", { name: "Code and diagrams" }),
  ).toBeHidden()
  await filter.fill("code")
  await expect(
    navigation.getByRole("button", { name: "Syntax reference" }),
  ).toBeVisible()
  await navigation.getByRole("link", { name: "Code and diagrams" }).click()
  await expect(page).toHaveURL(new RegExp(codePage + "$"), { timeout: 20_000 })
  await expect(
    navigation.getByRole("link", { name: "Code and diagrams" }),
  ).toHaveAttribute("aria-current", "page")
  await page.reload()
  await expect(
    navigation.getByRole("link", { name: "Code and diagrams" }),
  ).toBeVisible()
})

test("finds published guides from the docs header on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await openDoc(page, "/docs")
  const search = page.getByRole("button", {
    name: "Search documentation",
    exact: true,
  })
  await expect(search.locator("svg")).toBeVisible()
  await search.click()
  const dialog = page.getByRole("dialog", { name: "Rabit Command Center" })
  await dialog.getByRole("combobox").fill("diagrams")
  await dialog
    .getByRole("option", { name: /Code and diagrams/i })
    .first()
    .click()
  await expect(page).toHaveURL(new RegExp(codePage + "$"), { timeout: 20_000 })
  await expect(dialog).toBeHidden()
  await page.keyboard.press("Control+k")
  await expect(dialog).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(search).toBeFocused()
})

test("keeps the article header responsive and preserves the breadcrumb path", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: async () => {} })
  })
  await openDoc(page, codePage)

  const breadcrumb = page.getByRole("navigation", {
    name: "Breadcrumb",
    exact: true,
  })
  const overflow = breadcrumb.getByRole("button", {
    name: "Show breadcrumb path",
  })
  const section = breadcrumb.getByRole("link", { name: "Content authoring" })
  await expect(
    breadcrumb.getByRole("link", { name: "Docs", exact: true }),
  ).toHaveAttribute("href", "/docs")
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText(
    "Code and diagrams",
  )
  await expect(overflow).toBeVisible()
  await expect(overflow).toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
  await expect(overflow).toHaveCSS("border-top-width", "0px")
  await expect(section).toBeHidden()
  await overflow.press("Enter")
  const parents = page.getByRole("navigation", { name: "Parent pages" })
  await expect(
    parents.getByRole("link", { name: "Content authoring" }),
  ).toHaveAttribute("href", authoring)
  await expect(parents.getByText("Syntax reference")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(overflow).toBeFocused()

  const header = (await page.locator(".docs-article-header").boundingBox())!
  const actions = page.getByRole("group", { name: "Article actions" })
  await expect(actions.getByRole("button")).toHaveCount(3)
  await expect(
    actions
      .getByRole("button", { name: "Copy link" })
      .locator(".ui-button-label"),
  ).toHaveCSS("white-space", "nowrap")
  const firstAction = (await actions.getByRole("button").first().boundingBox())!
  for (const button of await actions.getByRole("button").all()) {
    const bounds = (await button.boundingBox())!
    expect(bounds.y).toBe(firstAction.y)
    expect(Math.abs(bounds.width - firstAction.width)).toBeLessThan(1)
    expect(bounds.x).toBeGreaterThanOrEqual(header.x)
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(
      header.x + header.width + 1,
    )
  }
  await expect(
    page.getByRole("list", { name: "Article topics" }).getByRole("listitem"),
  ).toHaveCount(3)

  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(overflow).toBeHidden()
  await expect(section).toBeVisible()
  await page.setViewportSize({ width: 375, height: 800 })
  await overflow.click()
  await parents.getByRole("link", { name: "Content authoring" }).click()
  await expect(page).toHaveURL(new RegExp(authoring + "$"))
  await expect(parents).toBeHidden()
})

test("adapts the docs navigation bar before the labels wrap", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await openDoc(page, codePage)

  const banner = page.getByRole("banner")
  const search = banner.getByRole("button", { name: "Search documentation" })
  const searchLabel = search.getByText("Search docs…")
  const platform = banner.getByRole("navigation", { name: "Platform" })
  const brand = banner.getByRole("link", { name: "Rabit home" })
  const appearance = banner.getByRole("button", {
    name: "Appearance",
    exact: true,
  })
  for (const width of [
    280, 320, 390, 688, 700, 768, 850, 851, 896, 900, 1024, 1440, 1920,
  ]) {
    await page.setViewportSize({ width, height: 900 })
    const header = (await banner.boundingBox())!
    const logo = (await brand.boundingBox())!
    const searchButton = (await search.boundingBox())!
    const lastAction = (await appearance.boundingBox())!
    expect(logo.x + logo.width).toBeLessThan(searchButton.x)
    expect(lastAction.x + lastAction.width).toBeLessThanOrEqual(
      header.x + header.width + 1,
    )
    if (header.width > 688) {
      for (const link of await platform.getByRole("link").all()) {
        await expect(link).toBeVisible()
        await expect(link).toHaveCSS("white-space", "nowrap")
        const bounds = (await link.boundingBox())!
        expect(bounds.x + bounds.width).toBeLessThan(searchButton.x)
      }
    } else await expect(platform).toBeHidden()
    if (header.width <= 896) await expect(searchLabel).toBeHidden()
    else await expect(searchLabel).toBeVisible()
  }

  await page.setViewportSize({ width: 320, height: 800 })
  await banner
    .getByRole("button", { name: "Open documentation navigation" })
    .click()
  const sheet = page.getByRole("dialog", { name: "Documentation navigation" })
  await expect(
    sheet.getByRole("link", { name: "Design system", exact: true }),
  ).toHaveAttribute("href", "/design-system")
})

test("resizes with pointer and keyboard and restores stored reading preferences", async ({
  page,
}) => {
  await openDoc(page, codePage)
  const handle = page.getByRole("separator", {
    name: "Resize documentation sidebar",
  })
  expect(
    await handle.evaluate(
      (element) => getComputedStyle(element, "::after").width,
    ),
  ).toBe("2px")
  await handle.press("ArrowRight")
  await expect(handle).toHaveAttribute("aria-valuenow", "276")
  const bounds = await handle.boundingBox()
  if (!bounds) throw new Error("Sidebar resize handle is missing")
  const x = bounds.x + bounds.width / 2
  const y = bounds.y + 90
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 28, y, { steps: 6 })
  await page.mouse.up()
  await expect(handle).toHaveAttribute("aria-valuenow", "304")
  await page.reload()
  await expect(handle).toHaveAttribute("aria-valuenow", "304")

  await handle.press("Home")
  await expect(handle).toHaveAttribute(
    "aria-valuenow",
    (await handle.getAttribute("aria-valuemin"))!,
  )
  const navigation = page.getByRole("navigation", {
    name: "Documentation navigation",
  })
  for (const title of [
    "Content authoring",
    "Syntax reference",
    "Code and diagrams",
  ]) {
    const label = navigation.getByText(title, { exact: true })
    await expect(label).toHaveCSS("white-space", "nowrap")
    await expect(label).toHaveCSS("text-overflow", "ellipsis")
    await expect(label).toHaveAttribute("title", title)
  }

  const preferences = page.getByRole("button", {
    name: "Reading preferences",
    exact: true,
  })
  await preferences.click()
  const mode = page.getByRole("combobox", { name: "Reading mode", exact: true })
  await mode.click()
  await page.getByRole("option", { name: "Wide", exact: true }).click()
  await expect(page.locator(".docs-frame")).toHaveAttribute(
    "data-reading",
    "wide",
  )
  await page.getByRole("switch", { name: "Wrap code", exact: true }).click()
  await expect(page.locator(".rc-code-lines").first()).toHaveAttribute(
    "data-wrapped",
    "true",
  )
  await page.getByRole("combobox", { name: "Preferred code language" }).click()
  await page.getByRole("option", { name: "Python", exact: true }).click()
  await expect(page.getByRole("tab", { name: "Python" })).toHaveAttribute(
    "data-state",
    "active",
  )
  await page.getByRole("switch", { name: "Show line numbers" }).click()
  await expect(
    page
      .getByRole("region", { name: "title.py", exact: true })
      .locator(".rc-code-number"),
  ).toHaveCount(0)
  await page.getByRole("switch", { name: "Show sidebar" }).click()
  await expect(handle).toBeHidden()
  await page.getByRole("switch", { name: "Show page outline" }).click()
  await expect(
    page.getByRole("navigation", { name: "On this page" }),
  ).toBeHidden()
  await mode.click()
  await page.getByRole("option", { name: "Focus", exact: true }).click()
  await expect(page.locator(".docs-frame")).toHaveAttribute(
    "data-reading",
    "focus",
  )
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Exit focus" }).click()
  await expect(page.locator(".docs-frame")).toHaveAttribute(
    "data-reading",
    "wide",
  )
  await preferences.click()
  await page.getByRole("button", { name: "Reset reading preferences" }).click()
  await expect(page.locator(".docs-frame")).toHaveAttribute(
    "data-reading",
    "standard",
  )
  await expect(handle).toHaveAttribute("aria-valuenow", "264")
})

test("tracks headings without changing history during ordinary scrolling", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await openDoc(page, codePage + "#fenced-code")
  const outline = page.getByRole("navigation", {
    name: "On this page",
    exact: true,
  })
  const start = outline.getByRole("link", { name: "Fenced code", exact: true })
  await expect(start).toHaveAttribute("aria-current", "location")
  const diagram = outline.getByRole("link", {
    name: "Mermaid diagrams",
    exact: true,
  })
  await diagram.click()
  await expect(page).toHaveURL(/#mermaid-diagrams$/)
  await expect(diagram).toHaveAttribute("aria-current", "location")
  await page.evaluate(() => {
    const frame = document.getElementById("rabit-workspace-scroll")
    if (frame && frame.scrollHeight > frame.clientHeight + 1) {
      frame.scrollTo(0, frame.scrollHeight)
      return
    }
    window.scrollTo(0, document.documentElement.scrollHeight)
  })
  await expect(
    outline.getByRole("link", { name: "Equations", exact: true }),
  ).toHaveAttribute("aria-current", "location")
  await expect(page).toHaveURL(/#mermaid-diagrams$/)
})

test("keeps both desktop rails pinned through the footer during native scrolling", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await openDoc(page, codePage)

  const sidebar = page.getByRole("complementary", {
    name: "Documentation sidebar",
  })
  const outline = page.locator(".docs-article > .docs-outline")
  const article = page.locator(".docs-reading")
  await expect(sidebar).toBeVisible()
  await expect(
    outline.getByRole("heading", { name: "On this page" }),
  ).toBeVisible()
  const diagram = page.getByRole("figure", { name: "Rabit content flow" })
  await diagram.scrollIntoViewIfNeeded()
  await expect(
    diagram.getByRole("img", { name: "Rabit content flow" }),
  ).toBeVisible()
  await page.evaluate(async () => {
    await document.fonts.ready
  })

  for (const width of [1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    expect(
      (await page.locator(".docs-header-inner").boundingBox())?.width,
    ).toBe(width)
    const left = (await sidebar.boundingBox())!
    const right = (await outline.boundingBox())!
    const reading = (await article.boundingBox())!
    expect(left.x + left.width).toBeLessThanOrEqual(reading.x)
    expect(reading.x + reading.width).toBeLessThanOrEqual(right.x + 1)
    expect(right.x + right.width).toBeLessThanOrEqual(width)
  }

  const headerBox = (await page.locator(".docs-header").boundingBox())!
  for (const fraction of [0, 0.35, 0.75, 1]) {
    const scroll = await page.evaluate(async (fraction) => {
      const frame = document.getElementById("rabit-workspace-scroll")
      const desktopFrame =
        frame &&
        getComputedStyle(frame).overflowY !== "visible" &&
        frame.scrollHeight > frame.clientHeight + 1
      const range = desktopFrame
        ? frame.scrollHeight - frame.clientHeight
        : document.documentElement.scrollHeight - innerHeight
      if (desktopFrame) {
        frame.scrollTo({ top: fraction * range, behavior: "instant" })
      } else {
        window.scrollTo({ top: fraction * range, behavior: "instant" })
      }
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve()),
      )
      return {
        position: desktopFrame ? frame.scrollTop : window.scrollY,
        target: fraction * range,
      }
    }, fraction)
    expect(Math.abs(scroll.position - scroll.target)).toBeLessThan(2)
    expect((await sidebar.boundingBox())?.y).toBe(headerBox.height)
    expect((await outline.boundingBox())?.y).toBe(headerBox.height + 20)
  }

  await expect(
    outline.getByRole("link", { name: "Equations" }),
  ).toHaveAttribute("aria-current", "location")
  await expect(
    outline.locator(".docs-outline-desktop .docs-outline-progress span"),
  ).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)")
})

test("uses the existing content engines and exposes working copy and print actions", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await openDoc(page, codePage)
  const code = page.getByRole("region", { name: "metadata.ts", exact: true })
  const token = code.locator(".rc-code-text [style*='--syntax-dark']").first()
  await expect(token).toBeVisible()
  const darkText = await token.evaluate(
    (element) => getComputedStyle(element).color,
  )
  await code.getByRole("button", { name: "Wrap", exact: true }).click()
  await expect(code.locator("pre")).toHaveAttribute("data-wrapped", "true")
  await page.getByRole("button", { name: "Copy link", exact: true }).click()
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain(codePage)
  await page.getByRole("button", { name: "Copy Markdown", exact: true }).click()
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("## Fenced code")
  const figure = page.getByRole("figure", { name: "Rabit content flow" })
  await figure.evaluate((element) =>
    element.scrollIntoView({ block: "center" }),
  )
  const diagram = figure.getByRole("img", { name: "Rabit content flow" })
  await expect(diagram).toBeVisible({ timeout: 25_000 })
  const darkDiagram = await diagram.getAttribute("src")
  await page.getByRole("button", { name: "Appearance", exact: true }).click()
  await page.getByRole("menuitem", { name: "Light", exact: true }).click()
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light")
  await expect(token).not.toHaveCSS("color", darkText)
  await expect(diagram).toBeVisible({ timeout: 25_000 })
  expect(await diagram.getAttribute("src")).not.toBe(darkDiagram)
  await figure.getByRole("button", { name: "Fullscreen diagram" }).click()
  await expect(
    page.getByRole("dialog", { name: "Rabit content flow" }),
  ).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(
    figure.getByRole("button", { name: "Fullscreen diagram" }),
  ).toBeFocused()
  await page.evaluate(() => {
    window.print = () => document.body.setAttribute("data-print-called", "true")
  })
  await page.getByRole("button", { name: "Print article" }).click()
  await expect(page.locator("body")).toHaveAttribute(
    "data-print-called",
    "true",
  )
  await page.emulateMedia({ media: "print" })
  await expect(page.locator(".docs-header")).toBeHidden()
  await expect(
    page.getByRole("heading", { level: 1, name: "Code and diagrams" }),
  ).toBeVisible()
  await expect(code.locator("pre")).toBeVisible()
})

test("uses a mobile drawer and compact outline and fits all specified widths", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await openDoc(page, codePage)
  const menu = page.getByRole("button", {
    name: "Open documentation navigation",
  })
  await menu.click()
  const drawer = page.getByRole("dialog", { name: "Documentation navigation" })
  await expect(
    drawer.getByRole("navigation", { name: "Documentation navigation" }),
  ).toBeVisible()
  expect((await drawer.boundingBox())!.width).toBeLessThanOrEqual(288)
  const selected = drawer.locator(".docs-tree-row[data-active]")
  expect(
    await selected.evaluate((row) => getComputedStyle(row, "::before").content),
  ).toBe("none")
  await page.keyboard.press("Escape")
  await expect(menu).toBeFocused()
  const compact = page.locator(".docs-outline-compact")
  const toggle = compact.locator("summary")
  const header = (await page.locator(".docs-header").boundingBox())!
  await expect(toggle).toBeVisible()
  expect((await toggle.boundingBox())!.y).toBe(header.y + header.height)
  await page.evaluate(() => scrollTo({ top: 500, behavior: "instant" }))
  expect((await toggle.boundingBox())!.y).toBe(header.y + header.height)
  await expect(compact.locator(".docs-outline-progress span")).not.toHaveCSS(
    "transform",
    "matrix(0, 0, 0, 1, 0, 0)",
  )
  await toggle.click()
  await page
    .getByRole("navigation", { name: "Page outline" })
    .getByRole("link", { name: "Equations" })
    .click()
  await expect(page).toHaveURL(/#equations$/)
  await expect(compact).not.toHaveAttribute("open", "")
  await expect(toggle).toBeFocused()
  const destination = (await page
    .getByRole("heading", { name: "Equations" })
    .boundingBox())!
  const dock = (await toggle.boundingBox())!
  expect(destination.y).toBeGreaterThanOrEqual(dock.y + dock.height)

  for (const theme of ["Light", "Dark"]) {
    await page.getByRole("button", { name: "Appearance", exact: true }).click()
    await page.getByRole("menuitem", { name: theme, exact: true }).click()
    await expect(page.locator("html")).toHaveAttribute(
      "data-theme",
      theme.toLowerCase(),
    )
    for (const width of [320, 375, 768, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 850 })
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBe(width)
    }
  }
  await page.setViewportSize({ width: 320, height: 850 })
  const table = page.locator(".docs-prose .ui-table-region")
  expect(
    await table.evaluate(
      (element) => element.scrollWidth > element.clientWidth,
    ),
  ).toBe(true)
  await expect(
    table.getByRole("columnheader", { name: "Reader control" }),
  ).toHaveCSS("white-space", "nowrap")
  const code = page.getByRole("region", { name: "metadata.ts", exact: true })
  const source = code.getByRole("region", { name: "metadata.ts source" })
  expect(
    await source.evaluate(
      (element) => element.scrollWidth > element.clientWidth,
    ),
  ).toBe(true)
  await expect(code.locator("pre")).toHaveCSS("overflow-x", "visible")
  await code.getByRole("button", { name: "Code actions" }).click()
  await page.getByRole("menuitem", { name: "Enable line wrap" }).click()
  expect(
    await source.evaluate(
      (element) => element.scrollWidth === element.clientWidth,
    ),
  ).toBe(true)
  await page
    .getByRole("button", { name: "Reading preferences", exact: true })
    .click()
  const languageLabel = page
    .getByRole("combobox", { name: "Preferred code language" })
    .locator('[data-slot="select-value"]')
  await expect(languageLabel).toHaveText("Example default")
  expect(
    await languageLabel.evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true)
})

test("groups mobile code actions beside the filename", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 375, height: 820 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await openDoc(page, codePage)

  const code = page.getByRole("region", { name: "metadata.ts", exact: true })
  const trigger = code.getByRole("button", { name: "Code actions" })
  const filename = (await code
    .getByText("metadata.ts", { exact: true })
    .boundingBox())!
  const button = (await trigger.boundingBox())!
  expect(
    Math.abs(filename.y + filename.height / 2 - button.y - button.height / 2),
  ).toBeLessThan(1)
  expect(button.x).toBeGreaterThan(filename.x + filename.width)
  await expect(
    code.getByRole("button", { name: "Wrap", exact: true }),
  ).toBeHidden()

  await trigger.click()
  await page.getByRole("menuitem", { name: "Hide line numbers" }).click()
  await expect(code.locator(".rc-code-number")).toHaveCount(0)
  await trigger.click()
  await page.getByRole("menuitem", { name: "Copy code" }).click()
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("const article")

  await trigger.click()
  const download = page.waitForEvent("download")
  await page.getByRole("menuitem", { name: "Download source" }).click()
  expect((await download).suggestedFilename()).toBe("metadata.ts")

  await trigger.click()
  await page.getByRole("menuitem", { name: "Fullscreen code" }).click()
  const fullscreen = page.getByRole("dialog", { name: "metadata.ts" })
  await expect(fullscreen).toBeVisible()
  await expect(
    fullscreen.getByRole("button", { name: "Code actions" }),
  ).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(fullscreen).toBeHidden()
  await expect(trigger).toBeFocused()
})

test("groups Mermaid source, view, and export actions in the mobile header", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 375, height: 600 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await openDoc(page, codePage)

  const figure = page.getByRole("figure", { name: "Rabit content flow" })
  const trigger = figure.getByRole("button", { name: "Diagram actions" })
  const canvas = figure.getByRole("region", { name: "Diagram canvas" })
  await trigger.scrollIntoViewIfNeeded()
  await expect(canvas.getByRole("img")).toBeVisible()
  await expect(figure.getByRole("button", { name: "Zoom in" })).toBeHidden()

  async function select(name: string) {
    await trigger.click()
    await page.getByRole("menuitem", { name, exact: true }).click()
  }

  await select("Zoom in")
  await expect(figure.locator(".rc-diagram-mobile-actions")).toContainText(
    "125%",
  )
  await select("Enable pan")
  await expect(canvas).toHaveAttribute("data-drag", "true")
  const hasGrid = (await canvas.getAttribute("data-grid")) === "true"
  await select(hasGrid ? "Hide grid" : "Show grid")
  if (hasGrid) await expect(canvas).not.toHaveAttribute("data-grid", "true")
  else await expect(canvas).toHaveAttribute("data-grid", "true")
  await select("Reset view")
  await expect(figure.locator(".rc-diagram-mobile-actions")).toContainText(
    "100%",
  )

  await select("View source")
  await expect(
    figure.getByRole("region", { name: "diagram.mmd", exact: true }),
  ).toBeVisible()
  await select("Hide source")
  await select("Copy diagram source")
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("flowchart LR")

  const download = page.waitForEvent("download")
  await select("Download SVG")
  expect((await download).suggestedFilename()).toBe("diagram.svg")

  await select("Fullscreen diagram")
  const fullscreen = page.getByRole("dialog", { name: "Rabit content flow" })
  await expect(
    fullscreen.getByRole("button", { name: "Diagram actions" }),
  ).toBeVisible()
  await fullscreen.getByRole("button", { name: "Diagram actions" }).click()
  await page.getByRole("menuitem", { name: "Zoom out" }).click()
  await expect(fullscreen).toContainText("80%")
  await page.keyboard.press("Escape")
  await expect(fullscreen).toBeHidden()
  await expect(trigger).toBeFocused()
})

test("renders Phase 15 Knowledge Library domain filtering, concept relationships, glossary popovers, and strict draft 404 isolation", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await openDoc(page, "/docs")

  // Filter Knowledge Library subjects by domain tab
  const domainTabs = page.getByRole("tablist", {
    name: "Filter subjects by domain",
  })
  await expect(domainTabs).toBeVisible()
  await domainTabs
    .getByRole("tab", { name: /Data Structures & Algorithms/i })
    .click()
  const subjectsRegion = page.getByRole("region", { name: "Subjects" })
  await expect(
    subjectsRegion.getByRole("link", { name: /Data Structures/ }),
  ).toBeVisible()
  await expect(
    subjectsRegion.getByRole("link", { name: /Algorithms/ }),
  ).toBeVisible()
  await expect(
    subjectsRegion.getByRole("link", { name: /Getting started/ }),
  ).toHaveCount(0)

  // Navigate to Binary Search and verify Knowledge Graph connections + Glossary popover
  await openDoc(page, "/docs/algorithms/searching/binary-search")
  await expect(
    page.getByRole("heading", { level: 1, name: "Binary Search" }),
  ).toBeVisible()
  await expect(page.getByLabel("Learning objectives")).toContainText(
    "overflow-safe midpoints",
  )

  const kg = page.getByRole("region", { name: "Concept relationships" })
  await expect(kg).toBeVisible()
  await expect(kg.getByRole("link", { name: /Arrays/ })).toHaveAttribute(
    "href",
    "/docs/data-structures/arrays/introduction",
  )
  await expect(
    kg.getByRole("link", { name: /Sorting Fundamentals/ }),
  ).toHaveAttribute("href", "/docs/algorithms/sorting/fundamentals")

  // Interactive glossary popover opens cleanly and dismisses with Escape
  const glossaryTrigger = page.getByRole("button", {
    name: /Definition of Loop Invariant/i,
  })
  await glossaryTrigger.click()
  await expect(
    page.getByText(/holds before the first iteration/i),
  ).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByText(/holds before the first iteration/i)).toBeHidden()

  // Strict draft isolation on Web and Sitemap
  const draftRes = await page.goto(
    "/docs/algorithms/dynamic-programming/memoization",
  )
  expect(draftRes?.status()).toBe(404)

  const sitemapRes = await request.get("/sitemap.xml")
  expect(sitemapRes.status()).toBe(200)
  const sitemapXml = await sitemapRes.text()
  expect(sitemapXml).toContain("/docs/algorithms/searching/binary-search")
  expect(sitemapXml).not.toContain(
    "/docs/algorithms/dynamic-programming/memoization",
  )

  // Verify 320px mobile layout has zero horizontal overflow
  await page.setViewportSize({ width: 320, height: 568 })
  await openDoc(page, "/docs/algorithms/searching/binary-search")
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
  expect(overflow).toBe(false)
})
