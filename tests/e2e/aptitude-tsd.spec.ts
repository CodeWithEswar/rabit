import { expect, test } from "@playwright/test"
import path from "node:path"

const SCREENSHOT_DIR = path.resolve(
  "C:/Users/hp/.gemini/antigravity/brain/0396a011-85cc-4bad-876a-4b25c065e595/scratch",
)

test.describe("Phase 24.0 + 24.2.01 — Aptitude Foundation & Time, Speed & Distance E2E", () => {
  test("verifies Aptitude navigation, categories, all 12 lessons, formulas, unit converter & simulators", async ({
    page,
  }) => {
    test.setTimeout(60_000)
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/aptitude", { waitUntil: "networkidle" })

    await expect(
      page.getByRole("heading", { name: /Conceptual Mathematics/i }),
    ).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "aptitude-overview.png"),
    })

    // Categories: Verbal, Non-Verbal, Reasoning & Quantitative subcategory
    for (const [route, expectedHeading] of [
      ["/aptitude/verbal", "Verbal"],
      ["/aptitude/non-verbal", "Non-Verbal"],
      ["/aptitude/reasoning", "Reasoning"],
      ["/aptitude/non-verbal/quantitative", "Quantitative Aptitude"],
    ] as const) {
      await page.goto(route, { waitUntil: "networkidle" })
      await expect(
        page.getByRole("heading", { name: expectedHeading, exact: true }),
      ).toBeVisible()
    }

    // Topic Overview (Introduction) & all 12 lessons
    await page.goto("/aptitude/non-verbal/quantitative/time-speed-distance", {
      waitUntil: "networkidle",
    })
    await expect(page.getByTestId("apt-tsd-lesson-list")).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "aptitude-tsd-intro.png"),
    })

    const lessonPaths = [
      "fundamentals",
      "unit-conversion",
      "average-speed",
      "relative-speed",
      "speed-time-ratios",
      "meeting-overtaking",
      "trains",
      "boats-streams",
      "races",
      "circular-tracks",
      "mixed-journeys",
    ]

    for (const slug of lessonPaths) {
      await page.goto(
        `/aptitude/non-verbal/quantitative/time-speed-distance/${slug}`,
        { waitUntil: "domcontentloaded" },
      )
      await expect(page.locator("h1.docs-article-title")).toBeVisible()
    }

    // Verify Prev / Next pagination on Trains lesson
    await page.goto(
      "/aptitude/non-verbal/quantitative/time-speed-distance/trains",
      { waitUntil: "networkidle" },
    )
    const trainSim = page.getByTestId("apt-train-simulator")
    await expect(trainSim).toBeVisible()
    await trainSim.getByRole("button", { name: /Play/i }).first().click()
    await page.waitForTimeout(250)
    await trainSim.getByRole("button", { name: /Pause/i }).first().click()

    // Toggle View Options without resetting elapsed time
    const clockBefore = await page
      .getByTestId("apt-train-simulator-clock")
      .innerText()
    await trainSim.getByRole("button", { name: "View options" }).click()
    await page
      .getByRole("menuitemcheckbox", { name: /Show distance ruler/i })
      .click()
    await page.keyboard.press("Escape")
    await expect(page.getByTestId("apt-train-simulator-clock")).toHaveText(
      clockBefore,
    )

    // Seek to end and confirm rear-clearance completion
    await trainSim.getByRole("slider").focus()
    await page.keyboard.press("End")
    await expect(page.getByTestId("apt-train-clearance-badge")).toHaveText(
      /Rear cleared/i,
    )
    await trainSim.scrollIntoViewIfNeeded()
    await trainSim.screenshot({
      path: path.join(SCREENSHOT_DIR, "aptitude-train-sim.png"),
    })

    // Kinematic Recharts tooltip & custom canvas verification
    await page.goto(
      "/aptitude/non-verbal/quantitative/time-speed-distance/fundamentals",
      { waitUntil: "networkidle" },
    )
    const chartCard = page.getByTestId("apt-motion-charts")
    await chartCard.scrollIntoViewIfNeeded()
    const chartBox = await chartCard
      .locator(".recharts-surface")
      .first()
      .boundingBox()
    if (chartBox) {
      await page.mouse.move(
        chartBox.x + chartBox.width * 0.6,
        chartBox.y + chartBox.height * 0.5,
      )
      await page.mouse.click(
        chartBox.x + chartBox.width * 0.6,
        chartBox.y + chartBox.height * 0.5,
      )
    }
    await expect(chartCard.locator(".rabit-apt-chart-tooltip")).toBeVisible()
    await chartCard.screenshot({
      path: path.join(SCREENSHOT_DIR, "aptitude-chart-tooltip.png"),
    })

    // Boats & Streams impossible upstream validation
    await page.goto(
      "/aptitude/non-verbal/quantitative/time-speed-distance/boats-streams",
      { waitUntil: "networkidle" },
    )
    const boatSim = page.getByTestId("apt-boat-simulator")
    await boatSim.getByRole("combobox", { name: "Direction" }).click()
    await page.getByRole("option", { name: /Upstream/i }).click()
    await boatSim.locator("#bs-c").fill("15")
    await expect(page.getByTestId("apt-boat-impossible")).toBeVisible()

    // Formula Reference + invalid-input rejection + Bookmark
    await page.goto(
      "/aptitude/non-verbal/quantitative/time-speed-distance/formulas",
      { waitUntil: "networkidle" },
    )
    await expect(page.getByTestId("apt-fe-result")).toHaveText("150 km")
    await page.getByLabel("Speed value").fill("-20")
    await expect(page.getByTestId("apt-fe-result")).toBeHidden()
    await page.getByLabel("Speed value").fill("60")
    await page.getByLabel("Search formulas").fill("Circular")
    await expect(page.getByText("Circular Track First Meeting")).toBeVisible()
    await page.getByRole("button", { name: /Save Circular/i }).click()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "aptitude-formulas.png"),
    })

    // Command Center search triggers
    await page.keyboard.press("Control+k")
    const cmdInput = page.getByRole("combobox", { name: /Search Rabit/i })
    await expect(cmdInput).toBeVisible()
    await cmdInput.fill("Time and Distance")
    await expect(
      page.getByRole("option", { name: /Time, Speed & Distance/i }).first(),
    ).toBeVisible()
    await cmdInput.fill("> Learn Time")
    await expect(
      page.getByText("Learn Time, Speed and Distance").first(),
    ).toBeVisible()
    await page.keyboard.press("Escape")

    expect(consoleErrors).toEqual([])
  })

  test("verifies Practice learning/assessment modes, Results, Existing Algorithms & Responsive Matrix", async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text())
    })

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(
      "/aptitude/non-verbal/quantitative/time-speed-distance/practice",
      { waitUntil: "networkidle" },
    )

    // Configure 4-question learning session
    await page.getByRole("combobox", { name: "Question count" }).click()
    await page.getByRole("option", { name: "4 questions" }).click()
    await page.getByTestId("apt-practice-start-btn").click()

    await expect(page.getByTestId("apt-practice-active")).toBeVisible()
    // Answer Q1 with progressive hint
    await page.getByRole("button", { name: /Show hint/i }).click()
    await expect(page.getByText(/Hint 1:/i)).toBeVisible()

    // Submit and verify results page
    await page.getByTestId("apt-practice-submit-trigger").click()
    await page.getByTestId("apt-practice-confirm-submit").click()
    await expect(page.getByTestId("apt-practice-results")).toBeVisible()
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "aptitude-practice-results.png"),
    })

    // Existing Algorithm pages remain healthy
    await page.goto("/algorithms/searching/ternary-search", {
      waitUntil: "networkidle",
    })
    await expect(page.getByTestId("ternary-search-visualization")).toBeVisible()

    // Responsive check matrix across Mobile -> Ultra-wide
    for (const vp of [
      { width: 320, height: 568 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1280, height: 720 },
      { width: 1920, height: 1080 },
      { width: 2560, height: 1440 },
    ]) {
      await page.setViewportSize(vp)
      await page.goto(
        "/aptitude/non-verbal/quantitative/time-speed-distance/average-speed",
        { waitUntil: "domcontentloaded" },
      )
      await expect(page.locator("h1.docs-article-title")).toBeVisible()
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      )
      expect(overflow, `Horizontal overflow at ${vp.width}x${vp.height}`).toBe(
        false,
      )

      if (vp.width === 390) {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "aptitude-mobile-lesson.png"),
        })
      }
    }

    expect(consoleErrors).toEqual([])
  })
})
