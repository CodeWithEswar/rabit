import { expect, test } from "@playwright/test"

test("leaderboard filters update and preserve a directly linked period", async ({
  page,
}) => {
  await page.goto("/leaderboard?period=monthly&category=algorithms")
  await expect(
    page.getByRole("heading", { name: "Leaderboard", exact: true }),
  ).toHaveClass("ui-sr-only")
  await expect(
    page.locator(".rabit-workspace-header").getByRole("link", {
      name: "History & archives",
    }),
  ).toBeVisible()
  await expect(
    page.getByRole("combobox", { name: "Ranking category" }),
  ).toContainText("Algorithms")
  await page.getByRole("combobox", { name: "Ranking category" }).click()
  await page.getByRole("option", { name: "Aptitude" }).click()
  await expect(page).toHaveURL(/category=aptitude&period=monthly/)
  await page.getByRole("searchbox", { name: "Find learner" }).fill("Avery")
  await expect(page).toHaveURL(/q=Avery/)
})

test("mobile leaderboard exposes filters and archives without horizontal overflow", async ({
  page,
}) => {
  test.setTimeout(150_000)
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto("/leaderboard")
  await page.getByRole("button", { name: "Filters", exact: true }).click()
  const filter = page.getByRole("dialog", { name: "Ranking filters" })
  await expect(filter).toBeVisible()
  await filter.getByRole("combobox", { name: "Ranking period" }).click()
  await page.getByRole("option", { name: "All time" }).click()
  await expect(page).toHaveURL(/period=all-time/)
  await expect(filter).not.toBeVisible()
  expect(
    await page
      .locator(".leaderboard-shell")
      .evaluate((element) => element.scrollWidth <= element.clientWidth + 1),
  ).toBe(true)
  await page.getByRole("link", { name: "History & archives" }).click()
  await expect(
    page.getByRole("heading", { name: "Ranking history", exact: true }),
  ).toBeVisible({ timeout: 60_000 })
  const weekly = page.getByRole("region", { name: "Weekly archives" })
  const monthly = page.getByRole("region", { name: "Monthly archives" })
  await expect(weekly.getByRole("link")).toHaveCount(6)
  await expect(monthly.getByRole("link")).toHaveCount(6)
  const weekBounds = await weekly.boundingBox()
  const monthBounds = await monthly.boundingBox()
  expect(monthBounds!.y).toBeGreaterThanOrEqual(
    weekBounds!.y + weekBounds!.height,
  )
  await weekly.getByRole("link").first().click()
  await expect(
    page.getByRole("heading", { name: "Weekly rankings", exact: true }),
  ).toBeVisible({ timeout: 60_000 })
})

test("places three ranked learners on a responsive podium", async ({
  page,
}) => {
  await page.goto("/leaderboard")
  const podium = page.locator(".leaderboard-podium > li")
  test.skip(
    (await podium.count()) !== 3,
    "Requires three public fixture learners",
  )

  for (const width of [1440, 375, 320]) {
    await page.setViewportSize({ width, height: 850 })
    const bounds = await podium.evaluateAll((items) =>
      items.map((item) => {
        const face = item.querySelector(".leaderboard-pedestal")!
        const { left, top, bottom } = face.getBoundingClientRect()
        return {
          left,
          top,
          bottom,
          rank: Number(item.getAttribute("data-rank")),
        }
      }),
    )
    const [first, second, third] = bounds
    expect(second!.left).toBeLessThan(first!.left)
    expect(first!.left).toBeLessThan(third!.left)
    expect(
      [first!.bottom, second!.bottom, third!.bottom].every(
        (bottom) => Math.abs(bottom - first!.bottom) <= 1,
      ),
    ).toBe(true)
    if (first!.rank < second!.rank) expect(first!.top).toBeLessThan(second!.top)
    if (second!.rank < third!.rank) expect(second!.top).toBeLessThan(third!.top)
  }

  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(page.locator(".leaderboard-fireworks")).toHaveCSS(
    "display",
    "none",
  )
})
