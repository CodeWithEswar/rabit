import { expect, test, type Locator } from "@playwright/test"

test("scrolls back to the hero with a running Rabit and respects reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.setViewportSize({ width: 390, height: 820 })
  await page.goto("/")
  const root = page.locator("html")
  const hero = page.locator("#rabit")
  const backToTop = page.getByRole("link", { name: "Back to top" })
  const runner = page.locator(".home-return-runner")
  await expect(root).toHaveCSS("scroll-behavior", "smooth")
  await expect(backToTop).toHaveCSS("width", "44px")
  await expect(backToTop).toHaveCSS("height", "44px")
  await expect(backToTop).toHaveCSS("border-radius", "50%")
  await page.evaluate(() =>
    scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: "instant",
    }),
  )
  await backToTop.focus()
  await page.evaluate(() => {
    const start = scrollY
    function sample() {
      if (scrollY <= 10 || scrollY >= start - 10) return
      document.documentElement.dataset.smoothSample = "true"
      window.removeEventListener("scroll", sample)
    }
    window.addEventListener("scroll", sample, { passive: true })
  })
  await backToTop.press("Enter")
  await expect(page).toHaveURL(/#rabit$/)
  await expect(hero).toBeFocused()
  await expect(runner).toHaveAttribute("aria-hidden", "true")
  await expect(runner).toHaveCSS("translate", "none")
  await expect(runner.locator(".home-rabit-leg").first()).toHaveCSS(
    "animation-name",
    "home-rabit-stride",
  )
  await expect(root).toHaveAttribute("data-smooth-sample", "true")
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await expect(runner).toHaveCount(0)

  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(root).toHaveCSS("scroll-behavior", "auto")
  await page.evaluate(() =>
    scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: "instant",
    }),
  )
  await backToTop.click()
  await expect(hero).toBeFocused()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await expect(runner).toHaveCount(0)
})

test("keeps learning roadmap cards readable across phone, tablet and desktop", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  const roadmap = page.locator(".home-roadmap")
  const cards = roadmap.getByRole("link")
  await expect(cards).toHaveCount(4)

  for (const [width, columns] of [
    [320, 1],
    [544, 1],
    [665, 2],
    [768, 2],
    [1024, 4],
    [1440, 4],
  ]) {
    await page.setViewportSize({ width, height: 900 })
    await expect
      .poll(() =>
        cards.evaluateAll((links) => {
          const top = links[0]?.getBoundingClientRect().top
          return links.filter(
            (link) => link.getBoundingClientRect().top === top,
          ).length
        }),
      )
      .toBe(columns)
    const titleLines = await cards.locator("strong").evaluateAll((titles) =>
      titles.map((title) => {
        const text = document.createRange()
        text.selectNodeContents(title)
        return text.getClientRects().length
      }),
    )
    expect(titleLines).toEqual([1, 1, 1, 1])
    if (columns === 4)
      await expect(roadmap.locator(".home-roadmap-trace")).toBeVisible()
    else await expect(roadmap.locator(".home-roadmap-trace")).toBeHidden()
  }
})

test("keeps the cursor spotlight local and magnetic controls in place", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/#learn")
  const carousel = page.getByRole("region", { name: "Published subjects" })
  const first = carousel.locator(".motion-carousel-slide").first()
  const art = first.locator(".motion-carousel-art")
  const ring = page.locator(".home-cursor")
  await art.scrollIntoViewIfNeeded()
  await art.hover()
  await expect(first).toHaveAttribute("data-pointer-lit", "")
  await expect(ring).toHaveAttribute("data-cursor-mode", "drag")
  await expect(first.locator(".home-scene-paw")).toHaveCSS(
    "animation-name",
    "home-rabit-reach",
  )
  const next = carousel.getByRole("button", { name: "Next slide" })
  await next.scrollIntoViewIfNeeded()
  const bounds = await next.boundingBox()
  await next.hover({ position: { x: 29, y: 10 } })
  await expect(first).not.toHaveAttribute("data-pointer-lit")
  await expect(ring).toHaveAttribute("data-cursor-mode", "action")
  await expect(next.locator("svg")).not.toHaveCSS("translate", "0px")
  expect(await next.boundingBox()).toEqual(bounds)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(ring).toHaveCSS("display", "none")
  await expect(first.locator(".home-scene-paw")).toHaveCSS(
    "animation-name",
    "none",
  )
})

