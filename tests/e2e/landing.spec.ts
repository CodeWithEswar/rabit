import { expect, test } from "@playwright/test"

test("pauses particle drawing when the sticky header hides the end of the story", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.addInitScript(() => {
    const draw = WebGLRenderingContext.prototype.drawArrays
    WebGLRenderingContext.prototype.drawArrays = function (...args) {
      if (this.canvas instanceof HTMLCanvasElement) {
        const count = Number(this.canvas.dataset.testDraws ?? 0)
        this.canvas.dataset.testDraws = String(count + 1)
      }
      return draw.apply(this, args)
    }
  })
  await page.goto("/")
  const canvas = page.locator(".cinema-canvas")
  const drawCount = async () =>
    Number(await canvas.getAttribute("data-test-draws"))
  await expect.poll(drawCount).toBeGreaterThan(2)
  await page
    .locator("#learn")
    .evaluate((section) =>
      section.scrollIntoView({ block: "start", behavior: "instant" }),
    )
  await page.waitForTimeout(350)
  const offscreen = await drawCount()
  await page.waitForTimeout(650)
  expect(await drawCount()).toBe(offscreen)
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }))
  await expect.poll(drawCount).toBeGreaterThan(offscreen)
})

test.use({ launchOptions: { args: ["--enable-unsafe-swiftshader"] } })

test("recolors the particle canvas and SVG brand in place when applying a preset", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.addInitScript(() => {
    localStorage.setItem("rabit-theme", "dark")
    localStorage.setItem(
      "rabit-theme-studio-v1",
      JSON.stringify({ version: 1, favorites: ["brand-spotify"] }),
    )
    const uniforms = new WeakMap<WebGLUniformLocation, string>()
    const gl = WebGLRenderingContext.prototype
    const location = gl.getUniformLocation
    const uniform = gl.uniform3f
    gl.getUniformLocation = function (program, name) {
      const value = location.call(this, program, name)
      if (value) uniforms.set(value, name)
      return value
    }
    gl.uniform3f = function (location, red, green, blue) {
      if (
        location &&
        uniforms.get(location) === "uPrimary" &&
        this.canvas instanceof HTMLCanvasElement
      ) {
        this.canvas.dataset.testParticleColor = [red, green, blue].join(",")
      }
      uniform.call(this, location, red, green, blue)
    }
  })

  await page.goto("/")
  const canvas = page.locator(".cinema-canvas")
  const logo = page
    .getByRole("link", { name: "Rabit home" })
    .first()
    .locator("[data-rabit-asset]")
  await expect(canvas).toHaveAttribute("data-test-particle-color", /,/)
  const previousColor = (await canvas.getAttribute("data-test-particle-color"))!
  await expect
    .poll(() =>
      logo
        .locator("use")
        .evaluate((use) => (use as SVGGraphicsElement).getBBox().width),
    )
    .toBeGreaterThan(0)
  const originalCanvas = await canvas.elementHandle()

  await page.getByRole("button", { name: "Appearance", exact: true }).click()
  await page.getByRole("menuitem", { name: "Spotify", exact: true }).click()
  await expect(canvas).not.toHaveAttribute(
    "data-test-particle-color",
    previousColor,
  )
  expect(
    await canvas.evaluate(
      (current, original) => current === original,
      originalCanvas,
    ),
  ).toBe(true)
  await expect
    .poll(() =>
      logo.evaluate((svg) =>
        getComputedStyle(svg).getPropertyValue("--mark").trim(),
      ),
    )
    .toBe("#f3f7f4")
})

test("starts the particle opening without flashing a static wordmark", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.setViewportSize({ width: 862, height: 570 })
  let release!: () => void
  const delayedWordmark = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route("**/assets/rabit/brand/wordmark.svg", async (route) => {
    await delayedWordmark
    await route.continue()
  })

  const story = page.locator("[data-particle-story]")
  const wordmark = story.locator(".cinema-wordmark")
  try {
    await page.goto("/", { waitUntil: "domcontentloaded" })
    await expect(story).not.toHaveAttribute("data-particle-status", "ready")
    await expect(wordmark).toBeHidden()
    await expect(
      page.getByRole("heading", { name: "Follow your curiosity." }),
    ).toBeVisible()
  } finally {
    release()
  }
  await expect(story).toHaveAttribute("data-particle-status", "ready", {
    timeout: 35_000,
  })
  await expect(wordmark).toBeHidden()
  await expect(story).toHaveAttribute("data-particle-title", "formed", {
    timeout: 35_000,
  })
})

