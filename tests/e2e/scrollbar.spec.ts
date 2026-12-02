import { expect, test } from "@playwright/test"

test("the page scrollbar drags, pages, and follows native scrolling", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  const control = page.getByRole("scrollbar", { name: "Page scroll position" })
  await expect(control).toHaveAttribute("aria-valuenow", "0")
  await expect(page.locator("html")).toHaveAttribute(
    "data-rabit-scroll-ready",
    "true",
  )
  await expect(page.locator("html")).toHaveCSS("scrollbar-width", "none")
  await control.press("PageDown")
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100)
  await control.press("End")
  await expect(control).toHaveAttribute("aria-valuenow", "100")
  await control.press("Home")
  await expect(control).toHaveAttribute("aria-valuenow", "0")

  const thumb = (await control.locator(".ui-rabit-scroll-thumb").boundingBox())!
  const track = (await control.boundingBox())!
  const x = thumb.x + thumb.width / 2
  await page.mouse.move(x, thumb.y + thumb.height / 2)
  await page.mouse.down()
  await page.mouse.move(
    x - 36,
    thumb.y + thumb.height / 2 + (track.height - thumb.height) / 2,
    { steps: 8 },
  )
  await page.mouse.up()
  await expect(control).toHaveAttribute("aria-valuenow", /^(49|50|51)$/)
  await control.press("Home")
  await page.mouse.click(x, track.y + track.height * 0.8)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100)
  await page.mouse.move(450, 400)
  await page.mouse.wheel(0, 500)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(900)
})

test("uses real documentation heading anchors and applies the theme to the scrollbar", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/docs/authoring/syntax/code-and-diagrams")
  const marks = page.getByRole("navigation", { name: "Article scroll markers" })
  const marker = marks.getByRole("link", {
    name: "Mermaid diagrams",
    exact: true,
  })
  await expect(marker).toHaveAttribute("href", "#mermaid-diagrams")
  await marker.focus()
  await expect(marker).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/#mermaid-diagrams$/)
  await expect(marker).toHaveAttribute("aria-current", "location")
  const appearance = page.getByRole("button", {
    name: "Appearance",
    exact: true,
  })
  await appearance.click()
  await page.getByRole("menuitem", { name: "Light", exact: true }).click()
  await expect(page.locator(".ui-rabit-scroll-track")).toHaveCSS(
    "background-color",
    "rgb(244, 244, 245)",
  )
  await expect(page.locator(".rc-code-lines").first()).not.toHaveAttribute(
    "data-rabit-scroll-ready",
    "true",
  )
  const getScrollOffset = () =>
    page.evaluate(() => {
      const frame = document.getElementById("rabit-workspace-scroll")
      if (frame && frame.scrollHeight > frame.clientHeight + 1)
        return frame.scrollTop
      return window.scrollY
    })
  const offset = await getScrollOffset()
  await page.getByRole("link", { name: "Rabit home" }).click()
  await expect(
    page.locator('.ui-rabit-scroll[data-variant="cinematic"]'),
  ).toBeVisible({ timeout: 20_000 })
  await page.goBack()
  await expect(page).toHaveURL(
    /\/docs\/authoring\/syntax\/code-and-diagrams#mermaid-diagrams$/,
  )
  await expect(marker).toHaveAttribute("aria-current", "location", {
    timeout: 20_000,
  })
  await expect.poll(() => getScrollOffset()).toBeGreaterThanOrEqual(offset - 20)
})

test("restores the native scrollbar for forced colors and small touch layouts", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  const root = page.locator("html")
  await expect(root).toHaveAttribute("data-rabit-scroll-ready", "true")
  await page.emulateMedia({ forcedColors: "active" })
  await expect(root).not.toHaveAttribute("data-rabit-scroll-ready", "true")
  await expect(page.getByRole("scrollbar")).toHaveCount(0)
  await expect(root).toHaveCSS("scrollbar-width", "auto")
  await page.emulateMedia({ forcedColors: "none" })
  await expect(root).toHaveAttribute("data-rabit-scroll-ready", "true")
  await page.setViewportSize({ width: 390, height: 820 })
  await expect(root).not.toHaveAttribute("data-rabit-scroll-ready", "true")
  const native = await root.evaluate((element) => ({
    width: getComputedStyle(element, "::-webkit-scrollbar").width,
    arrows: getComputedStyle(element, "::-webkit-scrollbar-button").display,
  }))
  expect(native).toEqual({ width: "4px", arrows: "none" })
  await expect(
    page
      .getByRole("navigation", { name: "Story chapters" })
      .getByRole("link", { name: "Discover", exact: true }),
  ).toBeVisible()
  await page.keyboard.press("PageDown")
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100)
})

test("applies compact scrollbars to nested panels without special markup", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 640 })
  await page.goto("/design-system/feedback/toast")
  const sidebar = page.locator(".ds-sidebar")
  await expect(sidebar).toBeVisible()
  expect(
    await sidebar.evaluate((element) => ({
      width: getComputedStyle(element, "::-webkit-scrollbar").width,
      arrows: getComputedStyle(element, "::-webkit-scrollbar-button").display,
      scrollable: element.scrollHeight > element.clientHeight,
    })),
  ).toEqual({ width: "4px", arrows: "none", scrollable: true })
  await sidebar.evaluate((element) => {
    element.scrollTop = element.scrollHeight
  })
  await expect
    .poll(() => sidebar.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(0)
})

test("the scrollbar playground supports resizing, RTL and native fallback", async ({
  page,
  request,
}) => {
  const production = process.env.PLAYWRIGHT_USE_PRODUCTION === "1"
  if (production) {
    expect((await request.get("/dev/scrollbar")).status()).toBe(404)
    return
  }
  await page.goto("/dev/scrollbar")
  const region = page.getByRole("region", { name: "Scrollable preview" })
  const control = page.getByRole("scrollbar", {
    name: "Preview scroll position",
  })
  await expect(region).toHaveAttribute("data-rabit-scroll-ready", "true", {
    timeout: 20_000,
  })
  const initial = (await control
    .locator(".ui-rabit-scroll-thumb")
    .boundingBox())!.height
  for (let i = 0; i < 3; i++)
    await page.getByRole("button", { name: "Add content" }).click()
  await expect
    .poll(
      async () =>
        (await control.locator(".ui-rabit-scroll-thumb").boundingBox())!.height,
    )
    .toBeLessThan(initial)
  await page.getByRole("combobox", { name: "Orientation" }).click()
  await page.getByRole("option", { name: "Horizontal" }).click()
  await expect(control).toHaveAttribute("aria-orientation", "horizontal")
  await page.getByRole("switch", { name: "Right to left" }).click()
  await control.press("End")
  await expect(control).toHaveAttribute("aria-valuenow", "100")
  expect(await region.evaluate((element) => element.scrollLeft)).toBeLessThan(0)
  await page.getByRole("switch", { name: "Native scrollbar" }).click()
  await expect(control).toHaveCount(0)
  await expect(region).not.toHaveAttribute("data-rabit-scroll-ready", "true")
})
