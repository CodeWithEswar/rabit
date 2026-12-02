import { expect, test } from "@playwright/test"

const responsiveViewports = [
  { width: 320, height: 568 },
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
] as const

test.describe("Phase 20.0, 20.1.01 & 20.1.02 Algorithm Library, Bubble Sort & Selection Sort", () => {
  test("lists Bubble Sort and Selection Sort in /algorithms and keeps unimplemented entries honest", async ({
    page,
  }) => {
    await page.goto("/algorithms", { waitUntil: "networkidle" })
    await expect(
      page.getByRole("heading", { name: /Algorithm library \(2 published\)/i }),
    ).toBeVisible()
    await expect(
      page.getByRole("heading", { name: "Bubble Sort" }),
    ).toBeVisible()
    await expect(
      page.getByRole("heading", { name: "Selection Sort" }),
    ).toBeVisible()

    // Unimplemented algorithm routes show honest empty state
    await page.goto("/algorithms/sorting/insertion-sort", {
      waitUntil: "networkidle",
    })
    await expect(page.getByText(/is not yet available/i)).toBeVisible()
  })

  test("executes optimized and standard Bubble Sort, Pass Matrix, challenges, and responsive layout on /algorithms/sorting/bubble-sort", async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    await page.goto("/algorithms/sorting/bubble-sort", {
      waitUntil: "networkidle",
    })

    await expect(
      page.getByRole("heading", { name: "Bubble Sort" }),
    ).toBeVisible()

    // Wait for worker/engine trace
    await expect(page.getByTestId("algo-status-badge")).toHaveText(
      /ready|paused|completed/,
      { timeout: 15_000 },
    )

    // Enter known fixture [5, 1, 4, 2, 8] and run trace
    const arrayInput = page.getByRole("textbox", { name: "Array values input" })
    await arrayInput.fill("5, 1, 4, 2, 8")
    await page.getByRole("button", { name: "Run trace" }).click()
    await expect(page.getByTestId("algo-status-badge")).toHaveText("ready")

    // Step forward to first comparison & verify comparison pill, then complete
    await page.getByRole("button", { name: "Next compare" }).click()
    await expect(page.getByTestId("comparison-pill")).toBeVisible()

    await page.getByRole("button", { name: "Jump to end", exact: true }).click()
    await expect(page.getByTestId("algo-status-badge")).toHaveText("completed")
    await expect(page.getByTestId("metric-comparisons")).toHaveText("9")
    await expect(page.getByTestId("metric-swaps")).toHaveText("4")
    await expect(page.getByTestId("metric-completedPasses")).toHaveText("3")
    await expect(page.getByTestId("early-exit-banner")).toBeVisible()

    // Step backward restores exact previous metric & sorted suffix cleanly
    await page.getByRole("button", { name: "Jump to start", exact: true }).click()
    await expect(page.getByTestId("metric-comparisons")).toHaveText("0")
    await expect(page.getByTestId("metric-swaps")).toHaveText("0")

    // Switch to Pass Matrix renderer & jump to end to verify Pass 1..3 rows
    await page
      .getByRole("combobox", { name: /Visualization renderer/i })
      .click()
    await page.getByRole("option", { name: "Pass matrix" }).click()
    await page.getByRole("button", { name: "Jump to end", exact: true }).click()
    await expect(
      page.getByRole("region", { name: /Pass completion matrix/i }),
    ).toBeVisible()
    await expect(page.getByRole("cell", { name: "Pass 3" })).toBeVisible()

    // Switch variant to Standard -> comparisons increase 9 -> 10 & 4 passes
    await page.getByRole("combobox", { name: /Algorithm variant/i }).click()
    await page.getByRole("option", { name: "Standard" }).click()
    await expect(page.getByTestId("algo-status-badge")).toHaveText("ready")
    await page.getByRole("button", { name: "Jump to end", exact: true }).click()
    await expect(page.getByTestId("metric-comparisons")).toHaveText("10")
    await expect(page.getByTestId("metric-completedPasses")).toHaveText("4")
    await expect(page.getByTestId("early-exit-banner")).toHaveCount(0)

    // Switch to Array cells & check language sync
    await page
      .getByRole("combobox", { name: /Visualization renderer/i })
      .click()
    await page.getByRole("option", { name: "Array cells" }).click()
    await page.getByRole("combobox", { name: /Source code language/i }).click()
    await page.getByRole("option", { name: "Python" }).click()
    await expect(page.getByText(/def bubble_sort_standard/i)).toBeVisible()

    // Check Explanation, Complexity & Practice & Compare desktop tabs
    await page.getByRole("tab", { name: "Complexity" }).first().click()
    await expect(
      page.getByText(/Theoretical operation explorer/i),
    ).toBeVisible()
    await page.getByRole("tab", { name: "Practice & Compare" }).first().click()
    await expect(page.getByText(/Side-by-side variant comparison/i)).toBeVisible()
    await page.getByRole("button", { name: "Swap the elements" }).click()
    await expect(page.getByText(/Correct decision: Swap because 5 > 1/i)).toBeVisible()

    // Switch back to Visualization & verify fullscreen shortcut 'f' / Escape
    await page.getByRole("tab", { name: "Visualization" }).first().click()
    await page.locator("body").press("f")
    await expect(
      page.locator(".rabit-viz-canvas-shell[data-fullscreen='true']"),
    ).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(
      page.locator(".rabit-viz-canvas-shell[data-fullscreen='true']"),
    ).toHaveCount(0)

    // Responsive check across all 10 viewports (zero horizontal overflow)
    for (const vp of responsiveViewports) {
      await page.setViewportSize(vp)
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      )
      expect(overflow).toBe(false)
    }

    expect(consoleErrors).toHaveLength(0)
  })

  test("executes Selection Sort, Candidate History, Pass Matrix, Complexity, Comparison vs Bubble Sort, challenges & responsive layout", async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    await page.goto("/algorithms/sorting/selection-sort", {
      waitUntil: "networkidle",
    })

    await expect(
      page.getByRole("heading", { name: "Selection Sort" }),
    ).toBeVisible()

    await expect(page.getByTestId("algo-status-badge")).toHaveText(
      /ready|paused|completed/,
      { timeout: 15_000 },
    )

    // Enter guided fixture [64, 25, 12, 22, 11] and run trace
    const arrayInput = page.getByRole("textbox", { name: "Array values input" })
    await arrayInput.fill("64, 25, 12, 22, 11")
    await page.getByRole("button", { name: "Run trace" }).click()
    await expect(page.getByTestId("algo-status-badge")).toHaveText("ready")

    // Advance to first candidate update & verify minimum indicator
    await page.getByRole("button", { name: "Next candidate" }).click()
    await expect(page.getByTestId("selection-min-indicator")).toContainText(
      "minIndex =",
    )

    // Jump to end and check exact Section 71 metrics
    await page.getByRole("button", { name: "Jump to end", exact: true }).click()
    await expect(page.getByTestId("algo-status-badge")).toHaveText("completed")
    await expect(page.getByTestId("metric-comparisons")).toHaveText("10")
    await expect(page.getByTestId("metric-swaps")).toHaveText("3")
    await expect(page.getByTestId("metric-candidateUpdates")).toHaveText("5")
    await expect(page.getByTestId("metric-skippedSwaps")).toHaveText("1")
    await expect(page.getByTestId("metric-completedPasses")).toHaveText("4")
    await expect(page.getByTestId("selection-completion-banner")).toBeVisible()

    // Check Candidate History renderer
    await page
      .getByRole("combobox", { name: /Visualization renderer/i })
      .click()
    await page.getByRole("option", { name: "Candidate history" }).click()
    await expect(
      page.getByRole("region", { name: /Minimum candidate history timeline/i }),
    ).toBeVisible()

    // Check Pass Matrix renderer with swap detail & prefix boundary
    await page
      .getByRole("combobox", { name: /Visualization renderer/i })
      .click()
    await page.getByRole("option", { name: "Pass matrix" }).click()
    await expect(page.getByRole("cell", { name: "Swap [0 ⇄ 4]" })).toBeVisible()
    await expect(page.getByRole("cell", { name: "Pass 4" })).toBeVisible()

    // Check Explanation -> Instability Demo [2, 2, 1]
    await page.getByRole("tab", { name: "Explanation" }).first().click()
    await page
      .getByRole("button", { name: /Load instability demo/i })
      .first()
      .click()
    await expect(page.getByTestId("algo-status-badge")).toHaveText("ready")

    // Complexity tab
    await page.getByRole("tab", { name: "Complexity" }).first().click()
    await expect(
      page.getByText(/Mathematical comparison & swap bounds/i),
    ).toBeVisible()

    // Practice & Compare tab: cross-algorithm Bubble vs Selection Sort & challenges
    await page.getByRole("tab", { name: "Practice & Compare" }).first().click()
    await expect(
      page.getByRole("heading", {
        name: /Selection Sort vs Optimized Bubble Sort/i,
      }),
    ).toBeVisible()
    await page.getByRole("button", { name: "Sorted [1..6]" }).click()
    await expect(page.getByTestId("compare-pane-selection")).toBeVisible()
    await expect(
      page.getByText(/Bubble Sort \(optimized\) runs 5 cmp while Selection Sort runs 15 cmp/i),
    ).toBeVisible()

    // Prediction challenge button
    await page.getByRole("button", { name: "Update minIndex = 1" }).click()
    await expect(
      page.getByText(/Correct rule: 25 < 64 strictly updates/i),
    ).toBeVisible()

    // Return to Visualization & verify zero horizontal overflow across all 10 viewports
    await page.getByRole("tab", { name: "Visualization" }).first().click()
    for (const vp of responsiveViewports) {
      await page.setViewportSize(vp)
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      )
      expect(overflow).toBe(false)
    }

    expect(consoleErrors).toHaveLength(0)
  })
})