test("draws the same particle stage through every chapter and back with reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/")
  const story = page.locator("[data-particle-story]")
  const rail = page.getByRole("navigation", { name: "Story chapters" })
  await expect(story).toHaveAttribute("data-particle-title", "formed", {
    timeout: 35_000,
  })
  await expect(story).toHaveAttribute("data-particle-count", "150000")
  await expect(page.locator("h1")).toHaveCount(1)
  await expect(story.locator("canvas")).toHaveCount(1)
  await page.getByRole("link", { name: "Enter the rabbit hole" }).click()
  await expect(page).toHaveURL(/#discover$/)
  await expect(rail.getByRole("link", { name: "Discover" })).toHaveAttribute(
    "aria-current",
    "location",
  )
  await rail.getByRole("link", { name: "Understand" }).focus()
  await page.keyboard.press("Enter")
  await expect(story).toHaveAttribute("data-current-chapter", "2")
  await rail.getByRole("link", { name: "Build" }).click()
  await expect(story).toHaveAttribute("data-current-chapter", "3")
  await rail.getByRole("link", { name: "Rabit", exact: true }).click()
  await expect(story).toHaveAttribute("data-current-chapter", "0")
  await expect(story).toHaveAttribute("data-particle-count", "150000")
  await page.setViewportSize({ width: 390, height: 820 })
  await expect(story).toHaveAttribute("data-particle-count", "70000")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  )
})

test("keeps the whole story and docs link usable without WebGL", async ({
  page,
}) => {
  test.slow()
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width: 320, height: 568 })
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (id: string, options?: unknown) {
        if (id.startsWith("webgl")) return null
        return Reflect.apply(getContext, this, [id, options])
      },
    })
  })
  await page.goto("/")
  await expect(page.locator("[data-particle-story]")).toHaveAttribute(
    "data-particle-status",
    "fallback",
    { timeout: 35_000 },
  )
  const wordmark = page.locator(
    '.cinema-wordmark [data-rabit-asset="wordmark"]',
  )
  await expect(wordmark).toBeVisible()
  await expect(wordmark.locator("use")).toHaveAttribute(
    "href",
    /\/rabit-artwork\.svg#wordmark$/,
  )
  await expect(
    page.getByRole("heading", { level: 1, name: "Follow your curiosity." }),
  ).toBeVisible()
  await expect(
    page.getByRole("heading", { name: "Build what matters." }),
  ).toBeVisible()
  const discover = page.locator("#discover")
  await expect(discover.getByRole("heading")).toHaveCSS("text-align", "center")
  const action = await discover.getByRole("link").boundingBox()
  const art = await discover
    .locator(".cinema-fallback [data-rabit-asset]")
    .boundingBox()
  expect(action).not.toBeNull()
  expect(art).not.toBeNull()
  expect(action!.x + action!.width / 2).toBeCloseTo(160, 0)
  expect(art!.x + art!.width / 2).toBeCloseTo(160, 0)
  expect(art!.y).toBeGreaterThan(action!.y + action!.height)
  await page
    .getByRole("navigation", { name: "Rabit platform" })
    .getByRole("link", { name: "Explore documentation" })
    .click()
  await expect(
    page.getByRole("heading", {
      name: "Understand the fundamentals.",
      level: 1,
    }),
  ).toBeVisible({ timeout: 45_000 })
})

test("restores the WebGL context and static fallback without replacing the canvas", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  const story = page.locator("[data-particle-story]")
  const canvas = story.locator("canvas")
  await expect(story).toHaveAttribute("data-particle-status", "ready", {
    timeout: 35_000,
  })
  await canvas.evaluate((node) => {
    const context = (node as HTMLCanvasElement).getContext("webgl")
    const extension = context?.getExtension("WEBGL_lose_context")
    if (!extension) throw new Error("Context loss extension unavailable")
    extension.loseContext()
    node.addEventListener(
      "webglcontextlost",
      () => {
        window.setTimeout(() => extension.restoreContext(), 500)
      },
      { once: true },
    )
  })
  await expect(story).toHaveAttribute("data-particle-status", "fallback")
  await expect(story).toHaveAttribute("data-particle-status", "ready", {
    timeout: 15_000,
  })
  await expect(canvas).toHaveCount(1)
})

