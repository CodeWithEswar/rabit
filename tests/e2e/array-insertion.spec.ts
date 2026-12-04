import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 20.3.02 — Array Insertion Workspace, Dynamic Allocation & Docs E2E", () => {
  test("verifies fixed/dynamic insertion, position presets, overflow, dual-buffer relocation, docs, themes & responsiveness", async ({
    page,
  }) => {
    test.setTimeout(150_000)
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    // 1. Documentation route + explorers
    await page.setViewportSize({ width: 1440, height: 900 })
    const docResp = await page.goto("/docs/algorithms/arrays/array-insertion", {
      waitUntil: "networkidle",
    })
    expect(docResp?.status()).toBe(200)
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()

    const costExp = page.getByTestId("insertion-cost-explorer")
    await expect(costExp).toBeVisible()
    await expect(costExp).toContainText("S = 10 - 3 = 7")
    await costExp.getByRole("button", { name: "End (10)" }).click()
    await expect(costExp).toContainText("S = 10 - 10 = 0")

    const growthExp = page.getByTestId("dynamic-growth-explorer")
    await expect(growthExp).toBeVisible()
    await expect(growthExp).toContainText("31")
    await expect(growthExp).toContainText("48")

    await expect(page.getByTestId("shift-direction-comparison")).toBeVisible()
    await expect(page.getByTestId("shift-direction-comparison")).toContainText(
      "Lost 40, 50",
    )

    const embed = page.getByLabel("Array Insertion interactive embed")
    await expect(embed).toBeVisible()
    await embed.getByRole("button", { name: /Next step/i }).click()
    await expect(embed).toContainText(/Step \d+ \/ \d+/)

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-insertion-docs.png"),
    })

    // 2. Playground: Middle insertion + shift inspection
    await page.goto("/algorithms/arrays/array-insertion", {
      waitUntil: "networkidle",
    })
    await expect(page.getByTestId("array-insertion-visualization")).toBeVisible()
    await page.getByRole("button", { name: /Jump to end/i }).click()
    await expect(
      page.getByTestId("insertion-operation-inspector"),
    ).toContainText("[10, 20, 35, 30, 40, 50]")
    await expect(
      page.getByTestId("insertion-operation-inspector"),
    ).toContainText("Shifts: 3")
    await expect(
      page.getByTestId("insertion-operation-inspector"),
    ).toContainText("Writes: 4")

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-insertion-workspace-dark.png"),
    })

    // Switch History tab and click a row
    await page.getByRole("tab", { name: /History/i }).click()
    await expect(page.getByText("Phase", { exact: true })).toBeVisible()

    // Beginning insertion
    await page.getByRole("combobox", { name: "Insertion position" }).click()
    await page.getByRole("option", { name: /Beginning/i }).click()
    await page.getByLabel("Insert value").fill("5")
    await page.getByRole("button", { name: "Run trace" }).click()
    await page.getByRole("button", { name: /Jump to end/i }).click()
    await expect(
      page.getByTestId("insertion-operation-inspector"),
    ).toContainText("[5, 10, 20, 30, 40, 50]")

    // Fixed capacity overflow (length == capacity -> rejected)
    await page.getByLabel("Array values input").fill("10, 20, 30, 40")
    await page.getByLabel("Capacity").fill("4")
    await page.getByLabel("Insert value").fill("25")
    await page.getByLabel("Insertion index").fill("2")
    await page.getByRole("button", { name: "Run trace" }).click()
    await page.getByRole("button", { name: /Jump to end/i }).click()
    await expect(
      page.getByTestId("array-insertion-visualization"),
    ).toContainText(/Capacity exceeded/i)

    // Switch Storage Mode -> Dynamic capacity & step through relocation buffers
    await page.getByRole("combobox", { name: "Storage mode" }).click()
    await page.getByRole("option", { name: "Dynamic capacity" }).click()
    // Step forward to RELOCATING phase where dual OLD / NEW buffers appear
    for (let s = 0; s < 5; s++) {
      await page.getByRole("button", { name: /Next step/i }).click()
    }
    await expect(page.getByTestId("relocation-dual-buffers")).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-insertion-relocation.png"),
    })

    await page.getByRole("button", { name: /Jump to end/i }).click()
    await expect(
      page.getByTestId("insertion-operation-inspector"),
    ).toContainText("[10, 20, 25, 30, 40]")
    await expect(
      page.getByTestId("insertion-operation-inspector"),
    ).toContainText("Capacity: 8")

    // Source Code Python verification
    await page.getByRole("tab", { name: "Source Code" }).click()
    await page.getByRole("combobox", { name: "Source code language" }).click()
    await page.getByRole("option", { name: "Python" }).click()
    await expect(page.getByText(/def insert_at/).first()).toBeVisible()
    await page.getByRole("tab", { name: "Visualization" }).click()

    // Light theme + Global search
    await page.getByRole("button", { name: "Appearance", exact: true }).click()
    await page.getByRole("menuitem", { name: "Light", exact: true }).click()
    await expect(page.getByRole("menu", { name: "Appearance" })).toBeHidden()
    await page.waitForTimeout(150)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-insertion-workspace-light.png"),
    })

    await page.keyboard.press("Control+k")
    const cmdDialog = page.getByRole("dialog", { name: /Rabit Command Center/i })
    await expect(cmdDialog).toBeVisible()
    await cmdDialog
      .getByRole("combobox", { name: /Search Rabit or type a command/i })
      .fill("Array Insertion")
    await expect(
      cmdDialog.getByRole("option").filter({ hasText: /Array Insertion/i }).first(),
    ).toBeVisible()
    await page.keyboard.press("Escape")

    // Responsive check across all breakpoints including 320x568, 390x844, 768x1024, 1440x900, 2560x1440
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
          path: path.join(SCREENSHOT_DIR, "array-insertion-mobile-390.png"),
        })
      }
    }

    expect(consoleErrors).toEqual([])
  })
})
