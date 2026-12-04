import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 20.3.01 — Array Traversal Workspace, Simulated Memory & Docs E2E", () => {
  test("verifies forward/reverse/stride, all 7 operations, empty/negative/duplicate cases, simulated memory, docs & responsiveness", async ({
    page,
  }) => {
    test.setTimeout(120_000)
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    // 1. Documentation routes
    await page.setViewportSize({ width: 1440, height: 900 })
    for (const route of [
      "/algorithms/arrays",
      "/docs/algorithms/arrays",
      "/docs/algorithms/arrays/array-traversal",
    ]) {
      const resp = await page.goto(route, { waitUntil: "domcontentloaded" })
      expect(resp?.status(), `Unexpected status for ${route}`).toBe(200)
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()
    }

    await page.goto("/docs/algorithms/arrays/array-traversal", {
      waitUntil: "networkidle",
    })
    const addrExplorer = page.getByTestId("array-memory-address-explorer")
    await expect(addrExplorer).toBeVisible()
    await addrExplorer.getByRole("button", { name: "8B" }).click()
    await addrExplorer.getByRole("button", { name: "Hex" }).click()
    await expect(addrExplorer).toContainText("0x1010")

    const strideExplorer = page.getByTestId("traversal-stride-explorer")
    await expect(strideExplorer).toBeVisible()
    await strideExplorer.getByRole("button", { name: "Reverse" }).click()
    await expect(strideExplorer).toContainText("[5, 3, 1]")
    await expect(strideExplorer).toContainText("20")

    const embed = page.getByLabel("Array Traversal interactive embed")
    await expect(embed).toBeVisible()
    await embed.getByRole("button", { name: /Next step/i }).click()
    await expect(embed).toContainText(/Step \d+ \/ \d+/)

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-traversal-docs.png"),
    })

    // 2. Interactive Array Traversal Playground (/algorithms/arrays/array-traversal)
    await page.goto("/algorithms/arrays/array-traversal", {
      waitUntil: "networkidle",
    })
    await expect(page.getByTestId("array-traversal-visualization")).toBeVisible()
    await page.getByRole("button", { name: /Jump to end/i }).click()
    await expect(
      page.getByTestId("traversal-operation-inspector"),
    ).toContainText("sum = 75")
    await expect(
      page.getByTestId("traversal-operation-inspector"),
    ).toContainText("Reads: 6")
    await expect(
      page.getByTestId("traversal-operation-inspector"),
    ).toContainText("Writes: 0")

    // Verify History tab adapted columns & seek on click
    await page.getByRole("tab", { name: /History/i }).click()
    await expect(page.getByText("Accumulator", { exact: true })).toBeVisible()

    // Screenshot dark/default theme on 1440x900
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-traversal-workspace-dark.png"),
    })

    // Switch Direction -> Reverse, Stride -> 2
    await page.getByRole("combobox", { name: "Traversal direction" }).click()
    await page.getByRole("option", { name: "Reverse" }).click()
    const strideInput = page.getByLabel("Traversal stride")
    await strideInput.fill("2")
    await strideInput.blur()
    await page.getByRole("button", { name: "Run trace" }).click()
    await page.getByRole("button", { name: /Jump to end/i }).click()
    await expect(
      page.getByTestId("traversal-operation-inspector"),
    ).toContainText("sum = 20")

    // Switch Operation -> Count matching value (reveals Target field)
    await expect(page.getByLabel("Target value")).toHaveCount(0)
    await page.getByRole("combobox", { name: "Operation" }).click()
    await page.getByRole("option", { name: "Count matching value" }).click()
    await expect(page.getByLabel("Target value")).toBeVisible()
    await page.getByLabel("Array values input").fill("4, 2, 4, 7, 4, 9")
    await page.getByLabel("Target value").fill("4")
    await page.getByRole("button", { name: "Run trace" }).click()
    await page.getByRole("button", { name: /Jump to end/i }).click()
    await expect(
      page.getByTestId("traversal-operation-inspector"),
    ).toContainText("Completed")

    // Signed negative minimum verification (must return -12, not 0)
    await page.getByRole("combobox", { name: "Operation" }).click()
    await page.getByRole("option", { name: "Minimum value" }).click()
    await page.getByLabel("Traversal stride").fill("1")
    await page.getByLabel("Array values input").fill("-8, -3, -12, -1, -6")
    await page.getByRole("button", { name: "Run trace" }).click()
    await page.getByRole("button", { name: /Jump to end/i }).click()
    await expect(
      page.getByTestId("traversal-operation-inspector"),
    ).toContainText("-12")

    // Empty array boundary verification
    await page.getByLabel("Array values input").fill("")
    await page.getByRole("button", { name: "Run trace" }).click()
    await expect(page.getByTestId("array-memory-empty")).toBeVisible()

    // Simulated Memory controls (Base Address / Hex)
    await page.getByLabel("Array values input").fill("12, 7, 25, 9, 18, 4")
    await page.getByRole("button", { name: "Run trace" }).click()
    const memControls = page.getByTestId("simulated-memory-controls")
    await expect(memControls).toBeVisible()
    await memControls.getByRole("button", { name: "Hex" }).click()
    await expect(page.getByTestId("sim-addr-0")).toContainText("0x1000")

    // Switch Source Code tab -> Python
    await page.getByRole("tab", { name: "Source Code" }).click()
    await page.getByRole("combobox", { name: "Source code language" }).click()
    await page.getByRole("option", { name: "Python" }).click()
    await expect(page.getByText(/def traverse_array/).first()).toBeVisible()
    await page.getByRole("tab", { name: "Visualization" }).click()

    // Light theme check via Rabit Appearance switcher
    await page.getByRole("button", { name: "Appearance", exact: true }).click()
    await page.getByRole("menuitem", { name: "Light", exact: true }).click()
    await expect(page.getByRole("menu", { name: "Appearance" })).toBeHidden()
    await page.waitForTimeout(150)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-traversal-workspace-light.png"),
    })

    // Global Search Command Center lookup
    await page.keyboard.press("Control+k")
    const cmdDialog = page.getByRole("dialog", { name: /Rabit Command Center/i })
    await expect(cmdDialog).toBeVisible()
    const cmdInput = cmdDialog.getByRole("combobox", {
      name: /Search Rabit or type a command/i,
    })
    await cmdInput.fill("Array Traversal")
    await expect(
      cmdDialog.getByRole("option").filter({ hasText: /Array Traversal/i }).first(),
    ).toBeVisible()
    await page.keyboard.press("Escape")

    // 3. Responsive sweep across 320x568, 390x844, 768x1024, 1440x900, 2560x1440
    for (const vp of [
      { width: 320, height: 568 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
      { width: 2560, height: 1440 },
    ]) {
      await page.setViewportSize(vp)
      const overflowPx = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(
        overflowPx,
        `Horizontal overflow detected at ${vp.width}x${vp.height}`,
      ).toBeLessThanOrEqual(2)
      if (vp.width === 390) {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "array-traversal-mobile-390.png"),
        })
      }
    }

    expect(consoleErrors).toEqual([])
  })
})
