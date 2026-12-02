import { expect, test } from "@playwright/test"

const production = process.env.PLAYWRIGHT_USE_PRODUCTION === "1"

test("keeps the content playground development-only", async ({ page }) => {
  const response = await page.goto("/dev/content", { timeout: 90_000 })
  expect(response?.status()).toBe(production ? 404 : 200)
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: production ? "Page not found" : "Content playground",
    }),
  ).toBeVisible()
})

test("serves a bounded, isolated diagram runtime", async ({ request }) => {
  const response = await request.get("/content-runtime/diagram")
  expect(response.status()).toBe(200)
  expect(response.headers()["content-security-policy"]).toContain(
    "default-src 'none'",
  )
  expect(response.headers()["content-security-policy"]).not.toContain(
    "unsafe-eval",
  )
  const module = await request.get(
    "/content-runtime/diagram/mermaid.esm.min.mjs",
  )
  expect(module.status()).toBe(200)
  expect(module.headers()["access-control-allow-origin"]).toBe("null")
  expect(
    (await request.get("/content-runtime/diagram/package.json")).status(),
  ).toBe(404)
})

test.describe("content playground", () => {
  test.skip(production, "The content playground exists only in development")

  test("updates a safe local draft and resets it using the shared confirmation dialog", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    await page.goto("/dev/content")
    const source = page.getByRole("textbox", { name: "Markdown source" })
    await expect(source).toBeEnabled()
    await source.fill("## Local notes\n\n<strong>Raw HTML</strong>\n\n{4 + 4}")
    const preview = page.getByRole("region", { name: "Rendered Markdown" })
    await expect(
      preview.getByRole("heading", { name: /Local notes/ }),
    ).toBeVisible()
    await expect(preview.locator("strong")).toHaveCount(0)
    await expect(preview.getByText("{4 + 4}")).toBeVisible()
    await page.getByRole("button", { name: "Copy Markdown" }).click()
    await expect
      .poll(async () =>
        (await page.evaluate(() => navigator.clipboard.readText())).replace(
          /\r\n/g,
          "\n",
        ),
      )
      .toBe(await source.inputValue())
    const markdownFile = page.waitForEvent("download")
    await page.getByRole("button", { name: "Download Markdown" }).click()
    expect((await markdownFile).suggestedFilename()).toBe("rabit-draft.md")
    await page.reload()
    await expect(source).toHaveValue(/Local notes/)
    await page.getByRole("button", { name: "Reset example" }).click()
    const alert = page.getByRole("alertdialog")
    await alert.getByRole("button", { name: "Reset draft" }).click()
    await expect(source).toHaveValue(/Binary search/)
    await page.getByRole("button", { name: "Fullscreen preview" }).click()
    const full = page.getByRole("dialog", { name: "Markdown preview" })
    await expect(full).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(full).toHaveCount(0)
    await expect(
      page.getByRole("button", { name: "Fullscreen preview" }),
    ).toBeFocused()
  })

  test("renders and wraps code, numbers logical lines, and copies original language source", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    await page.goto("/dev/content")
    await page.getByRole("radio", { name: "Trusted MDX" }).click()
    const code = page.getByRole("region", {
      name: "binary-search.ts",
      exact: true,
    })
    await expect(
      code.locator(".rc-code-text [style*='--syntax-dark']").first(),
    ).toBeVisible()
    await code.getByRole("button", { name: "Wrap", exact: true }).click()
    await expect(code.locator("pre")).toHaveAttribute("data-wrapped", "true")
    await expect(code.locator(".rc-code-number")).toHaveCount(23)
    await code.getByRole("button", { name: "Line numbers" }).click()
    await expect(code.locator(".rc-code-number")).toHaveCount(0)
    await code.getByRole("button", { name: /Show all/ }).click()
    await expect(code.getByRole("button", { name: "Show less" })).toBeVisible()
    await code.getByRole("button", { name: "Fullscreen code" }).click()
    const full = page.getByRole("dialog", { name: "binary-search.ts" })
    await expect(full.locator("pre")).toHaveAttribute("data-wrapped", "true")
    await full.getByRole("button", { name: "Copy code" }).click()
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toContain("return -1")
    await page.keyboard.press("Escape")
    await expect(
      code.getByRole("button", { name: "Fullscreen code" }),
    ).toBeFocused()
    await page.getByRole("tab", { name: "Python" }).click()
    const python = page.getByRole("region", { name: "bounds.py", exact: true })
    await python.getByRole("button", { name: "Copy code" }).click()
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe("midpoint = low + (high - low) // 2")
    await page.reload()
    await page.getByRole("radio", { name: "Trusted MDX" }).click()
    await expect(page.getByRole("tab", { name: "Python" })).toHaveAttribute(
      "data-state",
      "active",
    )
  })

  test("renders isolated Mermaid, zooms, pans, exports SVG, and handles invalid syntax", async ({
    page,
  }) => {
    await page.goto("/dev/content")
    const preview = page.getByRole("region", { name: "Rendered Markdown" })
    const diagram = preview.getByRole("figure", { name: "Mermaid diagram" })
    await diagram.scrollIntoViewIfNeeded()
    await expect(
      diagram.getByRole("img", { name: "Mermaid diagram" }),
    ).toBeVisible({ timeout: 25_000 })
    await expect
      .poll(() =>
        diagram
          .getByRole("img", { name: "Mermaid diagram" })
          .evaluate((element) => (element as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0)
    await diagram.getByRole("button", { name: "Zoom in" }).click()
    await expect(diagram.getByText("125%")).toBeVisible()
    await diagram
      .getByRole("region", { name: "Diagram canvas" })
      .press("ArrowRight")
    await expect(diagram.getByRole("img")).toHaveCSS("transform", /28/)
    await diagram.getByRole("button", { name: "Fit", exact: true }).click()
    await expect(diagram.getByText("100%")).toBeVisible()
    await diagram.getByRole("button", { name: "Export diagram" }).click()
    const download = page.waitForEvent("download")
    await page.getByRole("menuitem", { name: "Download SVG" }).click()
    expect((await download).suggestedFilename()).toBe("diagram.svg")
    await diagram.getByRole("button", { name: "Export diagram" }).click()
    const png = page.waitForEvent("download")
    await page.getByRole("menuitem", { name: "Download PNG" }).click()
    expect((await png).suggestedFilename()).toBe("diagram.png")
    const expand = diagram.getByRole("button", { name: "Fullscreen diagram" })
    await expand.click()
    await expect(
      page.getByRole("dialog", { name: "Mermaid diagram" }),
    ).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(expand).toBeFocused()
    await diagram.getByRole("button", { name: "View source" }).click()
    await expect(
      diagram.getByRole("region", { name: "diagram.mmd source" }),
    ).toContainText("flowchart LR")
    await page.getByRole("radio", { name: "Trusted MDX" }).click()
    const invalid = page.getByRole("figure", { name: "Invalid syntax" })
    await invalid.scrollIntoViewIfNeeded()
    await expect(invalid.getByText("Diagram unavailable")).toBeVisible({
      timeout: 25_000,
    })
  })

  test("filters and sorts interactive tables, copies Markdown, and exports CSV", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    await page.goto("/dev/content")
    await page.getByRole("radio", { name: "Trusted MDX" }).click()
    const table = page.getByRole("region", {
      name: "Comparisons by input size",
    })
    await table.getByRole("button", { name: "Array length" }).click()
    await table.getByRole("button", { name: "Array length" }).click()
    await expect(table.getByRole("row").nth(1)).toContainText("65536")
    await table.getByRole("searchbox", { name: "Filter table" }).fill("small")
    await expect(table.getByRole("status")).toHaveText("2 of 4 rows")
    await table.getByRole("button", { name: "Copy table" }).click()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      "| Array length",
    )
    await table.getByRole("button", { name: "Export table" }).click()
    const download = page.waitForEvent("download")
    await page.getByRole("menuitem", { name: "Download CSV" }).click()
    expect((await download).suggestedFilename()).toBe("table.csv")
    await table.getByRole("button", { name: "Fullscreen table" }).click()
    await expect(
      page
        .getByRole("dialog", { name: "Comparisons by input size" })
        .getByRole("table"),
    ).toBeVisible()
    await page.keyboard.press("Escape")
    await table.getByRole("button", { name: "Columns" }).click()
    await page.getByRole("checkbox", { name: "Notes" }).click()
    await page.keyboard.press("Escape")
    await expect(
      table.getByRole("columnheader", { name: "Notes" }),
    ).toHaveCount(0)
    await table.getByRole("button", { name: "Reset" }).click()
    await expect(
      table.getByRole("columnheader", { name: "Notes" }),
    ).toBeVisible()
  })

  test("preserves responsive overflow and renders both themes at all requested widths", async ({
    page,
  }) => {
    await page.goto("/dev/content")
    const resize = page.getByRole("separator", {
      name: "Resize editor and preview",
    })
    await resize.press("ArrowRight")
    await expect(resize).toHaveAttribute("aria-valuenow", "50")
    await page.getByRole("radio", { name: "Trusted MDX" }).click()
    await expect(page.locator(".katex math").first()).toBeAttached()
    for (const theme of ["Light", "Dark"]) {
      await page.getByRole("button", { name: "Appearance" }).click()
      await page.getByRole("menuitem", { name: theme, exact: true }).click()
      await expect(page.locator("html")).toHaveAttribute(
        "data-theme",
        theme.toLowerCase(),
      )
      for (const width of [320, 375, 768, 1024, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 })
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBe(width)
      }
    }
  })
})