test("animates landing text and cards with scroll progress and respects reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/")
  const heading = page.locator('#learn [data-landing-reveal="heading"]')
  const card = page.locator("#learn .motion-carousel-slide").first()

  async function scrollIntoFrame(element: Locator, fraction: number) {
    await element.evaluate((node, fraction) => {
      const bounds = node.getBoundingClientRect()
      scrollTo({
        top: scrollY + bounds.top - innerHeight + bounds.height * fraction,
        behavior: "instant",
      })
    }, fraction)
  }

  for (const element of [heading, card]) {
    await expect(element).toHaveCSS("animation-timeline", "view()")
    await scrollIntoFrame(element, 0.1)
    await expect
      .poll(() =>
        element.evaluate((node) => Number(getComputedStyle(node).opacity)),
      )
      .toBeLessThan(0.99)
    await scrollIntoFrame(element, 1.5)
    await expect(element).toHaveCSS("opacity", "1")
    await expect(element).toHaveCSS("translate", /^(none|0px)$/)
    await scrollIntoFrame(element, 0.1)
    await expect
      .poll(() =>
        element.evaluate((node) => Number(getComputedStyle(node).opacity)),
      )
      .toBeLessThan(0.99)
  }

  await card.getByRole("link").focus()
  await expect(card).toHaveCSS("opacity", "1")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(heading).toHaveCSS("animation-name", "none")
  await expect(card).toHaveCSS("animation-name", "none")
  await expect(heading).toHaveCSS("opacity", "1")
})

test("navigates published subjects by keyboard and pointer, with real route links", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/#learn")
  const carousel = page.getByRole("region", { name: "Published subjects" })
  const progress = carousel.getByRole("progressbar")
  const cards = carousel.locator(".motion-carousel-slide")
  const firstFrame = cards.first()
  const firstInterior = firstFrame.locator(":scope > .ui-bevel-frame-inner")
  await expect(firstFrame).toHaveCSS("padding", "4px")
  await expect(firstFrame).toHaveCSS("background-color", "rgb(16, 16, 18)")
  await expect(firstInterior).toHaveCSS("background-color", "rgb(24, 24, 27)")
  await expect(firstInterior).toHaveCSS("border-top-width", "1px")
  const sizes = await cards.evaluateAll((slides) =>
    slides.map((slide) => [
      slide.getBoundingClientRect().width,
      slide.getBoundingClientRect().height,
    ]),
  )
  expect(sizes).toEqual(sizes.map(() => sizes[0]))
  await expect(
    carousel.getByRole("button", { name: "Previous slide" }),
  ).toBeDisabled()
  await carousel.locator(".motion-carousel-viewport").press("ArrowRight")
  await expect(progress).toHaveAttribute("aria-valuenow", "2")
  await expect(
    carousel.getByRole("link", { name: "Explore Content authoring" }),
  ).toHaveAttribute("href", "/docs/authoring")
  const nextButton = carousel.getByRole("button", { name: "Next slide" })
  const prevButton = carousel.getByRole("button", { name: "Previous slide" })
  while (!(await nextButton.isDisabled())) {
    await nextButton.click()
  }
  await expect(nextButton).toBeDisabled()
  await prevButton.click()
  while (!(await prevButton.isDisabled())) {
    await prevButton.click()
  }
  await expect(progress).toHaveAttribute("aria-valuenow", "1")
  const first = (await carousel
    .locator('.motion-carousel-slide[data-active="true"]')
    .boundingBox())!
  const x = first.x + first.width * 0.74
  const y = Math.min(first.y + 55, 820)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x - 500, y, { steps: 10 })
  await page.mouse.up()
  await expect(progress).toHaveAttribute("aria-valuenow", "2")
  await expect(progress.locator("span")).toHaveCSS("transform", "none")
})

