// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import { Icon } from "@rabit/ui/icons"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"

import ErrorBoundary from "@/app/error"
import { RabitBrand } from "@/components/brand"
import { EmptyState } from "@/components/feedback"
import { RabitIllustration } from "@/components/illustrations"
import { retryDeadline } from "@/lib/recovery/retry-after"

afterEach(cleanup)

it("renders the error artwork and calls Next.js retry from the actual action", () => {
  const retry = vi.fn()
  const error = Object.assign(new Error("A private error message"), {
    digest: "rabit-123",
  })
  const { container } = render(
    <ErrorBoundary retry={retry} error={error} standalone />,
  )

  expect(screen.getByRole("alert")).toHaveTextContent(
    "Something broke in the burrow.",
  )
  const art = container.querySelector(
    '[data-scene="500"] .rabit-status-drawing',
  )
  expect(art).toHaveAttribute("aria-hidden", "true")
  expect(art?.querySelector('[data-scene-part="paw"]')).toBeInTheDocument()
  expect(screen.queryByText(error.message)).not.toBeInTheDocument()
  expect(screen.getByText(error.digest)).toBeInTheDocument()
  expect(
    screen.queryByRole("button", { name: "Appearance" }),
  ).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole("button", { name: "Try again" }))
  expect(retry).toHaveBeenCalledOnce()
})

it("derives retry timing from delta seconds and HTTP dates", () => {
  const receivedAt = Date.parse("2026-11-28T12:00:00Z")
  expect(retryDeadline("32", receivedAt)).toBe(receivedAt + 32_000)
  expect(retryDeadline("Sat, 28 Nov 2026 12:01:15 GMT", receivedAt)).toBe(
    receivedAt + 75_000,
  )
  expect(retryDeadline("Sat, 28 Nov 2026 11:59:59 GMT", receivedAt)).toBe(
    receivedAt,
  )
  expect(retryDeadline(null, receivedAt)).toBeUndefined()
  expect(retryDeadline("invalid", receivedAt)).toBeUndefined()
})

it("renders only feedback actions with a destination or handler", () => {
  render(
    <EmptyState
      illustration="no-bookmarks"
      action={{ label: "Explore documentation", href: "/docs" }}
      secondaryAction={{ label: "Unavailable action", href: "" }}
    />,
  )

  expect(screen.getByRole("status")).toHaveTextContent(
    "Save something worth revisiting.",
  )
  expect(
    screen.getByRole("link", { name: "Explore documentation" }),
  ).toHaveAttribute("href", "/docs")
  expect(screen.queryByText("Unavailable action")).not.toBeInTheDocument()
})

it("keeps intrinsic dimensions and alternative text for theme-aware illustrations", () => {
  const { rerender } = render(<RabitIllustration name="hero-rabit" />)
  const art = screen.getByRole("img", { name: /headphones and coding/ })
  expect(art).toHaveAttribute("width", "800")
  expect(art).toHaveAttribute("height", "600")
  expect(art.querySelector("use")).toHaveAttribute(
    "href",
    "/assets/rabit-artwork.svg#hero-rabit",
  )

  rerender(<RabitIllustration name="hero-rabit" appearance="light" priority />)
  const fixedAppearance = screen.getByRole("img", {
    name: /headphones and coding/,
  })
  expect(fixedAppearance).toHaveAttribute("loading", "eager")
  expect(fixedAppearance).toHaveAttribute("fetchpriority", "high")
})

it("names the home link once and keeps ordinary control icons decorative", () => {
  const { container } = render(
    <>
      <RabitBrand home appearance="light" />
      <Icon name="search" size={16} />
      <Icon name="lock" label="Private item" size={24} />
    </>,
  )
  const home = screen.getByRole("link", { name: "Rabit home" })
  expect(home).toHaveAttribute("href", "/")
  expect(home.querySelector("img")).toHaveAttribute(
    "src",
    "/assets/rabit/brand/brand-lockup-light.svg",
  )
  expect(container.querySelector("svg[width='16']")).toHaveAttribute(
    "aria-hidden",
    "true",
  )
  expect(screen.getByRole("img", { name: "Private item" })).toHaveAttribute(
    "width",
    "24",
  )
})
