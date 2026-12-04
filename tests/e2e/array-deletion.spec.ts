import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 20.3.03 — Array Deletion Workspace, Stable Compaction, Shrinking & Docs E2E", () => {
  test("verifies indexed/first/all deletion, removed inspector, R/W pointers, shrinking dual-buffers, docs, themes & responsiveness", async ({
    page,
  }) => {
    test.setTimeout(150_000)
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    // 1. Documentation route + interactive MDX explorers
    await page.setViewportSize({ width: 1440, height: 900 })
    const docResp = await page.goto("/docs/algorithms/arrays/array-deletion", {
      waitUntil: "networkidle",
    })
    expect(docResp?.status()).toBe(200)
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()

    const costExp = page.getByTestId("deletion-cost-explorer")
    await expect(costExp).toBeVisible()
    await expect(costExp).toContainText("S = 10 - 3 - 1 = 6")
    await costExp.getByRole("button", { name: /End/i }).click()
    await expect(costExp).toContainText("S = 10 - 9 - 1 = 0")

    const compExp = page.getByTestId("compaction-explorer")
    await expect(compExp).toBeVisible()
    await expect(compExp).toContainText("Result: [7, 9, 2]")

    const repCmp = page.getByTestId("repeated-deletion-comparison")
    await expect(repCmp).toBeVisible()
    await expect(repCmp).toContainText("83.3% fewer value writes")

    const capSim = page.getByTestId("capacity-shrinking-explorer")
    await expect(capSim).toBeVisible()
    await capSim.getByRole("button", { name: "- Delete last" }).click()
    await expect(capSim).toContainText("Length 4 / Capacity 8")

    const embed = page.getByLabel("Array Deletion interactive embed")
    await expect(embed).toBeVisible()
    await embed.getByRole("button", { name: /Next step/i }).click()
    await expect(embed).toContainText(/Step \d+ \/ \d+/)

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-deletion-docs.png"),
    })

    // 2. Playground: Indexed middle deletion + left shifting + slot clearing
    await page.goto("/algorithms/arrays/array-deletion", {
      waitUntil: "networkidle",
    })
    await expect(page.getByTestId("array-deletion-visualization")).toBeVisible()
    await page.getByRole("button", { name: /Jump to end/i }).click()
    await expect(page.getByTestId("removed-element-inspector")).toContainText(
      "Value 30",
    )
    await expect(page.getByTestId("deletion-operation-inspector")).toContainText(
      "Shifts: 2",
    )
    await expect(page.getByTestId("deletion-operation-inspector")).toContainText(
      "Cleared: 1",
    )

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-deletion-workspace-dark.png"),
    })

    // Check History tab
    await page.getByRole("tab", { name: /History/i }).click()
    await expect(page.getByText("Read", { exact: true }).first()).toBeVisible()

    // Beginning deletion
    await page.getByRole("combobox", { name: "Deletion position" }).click()
    await page.getByRole("option", { name: /Beginning/i }).click()
    await page.getByRole("button", { name: "Run trace" }).click()
    await page.getByRole("button", { name: /Jump to end/i }).click()
    await expect(page.getByTestId("removed-element-inspector")).toContainText(
      "Value 10",
    )
    await expect(page.getByTestId("deletion-operation-inspector")).toContainText(
      "Shifts: 4",
    )

    // Switch to All occurrences compaction on duplicates
    await page.getByLabel("Array values input").fill("4, 7, 4, 9, 4, 2")
    await page.getByRole("combobox", { name: "Deletion mode" }).click()
    await page.getByRole("option", { name: /All occurrences/i }).click()
    await page.getByLabel("Target value").fill("4")
    await page.getByRole("button", { name: "Run trace" }).click()

    // Verify Read/Write compaction banner mid-trace & screenshot
    for (let s = 0; s < 8; s++) {
      await page.getByRole("button", { name: /Next step/i }).click()
    }
    await expect(page.getByTestId("compaction-pointer-summary")).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-deletion-compaction.png"),
    })

    await page.getByRole("button", { name: /Jump to end/i }).click()
    await expect(page.getByTestId("deletion-operation-inspector")).toContainText(
      "[7, 9, 2]",
    )
    await expect(page.getByTestId("removed-element-inspector")).toContainText(
      "Removed count: 3",
    )

    // Switch to Dynamic capacity + Quarter-full shrinking (5 -> 4 in Cap 16 shrinks to Cap 8)
    await page.getByLabel("Array values input").fill("10, 20, 30, 40, 50")
    await page.getByLabel("Capacity").fill("16")
    await page.getByRole("combobox", { name: "Deletion mode" }).click()
    await page.getByRole("option", { name: /By index/i }).click()
    await page.getByLabel("Deletion index").fill("2")
    await page.getByRole("combobox", { name: "Storage mode" }).click()
    await page.getByRole("option", { name: "Dynamic capacity" }).click()
    await page.getByRole("combobox", { name: "Shrink policy" }).click()
    await page.getByRole("option", { name: /Quarter-full/i }).click()
    await page.getByRole("button", { name: "Run trace" }).click()
    await expect(page.getByTestId("deletion-operation-inspector")).toContainText(
      "Length: 5 / Capacity: 16",
    )

    // Step forward into ALLOCATING / RELOCATING dual buffers
    for (let s = 0; s < 25; s++) {
      await page.getByRole("button", { name: /Next step/i }).click()
      const dualVisible = await page
        .getByTestId("relocation-dual-buffers")
        .isVisible()
        .catch(() => false)
      if (dualVisible) {
        // Step two more times so NEW STORAGE visibly shows a relocated item
        await page.getByRole("button", { name: /Next step/i }).click()
        await page.getByRole("button", { name: /Next step/i }).click()
        break
      }
    }
    await expect(page.getByTestId("relocation-dual-buffers")).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-deletion-shrinking.png"),
    })

    await page.getByRole("button", { name: /Jump to end/i }).click()
    await expect(page.getByTestId("deletion-operation-inspector")).toContainText(
      "Capacity: 8",
    )

    // Source Code Python verification
    await page.getByRole("tab", { name: "Source Code" }).click()
    await page.getByRole("combobox", { name: "Source code language" }).click()
    await page.getByRole("option", { name: "Python" }).click()
    await expect(page.getByText(/def delete_array/).first()).toBeVisible()
    await page.getByRole("tab", { name: "Visualization" }).click()

    // Light theme + Global search
    await page.getByRole("button", { name: "Appearance", exact: true }).click()
    await page.getByRole("menuitem", { name: "Light", exact: true }).click()
    await expect(page.getByRole("menu", { name: "Appearance" })).toBeHidden()
    await page.waitForTimeout(150)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "array-deletion-workspace-light.png"),
    })

    await page.keyboard.press("Control+k")
    const cmdDialog = page.getByRole("dialog", { name: /Rabit Command Center/i })
    await expect(cmdDialog).toBeVisible()
    await cmdDialog
      .getByRole("combobox", { name: /Search Rabit or type a command/i })
      .fill("Stable Compaction")
    await expect(
      cmdDialog.getByRole("option").filter({ hasText: /Array Deletion/i }).first(),
    ).toBeVisible()
    await page.keyboard.press("Escape")

    // Responsive verification across mobile/tablet/desktop viewports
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
          path: path.join(SCREENSHOT_DIR, "array-deletion-mobile-390.png"),
        })
      }
    }

    expect(consoleErrors).toEqual([])
  })
})