test("keeps the header and appearance controls at their intended heights", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/")
  const header = page.getByRole("banner")
  const appearance = header.locator(".appearance-switch")
  await expect(header).toHaveCSS("height", "64px")
  await expect(appearance).toHaveCSS("height", "32px")
  await expect(
    header.getByRole("button", { name: "Search documentation" }),
  ).toHaveCSS("height", "32px")
  await expect(header.getByRole("link", { name: "Sign in" })).toHaveCSS(
    "height",
    "32px",
  )
  await expect(header.getByRole("link", { name: "Get started" })).toHaveCSS(
    "height",
    "32px",
  )
  await appearance.getByRole("button", { name: "Appearance" }).press("Space")
  await page.getByRole("menuitem", { name: "Light" }).press("Enter")
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light")
  const lightCard = page.locator(".motion-carousel-slide").first()
  await expect(lightCard).toHaveCSS("border-top-color", "rgb(204, 205, 210)")
  await expect(lightCard.locator(":scope > .ui-bevel-frame-inner")).toHaveCSS(
    "border-top-color",
    "rgb(214, 214, 220)",
  )

  await header.getByRole("button", { name: "Search documentation" }).click()
  const desktopDialog = page.getByRole("dialog", {
    name: "Rabit Command Center",
  })
  await expect(desktopDialog).toHaveCSS("padding", "4px")
  await page.keyboard.press("Escape")
  await expect(desktopDialog).toBeHidden()

  await page.setViewportSize({ width: 390, height: 820 })
  await expect(header).toHaveCSS("height", "56px")
  await expect(header.getByRole("button", { name: "Appearance" })).toHaveCSS(
    "height",
    "32px",
  )
  await header.getByRole("button", { name: "Appearance" }).press("Enter")
  const dark = page.getByRole("menuitem", { name: "Dark" })
  await expect(dark).toHaveCSS("height", "32px")
  await dark.press("Enter")
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark")

  await header.getByRole("button", { name: "Search documentation" }).click()
  const dialog = page.getByRole("dialog", { name: "Rabit Command Center" })
  await expect(dialog.locator(":scope > .ui-bevel-frame-inner")).toHaveCSS(
    "background-color",
    "rgb(32, 32, 36)",
  )
  await dialog.getByRole("combobox").fill("Code and diagrams")
  await dialog
    .getByRole("option", { name: /Code and diagrams/i })
    .first()
    .click()
  await expect(page).toHaveURL(
    /\/docs\/authoring\/syntax\/code-and-diagrams$/,
    {
      timeout: 45_000,
    },
  )
})

test("keeps one header and the stacked panels use normal flow with reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/")
  const stack = page.locator('[data-stack="features"]')
  const panel = stack.locator(".home-stack-panel").first()
  await expect(page.getByRole("banner")).toHaveCount(1)
  await expect(panel).toHaveCSS("position", "sticky")
  await expect(page.locator(".home-tabs[data-sticky-preview]")).toHaveCSS(
    "position",
    "sticky",
  )
  const nav = page.getByRole("navigation", { name: "Rabit platform" })
  await page.locator("#community").evaluate((section) => {
    section.scrollIntoView({ block: "start", behavior: "instant" })
  })
  await expect(nav.getByRole("link", { name: "Community" })).toHaveAttribute(
    "aria-current",
    "location",
  )
  const anchor = stack.locator(".home-stack-anchor").first()
  const transform = panel.locator(".home-stack-motion")
  await anchor.evaluate((element) => {
    const bottom = element.getBoundingClientRect().bottom + scrollY
    scrollTo({ top: bottom - innerHeight * 0.28, behavior: "instant" })
  })
  await expect(transform).not.toHaveCSS("transform", "none")
  await expect(nav.getByRole("link", { name: "Learn" })).toHaveAttribute(
    "aria-current",
    "location",
  )
  await anchor.evaluate((element) => {
    const bottom = element.getBoundingClientRect().bottom + scrollY
    scrollTo({ top: bottom - innerHeight * 0.91, behavior: "instant" })
  })
  await expect(transform).toHaveCSS("transform", "none")
  const portal = page.locator(".home-final-portal")
  const travelled = await portal.evaluate(async (element) => {
    const rabbit = element.querySelector(".landing-portal-travel")!
    element.scrollIntoView({ behavior: "instant", block: "center" })
    for (let frame = 0; frame < 90; frame++) {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve()),
      )
      const { transform, opacity } = getComputedStyle(rabbit)
      if (new DOMMatrix(transform).f !== 0 || Number(opacity) < 0.95)
        return true
    }
    return false
  })
  expect(travelled).toBe(true)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(panel).toHaveCSS("position", "static")
  await expect(panel.locator(".home-stack-motion")).toHaveCSS(
    "transform",
    "none",
  )

  await page.setViewportSize({ width: 390, height: 820 })
  const menu = page.getByRole("button", { name: "Open navigation" })
  await menu.click()
  const sheet = page.getByRole("dialog", { name: "Rabit navigation" })
  await expect(sheet).toBeVisible()
  expect((await sheet.boundingBox())!.width).toBeLessThanOrEqual(288)
  await expect(
    page
      .getByRole("navigation", { name: "Mobile platform" })
      .getByRole("link", { name: "Documentation" }),
  ).toHaveAttribute("href", "/docs")
  await page.keyboard.press("Escape")
  await expect(menu).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  )
})

