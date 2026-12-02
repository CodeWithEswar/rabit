import { expect, test } from "@playwright/test"

test.describe("Universal VisualizationViewOptions & Searching Docs KnowledgeCheck", () => {
  test("Jump Search & Binary Search View dropdown persists preferences, avoids visible checkboxes, and resets cleanly on desktop", async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto("/algorithms/searching/jump-search", {
      waitUntil: "networkidle",
    })

    await expect(page.getByTestId("algo-status-badge")).toHaveText(
      /ready|paused|completed/,
      { timeout: 15_000 },
    )

    // Advance one step before changing View preferences
    await page.getByRole("button", { name: "Next step" }).click()
    const stepTextBefore = await page
      .locator(".rabit-viz-toolbar-meta")
      .textContent()

    // Ensure no permanent checkbox strips remain on stage
    await expect(
      page.getByTestId("jump-search-visualization").getByRole("checkbox"),
    ).toHaveCount(0)

    const viewTrigger = page.getByRole("button", { name: "View options" })
    await expect(viewTrigger).toContainText("View")
    await viewTrigger.click()

    const menu = page.getByRole("menu")
    await expect(menu).toBeVisible()
    await expect(
      menu.getByRole("menuitemcheckbox", { name: /Show blocks/ }),
    ).toHaveAttribute("aria-checked", "true")
    await expect(
      menu.getByRole("menuitemcheckbox", { name: /Auto-scroll/ }),
    ).toHaveAttribute("aria-checked", "false")

    // Toggle two items consecutively; menu stays open
    await menu.getByRole("menuitemcheckbox", { name: /Show blocks/ }).click()
    await expect(menu).toBeVisible()
    await menu.getByRole("menuitemcheckbox", { name: /Auto-scroll/ }).click()
    await expect(menu).toBeVisible()

    await page.keyboard.press("Escape")
    await expect(menu).toBeHidden()

    // Step counter and execution state were not interrupted
    await expect(page.locator(".rabit-viz-toolbar-meta")).toHaveText(
      stepTextBefore ?? "",
    )
    await expect(page.getByTestId("js-block-0")).toHaveCount(0)

    // Reload verifies localStorage persistence
    await page.reload({ waitUntil: "networkidle" })
    await viewTrigger.click()
    await expect(
      page.getByRole("menuitemcheckbox", { name: /Show blocks/ }),
    ).toHaveAttribute("aria-checked", "false")
    await expect(
      page.getByRole("menuitemcheckbox", { name: /Auto-scroll/ }),
    ).toHaveAttribute("aria-checked", "true")

    // Reset restores defaults
    await page.getByRole("menuitem", { name: "Reset to defaults" }).click()
    await expect(page.getByTestId("js-block-0")).toBeVisible()

    // Navigate to Binary Search and verify capability-specific filtering + dark theme
    await page.goto("/algorithms/searching/binary-search", {
      waitUntil: "networkidle",
    })
    await page.getByRole("button", { name: "View options" }).click()
    const bsMenu = page.getByRole("menu")
    await expect(
      bsMenu.getByRole("menuitemcheckbox", { name: /Show indices/ }),
    ).toBeVisible()
    await expect(
      bsMenu.getByRole("menuitemcheckbox", { name: /Show blocks/ }),
    ).toHaveCount(0)
    await page.keyboard.press("Escape")

    expect(consoleErrors).toEqual([])
  })

  test("renders compact icon dropdown (not drawer) & matching Open Algorithm Lab icon height without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto("/algorithms/searching/jump-search", {
      waitUntil: "networkidle",
    })

    await expect(page.getByTestId("algo-status-badge")).toHaveText(
      /ready|paused|completed/,
      { timeout: 15_000 },
    )

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    )
    expect(overflow).toBe(false)

    const iconTrigger = page.getByRole("button", { name: "View options" })
    await expect(iconTrigger).toBeVisible()
    await iconTrigger.click()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    const menu = page.getByRole("menu")
    await expect(menu).toBeVisible()
    await expect(
      menu.getByRole("menuitemcheckbox", { name: /Show blocks/ }),
    ).toBeVisible()
    await menu.getByRole("menuitemcheckbox", { name: /Show indices/ }).click()
    await expect(
      menu.getByRole("menuitemcheckbox", { name: /Show indices/ }),
    ).toHaveAttribute("aria-checked", "false")
    await page.keyboard.press("Escape")

    // Verify embed actions on docs page: equal heights + icon-only Open Algorithm Lab + dropdown menu
    await page.goto("/docs/algorithms/searching/exponential-search", {
      waitUntil: "networkidle",
    })
    const embed = page.getByLabel("Exponential Search interactive embed")
    const embedViewBtn = embed.getByRole("button", { name: "View options" })
    const embedLabLink = embed.getByRole("link", {
      name: "Open Algorithm Lab",
    })
    await expect(embedViewBtn).toBeVisible()
    await expect(embedLabLink).toBeVisible()
    expect((await embedLabLink.innerText()).trim()).toBe("")

    const viewBox = await embedViewBtn.boundingBox()
    const labBox = await embedLabLink.boundingBox()
    expect(viewBox).not.toBeNull()
    expect(labBox).not.toBeNull()
    expect(
      Math.abs((viewBox?.height ?? 0) - (labBox?.height ?? 0)),
    ).toBeLessThanOrEqual(1)

    await embed.locator(".rabit-algo-embed-actions").scrollIntoViewIfNeeded()
    await embed.locator(".rabit-algo-embed-actions").screenshot({
      path: "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch/embed-actions-fixed.png",
    })

    await embedViewBtn.click()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(page.getByRole("menu")).toBeVisible()
    await page.screenshot({
      path: "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch/embed-dropdown-open.png",
    })
    await page.keyboard.press("Escape")
  })

  test("renders Searching Docs KnowledgeCheck questions cleanly", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto("/docs/algorithms/searching/linear-search", {
      waitUntil: "networkidle",
    })

    const card = page.getByTestId("knowledge-check-multi")
    await expect(card).toBeVisible()
    await expect(
      card.getByText(
        /Which precondition is required before running Linear Search/,
      ),
    ).toBeVisible()
    await card.getByRole("button", { name: "No ordering precondition" }).click()
    await card
      .getByRole("button", {
        name: "Run Linear Search directly without sorting",
      })
      .click()
    await card.getByRole("button", { name: "5" }).click()
    await card.getByRole("button", { name: "Check answers" }).click()
    await expect(card.getByText("Score: 3 / 3")).toBeVisible()

    // Verify Mermaid diagram header actions share identical height
    const mermaid = page
      .locator(".rc-diagram")
      .first()
      .locator(".rc-diagram-desktop-actions")
    await mermaid.scrollIntoViewIfNeeded()
    const viewSourceBtn = mermaid.getByRole("button", { name: "View source" })
    const copySourceBtn = mermaid.getByRole("button", {
      name: "Copy diagram source",
    })
    await expect(viewSourceBtn).toBeVisible()
    await expect(copySourceBtn).toBeVisible()
    const vsBox = await viewSourceBtn.boundingBox()
    const cpBox = await copySourceBtn.boundingBox()
    expect(vsBox).not.toBeNull()
    expect(cpBox).not.toBeNull()
    expect(
      Math.abs((vsBox?.height ?? 0) - (cpBox?.height ?? 0)),
    ).toBeLessThanOrEqual(0.5)
    await mermaid.screenshot({
      path: "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch/mermaid-actions-fixed.png",
    })
  })
})
