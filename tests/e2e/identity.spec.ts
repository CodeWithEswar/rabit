import { expect, test } from "@playwright/test"

const responsiveViewports = [
  { width: 320, height: 568 },
  { width: 360, height: 800 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 393, height: 852 },
  { width: 402, height: 874 },
  { width: 430, height: 932 },
  { width: 440, height: 956 },
  { width: 768, height: 1024 },
  { width: 820, height: 1180 },
  { width: 1024, height: 1366 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
] as const

test("renders unified Google-only authentication page", async ({ page }) => {
  await page.goto("/auth")

  await expect(
    page.getByRole("heading", { name: "Welcome to Rabit" }),
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeEnabled()
  await expect(page.getByLabel(/password/i)).toHaveCount(0)
  await expect(page.getByRole("button", { name: /github/i })).toHaveCount(0)
  await expect(
    page.getByRole("link", { name: "Continue browsing documentation" }),
  ).toHaveAttribute("href", "/docs")
})

test("redirects protected identity routes to /auth when signed out", async ({
  page,
}) => {
  for (const route of [
    "/onboarding",
    "/settings/account",
    "/settings/security",
    "/settings/mcp",
    "/settings/mcp/connections",
    "/settings/mcp/tools",
    "/settings/mcp/resources",
    "/settings/mcp/prompts",
    "/settings/mcp/activity",
    "/settings/mcp/permissions",
    "/settings/mcp/settings",
    "/auth/verify",
    "/oauth/consent?authorization_id=test-authz",
  ]) {
    await page.goto(route)
    await expect(page).toHaveURL(/\/auth\?next=/)
  }

  const devMcpProd = await page.request.get("/dev/mcp")
  expect(devMcpProd.status()).toBe(404)
})

test("enforces 401 and no-store on MCP management APIs and renders public setup responsively", async ({
  page,
  request,
}) => {
  for (const apiPath of [
    "/api/mcp/health",
    "/api/mcp/connections",
    "/api/mcp/activity",
    "/api/mcp/preferences",
  ]) {
    const res = await request.get(apiPath)
    expect(res.status(), apiPath).toBe(401)
    expect(res.headers()["cache-control"], apiPath).toContain("no-store")
  }

  const explorerRes = await request.post("/api/mcp/explorer", {
    data: { kind: "tool", name: "list_subjects", arguments: {} },
  })
  expect(explorerRes.status()).toBe(401)
  expect(explorerRes.headers()["cache-control"]).toContain("no-store")

  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto("/settings/mcp/setup", { waitUntil: "load" })
  await expect(
    page.getByRole("heading", { name: "Client integration guides" }),
  ).toBeVisible()
  const cursorGuideLink = page.getByRole("link", { name: /Cursor/i }).first()
  await expect(cursorGuideLink).toBeVisible()
  await cursorGuideLink.click()
  await page.waitForURL(/\/settings\/mcp\/setup\/cursor$/)
  await expect(page.getByRole("heading", { name: "Cursor" }).first()).toBeVisible()
  await expect(page.getByText(".cursor/mcp.json").first()).toBeVisible()

  for (const viewport of [
    { width: 320, height: 568 },
    { width: 360, height: 800 },
    { width: 375, height: 667 },
    { width: 390, height: 844 },
    { width: 430, height: 932 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1280, height: 800 },
    { width: 1440, height: 900 },
    { width: 1920, height: 1080 },
  ]) {
    await page.setViewportSize(viewport)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(overflow, `setup overflow at ${viewport.width}`).toBe(false)
  }
})

test("enforces 401 and no-store caching on unauthenticated identity API routes", async ({
  request,
}) => {
  const securityRes = await request.get("/api/identity/security/events")
  expect(securityRes.status()).toBe(401)
  expect(securityRes.headers()["cache-control"]).toContain("no-store")

  const appearanceRes = await request.get("/api/identity/appearance")
  expect(appearanceRes.status()).toBe(401)
  expect(appearanceRes.headers()["cache-control"]).toContain("no-store")

  const deleteRes = await request.delete("/api/identity/account", {
    data: { confirmation: "DELETE" },
  })
  expect(deleteRes.status()).toBe(401)
  expect(deleteRes.headers()["cache-control"]).toContain("no-store")

  const verifyRes = await request.post("/api/identity/verify", {
    data: {
      purpose: "security_update",
      factorId: "11111111-1111-4111-8111-111111111111",
      code: "123456",
    },
  })
  expect(verifyRes.status()).toBe(401)
  expect(verifyRes.headers()["cache-control"]).toContain("no-store")

  const revokeRes = await request.post(
    "/api/identity/security/sessions/revoke",
    {
      data: { scope: "others" },
    },
  )
  expect(revokeRes.status()).toBe(401)
  expect(revokeRes.headers()["cache-control"]).toContain("no-store")

  const factorDeleteRes = await request.delete(
    "/api/identity/security/factors",
    {
      data: { factorId: "11111111-1111-4111-8111-111111111111" },
    },
  )
  expect(factorDeleteRes.status()).toBe(401)
  expect(factorDeleteRes.headers()["cache-control"]).toContain("no-store")

  const factorRes = await request.delete("/api/identity/security/factors", {
    data: { factorId: "11111111-1111-4111-8111-111111111111" },
  })
  expect(factorRes.status()).toBe(401)
  expect(factorRes.headers()["cache-control"]).toContain("no-store")

  const exportRes = await request.get("/api/identity/account/export")
  expect(exportRes.status()).toBe(401)
  expect(exportRes.headers()["cache-control"]).toContain("no-store")

  const avatarRes = await request.get(
    "/api/avatar/11111111-1111-4111-8111-111111111111",
  )
  expect(avatarRes.status()).toBe(401)
  expect(avatarRes.headers()["cache-control"]).toContain("no-store")

  const badAvatarRes = await request.get("/api/avatar/not-a-uuid")
  expect(badAvatarRes.status()).toBe(422)
})

test("maintains responsive layout with zero overflow across themes and viewports on /auth", async ({
  page,
}) => {
  const pageErrors: string[] = []
  page.on("pageerror", (error) => pageErrors.push(error.message))

  const configurations = [
    { theme: "dark", active: null },
    { theme: "light", active: null },
    { theme: "dark", active: "rabit-carbon" },
  ] as const

  for (const config of configurations) {
    await page.addInitScript(({ theme, active }) => {
      localStorage.setItem("rabit-theme", theme)
      localStorage.setItem(
        "rabit-theme-studio-v1",
        JSON.stringify({ version: 1, active }),
      )
    }, config)

    await page.setViewportSize(responsiveViewports[0])
    await page.goto("/auth", { waitUntil: "load" })

    for (const viewport of responsiveViewports) {
      await page.setViewportSize(viewport)
      await page.evaluate(
        () =>
          new Promise((resolve) => requestAnimationFrame(() => resolve(true))),
      )
      const visualPanel = page.locator(".identity-visual-panel")
      await expect(visualPanel).toBeVisible()

      if (viewport.width < 1024) {
        const panelBox = await visualPanel.boundingBox()
        expect(panelBox?.height ?? 0).toBeLessThanOrEqual(220)
      }

      if (viewport.width < 768) {
        const mobileHeader = page.locator(".identity-mobile-header")
        await expect(mobileHeader).toBeVisible()
        const backBox = await page.locator(".rabit-back-button").boundingBox()
        expect(backBox?.width ?? 0).toBeGreaterThanOrEqual(44)
        expect(backBox?.height ?? 0).toBeGreaterThanOrEqual(44)
      }

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )
      expect(
        overflow,
        `overflow at ${viewport.width}x${viewport.height} (${config.theme})`,
      ).toBe(false)
    }
  }

  for (const route of [
    "/",
    "/docs",
    "/settings/appearance",
    "/nonexistent-mobile-audit",
  ]) {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto(route, { waitUntil: "load" })

    for (const viewport of [
      { width: 320, height: 568 },
      { width: 375, height: 667 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
    ]) {
      await page.setViewportSize(viewport)
      await page.evaluate(
        () =>
          new Promise((resolve) => requestAnimationFrame(() => resolve(true))),
      )
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )
      expect(
        overflow,
        `overflow on ${route} at ${viewport.width}x${viewport.height}`,
      ).toBe(false)
    }
  }

  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width: 1280, height: 844 })
  await page.goto("/auth", { waitUntil: "networkidle" })
  await expect(page.locator(".identity-dot-matrix")).toHaveAttribute(
    "data-animated",
    "false",
  )

  expect(pageErrors).toEqual([])
})