test("uses compact, arrow-free scrollbars in the landing panels", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 820 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#architecture")

  for (const name of [
    "Scrollable request architecture",
    "Binary search code excerpt",
  ]) {
    const panel = page.getByRole("region", { name, exact: true })
    await expect(panel).toBeVisible()
    const scrollbar = await panel.evaluate((element) => ({
      height: getComputedStyle(element, "::-webkit-scrollbar").height,
      arrows: getComputedStyle(element, "::-webkit-scrollbar-button").display,
      scrollable: element.scrollWidth > element.clientWidth,
    }))
    expect(scrollbar).toEqual({
      height: "4px",
      arrows: "none",
      scrollable: true,
    })
    await panel.focus()
    await panel.press("ArrowRight")
    await expect
      .poll(() => panel.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(0)
  }
})

test("uses live code, Mermaid and simulation controls", async ({ page }) => {
  test.slow()
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#learn")
  await expect(
    page.getByRole("button", { name: "Appearance", exact: true }),
  ).toBeEnabled()
  const preview = page.locator(".home-tabs[data-sticky-preview]")
  await preview.scrollIntoViewIfNeeded()
  await preview.getByRole("tab", { name: "Code", exact: true }).click()
  await expect(
    preview.getByText("binary-search.ts", { exact: true }),
  ).toBeVisible()
  await preview.getByRole("tab", { name: "Python", exact: true }).click()
  await expect(
    preview.getByText("binary_search.py", { exact: true }),
  ).toBeVisible()
  await preview.getByRole("tab", { name: "Mermaid", exact: true }).click()
  const diagram = preview.getByRole("figure", {
    name: "Binary search decisions",
  })
  await diagram.scrollIntoViewIfNeeded()
  await expect(
    diagram.getByRole("img", { name: "Binary search decisions" }),
  ).toBeVisible({ timeout: 25_000 })

  await page.locator("#practice").scrollIntoViewIfNeeded()
  const lab = page.getByRole("region", { name: "Binary search demonstration" })
  await lab.getByRole("button", { name: "Next", exact: true }).click()
  await expect(lab.getByRole("status")).toContainText("greater than 24")
  await lab.getByRole("button", { name: "Play", exact: true }).click()
  await expect(lab.getByRole("status")).toContainText("Found 42 at index 6", {
    timeout: 10_000,
  })

  await page.locator("#architecture").scrollIntoViewIfNeeded()
  const flow = page.getByRole("region", { name: "Request flow simulation" })
  await flow.getByRole("button", { name: "Next node" }).click()
  await expect(flow.getByRole("status")).toContainText("API gateway")
  await flow.getByRole("button", { name: "Database", exact: true }).click()
  await expect(flow.getByRole("status")).toContainText(
    "Loads the published article",
  )
})