test("renders a single cinematic homepage with working learning links", async ({
  page,
}) => {
  test.slow()
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  await expect(page.getByRole("banner")).toHaveCount(1)
  const main = page.getByRole("main")
  await expect(main.locator(":scope > [data-particle-story]")).toHaveCount(1)
  await expect(main.getByRole("heading", { level: 1 })).toHaveCount(1)
  await expect(main.locator("[data-particle-chapter]")).toHaveCount(4)
  await expect(page.getByRole("link", { name: "Get started" })).toHaveAttribute(
    "href",
    "/docs/getting-started",
  )
  await main.locator("[data-particle-story]").evaluate((story) => {
    const bottom = story.getBoundingClientRect().bottom + scrollY
    scrollTo({ top: bottom - innerHeight, behavior: "instant" })
  })
  const heading = page.getByRole("heading", { name: "Build what matters." })
  const header = await page.getByRole("banner").boundingBox()
  const caption = await heading.boundingBox()
  expect(caption!.y).toBeGreaterThan(header!.y + header!.height)
  await page.getByRole("link", { name: "Start learning" }).click()
  await expect(
    page.getByRole("heading", { name: "Getting started", level: 1 }),
  ).toBeVisible({ timeout: 45_000 })
  await expect(page.locator("canvas.cinema-canvas")).toHaveCount(0)
})

test("keeps both graphics playgrounds out of production and checks responsive width", async ({
  page,
  request,
}) => {
  const production = process.env.PLAYWRIGHT_USE_PRODUCTION === "1"
  const responses = await Promise.all([
    request.get("/dev/motion"),
    request.get("/dev/particles"),
  ])
  for (const response of responses)
    expect(response.status()).toBe(production ? 404 : 200)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  await expect(page.locator(".appearance-switch")).toBeVisible({
    timeout: 30_000,
  })
  await expect(
    page.getByRole("heading", { level: 1, name: "Follow your curiosity." }),
  ).toHaveCount(1)
  for (const width of [320, 375, 390, 480, 768, 1024, 1280, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width)
  }
  await page.setViewportSize({ width: 390, height: 820 })
  await expect(
    page
      .getByRole("navigation", { name: "Rabit platform" })
      .getByRole("link", { name: "Explore documentation" }),
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Appearance", exact: true }),
  ).toBeVisible()
})

test("switches the mobile story and GPU palette between Light, Dark, and System", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" })
  await page.setViewportSize({ width: 320, height: 760 })
  await page.addInitScript(() => {
    const clearColor = WebGLRenderingContext.prototype.clearColor
    const blendEquation = WebGLRenderingContext.prototype.blendEquation
    WebGLRenderingContext.prototype.clearColor = function (r, g, b, a) {
      if (this.canvas instanceof HTMLCanvasElement)
        this.canvas.dataset.clearColor = [r, g, b]
          .map((channel) => Math.round(channel * 255))
          .join(",")
      clearColor.call(this, r, g, b, a)
    }
    WebGLRenderingContext.prototype.blendEquation = function (mode) {
      if (this.canvas instanceof HTMLCanvasElement)
        this.canvas.dataset.blendMode =
          mode === this.FUNC_REVERSE_SUBTRACT ? "ink" : "light"
      blendEquation.call(this, mode)
    }
  })
  await page.goto("/")
  const story = page.locator("[data-particle-story]")
  const canvas = story.locator("canvas")
  const appearance = page.getByRole("button", {
    name: "Appearance",
    exact: true,
  })
  await expect(story).toHaveAttribute("data-particle-status", "ready", {
    timeout: 30_000,
  })
  await expect(story).toHaveCSS("background-color", "rgb(9, 9, 11)")
  await expect(canvas).toHaveAttribute("data-clear-color", "9,9,11")
  await expect(canvas).toHaveAttribute("data-blend-mode", "light")

  await appearance.click()
  await page.getByRole("menuitem", { name: "Light", exact: true }).click()
  await expect(story).toHaveCSS("background-color", "rgb(255, 255, 255)")
  await expect(canvas).toHaveAttribute("data-clear-color", "255,255,255")
  await expect(canvas).toHaveAttribute("data-blend-mode", "ink")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  )

  await page.reload()
  await expect(story).toHaveCSS("background-color", "rgb(255, 255, 255)")
  await appearance.click()
  await page.getByRole("menuitem", { name: "System", exact: true }).click()
  await expect(canvas).toHaveAttribute("data-blend-mode", "ink", {
    timeout: 30_000,
  })
  await page.emulateMedia({ colorScheme: "dark" })
  await expect(story).toHaveCSS("background-color", "rgb(9, 9, 11)")
  await expect(canvas).toHaveAttribute("data-blend-mode", "light")
})
