import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 20.3.07 — Suffix Sum, Bidirectional Apps & Docs E2E", () => {
  test("verifies reverse accumulation, representations, cached queries, prefix-suffix identity, equilibrium, partitions, Product Except Self & responsive themes", async ({
    page,
  }) => {
    test.setTimeout(180_000)
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    // 1. MDX Documentation + interactive explorers
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/docs/algorithms/arrays/suffix-sum", {
      waitUntil: "domcontentloaded",
    })
    await expect(
      page.getByRole("heading", { name: "Suffix Sum", exact: true }),
    ).toBeVisible()
    await expect(page.getByTestId("suffix-construction-studio")).toBeVisible()
    await expect(page.getByTestId("prefix-suffix-explorer")).toBeVisible()
    await expect(page.getByTestId("equilibrium-explorer")).toBeVisible()
    await expect(page.getByTestId("partition-explorer")).toBeVisible()
    await expect(page.getByTestId("product-explorer")).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "suffix-sum-docs-desktop.png"),
      fullPage: false,
    })

    // 2. Interactive Algorithm Workspace — Reverse Construction
    await page.goto("/algorithms/arrays/suffix-sum", {
      waitUntil: "domcontentloaded",
    })
    const viz = page.getByTestId("suffix-sum-visualization")
    await expect(viz).toBeVisible()
    await expect(viz).toContainText(/Right to Left/i)
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/S\[7\] sentinel/i)
    await viz.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "suffix-sum-construction-desktop.png"),
      fullPage: false,
    })

    // 3. Switch to Range Query & verify snapshot reuse on [2, 5] -> 17
    await page.getByRole("combobox", { name: "Learning mode" }).first().click()
    await page.getByRole("option", { name: /Range query/i }).click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/Sum: 17/i)
    await viz.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "suffix-sum-range-query.png"),
      fullPage: false,
    })

    // Reject reversed endpoints [5, 2]
    await page.getByLabel("Suffix query left L").first().fill("5")
    await page.getByLabel("Suffix query right R").first().fill("2")
    await expect(page.getByRole("button", { name: "Run trace" }).first()).toBeDisabled()
    await page.getByLabel("Suffix query left L").first().fill("0")
    await page.getByLabel("Suffix query right R").first().fill("6")
    await expect(page.getByRole("button", { name: "Run trace" }).first()).toBeEnabled()

    // Cached query reuse
    const cachedBtn = page.getByRole("button", {
      name: /Execute query on cached suffix O\(1\)/i,
    }).first()
    await expect(cachedBtn).toBeVisible()
    await cachedBtn.click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/Snapshot reused/i)
    await expect(viz).toContainText(/Sum: 23/i)

    // 4. Equilibrium Index preset [1, 7, 3, 6, 5, 6] -> [3]
    await page.getByRole("combobox", { name: "Learning mode" }).first().click()
    await page.getByRole("option", { name: /Equilibrium index/i }).click()
    await page.getByLabel("Array values input").first().fill("1, 7, 3, 6, 5, 6")
    await page.getByRole("button", { name: "Run trace" }).first().click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/Equilibria: \[3\]/i)
    await viz.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "suffix-sum-equilibrium.png"),
      fullPage: false,
    })

    // 5. Minimum Partition Difference [3, 1, 4, 2, 5] -> diff 1 at boundary 3
    await page.getByRole("combobox", { name: "Learning mode" }).first().click()
    await page.getByRole("option", { name: /Min partition difference/i }).click()
    await page.getByLabel("Array values input").first().fill("3, 1, 4, 2, 5")
    await page.getByRole("button", { name: "Run trace" }).first().click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/Min diff: 1/i)
    await viz.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "suffix-sum-partition.png"),
      fullPage: false,
    })

    // 6. Product Except Self [1, 2, 0, 4] -> [0, 0, 8, 0]
    await page.getByRole("combobox", { name: "Learning mode" }).first().click()
    await page.getByRole("option", { name: /Product Except Self/i }).click()
    await page.getByLabel("Array values input").first().fill("1, 2, 0, 4")
    await page.getByRole("button", { name: "Run trace" }).first().click()
    await page.getByRole("button", { name: "Jump to end" }).first().click()
    await expect(viz).toContainText(/Product ready/i)
    await viz.scrollIntoViewIfNeeded()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "suffix-sum-product-zero.png"),
      fullPage: false,
    })

    // 7. Light theme parity
    await page.evaluate(() => {
      document.documentElement.dataset.theme = "light"
    })
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "suffix-sum-light-theme.png"),
      fullPage: false,
    })

    // 8. Responsive 390px and 320px checks with zero horizontal overflow
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 })
      await expect
        .poll(async () =>
          viz.evaluate((el) => el.scrollWidth <= el.clientWidth + 2),
        )
        .toBe(true)
      const docOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2,
      )
      expect(docOverflow).toBe(true)
    }
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "suffix-sum-mobile-320.png"),
      fullPage: false,
    })

    expect(consoleErrors).toEqual([])
  })
})
