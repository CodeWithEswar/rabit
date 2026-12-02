import { expect, test } from "@playwright/test"

const responsiveViewports = [
  { width: 320, height: 568 },
  { width: 375, height: 812 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
  { width: 1920, height: 1080 },
] as const

test.describe("Phase 18 Personal Learning Workspace", () => {
  test("redirects unauthenticated requests on /workspace routes to /auth and enforces 401 no-store on APIs", async ({
    page,
    request,
  }) => {
    for (const path of [
      "/workspace",
      "/workspace/notebooks",
      "/workspace/bookmarks",
      "/workspace/collections",
      "/workspace/highlights",
      "/workspace/history",
      "/workspace/progress",
      "/workspace/study",
      "/workspace/planner",
      "/workspace/graph",
      "/workspace/trash",
    ]) {
      await page.goto(path, { waitUntil: "domcontentloaded" })
      expect(page.url()).toContain("/auth?next=")
    }

    for (const apiPath of [
      "/api/workspace/summary",
      "/api/workspace/notebooks",
      "/api/workspace/notes",
      "/api/workspace/bookmarks",
      "/api/workspace/study",
      "/api/workspace/search?q=binary",
    ]) {
      const res = await request.get(apiPath)
      expect(res.status()).toBe(401)
      expect(res.headers()["cache-control"]).toContain("no-store")
    }
  })

  test("renders DocsArticleWorkspaceBar safely on static docs without exposing private data", async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    await page.goto("/docs/getting-started/reading", {
      waitUntil: "networkidle",
    })
    await expect(page.locator(".docs-prose")).toBeVisible()
    await expect(
      page.locator(".rabit-docs-workspace-bar[data-state='locked']"),
    ).toBeVisible()
    expect(consoleErrors).toHaveLength(0)
  })

  test("renders /dev/workspace dashboard & editor responsively across mobile and desktop when designPlaygrounds is active", async ({
    page,
  }) => {
    const res = await page.goto("/dev/workspace", { waitUntil: "networkidle" })
    if (res?.status() === 404) {
      test.skip(true, "Dev playgrounds disabled in production build mode.")
      return
    }

    for (const vp of responsiveViewports) {
      await page.setViewportSize(vp)
      await expect(
        page.getByRole("heading", { name: /Welcome back, Dev Preview/i }),
      ).toBeVisible()
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      )
      expect(overflow).toBe(false)
    }

    const editorRes = await page.goto("/dev/workspace?view=editor", {
      waitUntil: "networkidle",
    })
    expect(editorRes?.status()).toBe(200)

    const studyRes = await page.goto("/dev/workspace?view=study", {
      waitUntil: "networkidle",
    })
    expect(studyRes?.status()).toBe(200)
    for (const vp of responsiveViewports) {
      await page.setViewportSize(vp)
      await expect(
        page.getByRole("heading", { name: /Start a focus session/i }),
      ).toBeVisible()
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      )
      expect(overflow).toBe(false)
    }
    await expect(page.getByLabel("Markdown note editor")).toBeVisible()
    await expect(page.getByText(/Time complexity is/i)).toBeVisible()
  })
})
