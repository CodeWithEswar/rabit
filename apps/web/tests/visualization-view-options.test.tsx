// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

globalThis.ResizeObserver ??= class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

import { AlgorithmEmbed } from "@/components/mdx/algorithms/algorithm-embed"
import { VisualizationViewOptions } from "@/features/algorithms/components/visualization-view-options"
import { JumpSearchVisualization } from "@/features/algorithms/jump-search/components/jump-search-visualization"
import { useAlgorithmSessionStore } from "@/features/algorithms/stores/algorithm-session-store"
import {
  applyUniversalEvent,
  generateExecutionTrace,
  JUMP_SEARCH_CLASSIC_TARGET,
  JUMP_SEARCH_CLASSIC_VALUES,
  jumpSearchAlgorithm,
} from "@rabit/algorithm-engine"

function resetStoreAndStorage() {
  window.localStorage.clear()
  useAlgorithmSessionStore.setState({
    speed: 1,
    preferredRenderer: "array-bars",
    preferredRendererByAlgorithm: {},
    selectedLanguage: "typescript",
    viewMode: "balanced",
    pauseAtCheckpoints: false,
    sharedVisualizationPrefs: {},
    algorithmVisualizationPrefs: {},
    hydrated: true,
  })
}

describe("VisualizationViewOptions & capability-driven preferences", () => {
  beforeEach(() => {
    resetStoreAndStorage()
  })

  afterEach(() => {
    cleanup()
    resetStoreAndStorage()
  })

  it("renders capability-filtered grouped options and keeps dropdown open across multiple toggles", () => {
    render(
      <VisualizationViewOptions algorithmId="jump-search" compact={false} />,
    )

    const trigger = screen.getByRole("button", { name: "View options" })
    expect(trigger).toHaveTextContent("View")

    fireEvent.keyDown(trigger, { key: "Enter" })

    const blocksItem = screen.getByRole("menuitemcheckbox", {
      name: /Show blocks/,
    })
    const jumpPathsItem = screen.getByRole("menuitemcheckbox", {
      name: /Show jump paths/,
    })
    const eliminatedItem = screen.getByRole("menuitemcheckbox", {
      name: /Show eliminated/,
    })
    const indicesItem = screen.getByRole("menuitemcheckbox", {
      name: /Show indices/,
    })
    const autoScrollItem = screen.getByRole("menuitemcheckbox", {
      name: /Auto-scroll/,
    })

    expect(blocksItem).toHaveAttribute("aria-checked", "true")
    expect(jumpPathsItem).toHaveAttribute("aria-checked", "true")
    expect(eliminatedItem).toHaveAttribute("aria-checked", "true")
    expect(indicesItem).toHaveAttribute("aria-checked", "true")
    expect(autoScrollItem).toHaveAttribute("aria-checked", "false")

    // Toggling checkbox keeps dropdown open for multi-select adjustments
    fireEvent.click(autoScrollItem)
    expect(screen.getByRole("menu")).toBeInTheDocument()
    expect(
      screen.getByRole("menuitemcheckbox", { name: /Auto-scroll/ }),
    ).toHaveAttribute("aria-checked", "true")

    // Disabling Show blocks disables dependent Show jump paths
    fireEvent.click(blocksItem)
    expect(screen.getByRole("menu")).toBeInTheDocument()
    expect(
      screen.getByRole("menuitemcheckbox", { name: /Show blocks/ }),
    ).toHaveAttribute("aria-checked", "false")
    expect(
      screen.getByRole("menuitemcheckbox", { name: /Show jump paths/ }),
    ).toHaveAttribute("aria-disabled", "true")

    // Escape closes the dropdown cleanly
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" })
    expect(screen.queryByRole("menu")).toBeNull()
  })

  it("excludes unsupported options for Binary Search and resets only active algorithm preferences", () => {
    const { rerender } = render(
      <VisualizationViewOptions algorithmId="binary-search" compact={false} />,
    )

    fireEvent.keyDown(screen.getByRole("button", { name: "View options" }), {
      key: "Enter",
    })
    expect(
      screen.queryByRole("menuitemcheckbox", { name: /Show blocks/ }),
    ).toBeNull()
    expect(
      screen.queryByRole("menuitemcheckbox", { name: /Show jump paths/ }),
    ).toBeNull()

    fireEvent.click(
      screen.getByRole("menuitemcheckbox", { name: /Show indices/ }),
    )
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" })

    rerender(
      <VisualizationViewOptions algorithmId="jump-search" compact={false} />,
    )
    fireEvent.keyDown(screen.getByRole("button", { name: "View options" }), {
      key: "Enter",
    })
    fireEvent.click(
      screen.getByRole("menuitemcheckbox", { name: /Show blocks/ }),
    )
    fireEvent.click(screen.getByRole("menuitem", { name: "Reset to defaults" }))

    fireEvent.keyDown(screen.getByRole("button", { name: "View options" }), {
      key: "Enter",
    })
    expect(
      screen.getByRole("menuitemcheckbox", { name: /Show blocks/ }),
    ).toHaveAttribute("aria-checked", "true")
    expect(
      screen.getByRole("menuitemcheckbox", { name: /Show indices/ }),
    ).toHaveAttribute("aria-checked", "true")
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" })

    // Verify Binary Search's Show indices=false remained untouched by Jump Search's reset
    rerender(
      <VisualizationViewOptions algorithmId="binary-search" compact={false} />,
    )
    fireEvent.keyDown(screen.getByRole("button", { name: "View options" }), {
      key: "Enter",
    })
    expect(
      screen.getByRole("menuitemcheckbox", { name: /Show indices/ }),
    ).toHaveAttribute("aria-checked", "false")

    // Verify localStorage persistence
    const raw = window.localStorage.getItem("rabit.algorithm-builder.prefs.v1")
    expect(raw).toBeTruthy()
    expect(raw).toContain("sharedVisualizationPrefs")
  })

  it("renders icon button and dropdown menu (no drawer) in compact mode", () => {
    render(
      <VisualizationViewOptions algorithmId="jump-search" compact={true} />,
    )

    const trigger = screen.getByRole("button", { name: "View options" })
    expect(trigger).not.toHaveTextContent("View")

    fireEvent.keyDown(trigger, { key: "Enter" })
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(screen.getByRole("menu")).toBeInTheDocument()

    const blocksItem = screen.getByRole("menuitemcheckbox", {
      name: /Show blocks/,
    })
    const pathsItem = screen.getByRole("menuitemcheckbox", {
      name: /Show jump paths/,
    })
    const indicesItem = screen.getByRole("menuitemcheckbox", {
      name: /Show indices/,
    })

    expect(blocksItem).toHaveAttribute("aria-checked", "true")
    expect(pathsItem).toHaveAttribute("aria-checked", "true")
    expect(indicesItem).toHaveAttribute("aria-checked", "true")

    fireEvent.click(indicesItem)
    expect(indicesItem).toHaveAttribute("aria-checked", "false")
  })

  it("updates JumpSearchVisualization overlays without visible checkboxes or resetting active step", () => {
    const out = generateExecutionTrace(jumpSearchAlgorithm, {
      values: [...JUMP_SEARCH_CLASSIC_VALUES],
      target: JUMP_SEARCH_CLASSIC_TARGET,
      strategy: "automatic",
    })
    expect(out.ok).toBe(true)
    if (!out.ok) return

    let midState = out.trace.initialState
    for (const evt of out.trace.events.slice(0, 6)) {
      midState = applyUniversalEvent(midState, evt)
    }

    render(<JumpSearchVisualization state={midState} />)
    expect(screen.queryByRole("checkbox")).toBeNull()
    expect(screen.getByTestId("js-block-0")).toBeInTheDocument()
    expect(screen.getByText("[0]")).toBeInTheDocument()

    // Toggle options via View dropdown on standalone visualization without changing active step state
    fireEvent.keyDown(screen.getByRole("button", { name: "View options" }), {
      key: "Enter",
    })
    fireEvent.click(
      screen.getByRole("menuitemcheckbox", { name: /Show blocks/ }),
    )
    fireEvent.click(
      screen.getByRole("menuitemcheckbox", { name: /Show indices/ }),
    )
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" })

    expect(screen.queryByTestId("js-block-0")).toBeNull()
    expect(screen.queryByText("[0]")).toBeNull()
  })

  it("preserves step count and metrics inside AlgorithmEmbed when toggling view options", () => {
    render(
      <AlgorithmEmbed algorithmId="jump-search" preset="classic" mode="full" />,
    )

    const nextStepBtn = screen.getByRole("button", { name: "Next step" })
    fireEvent.click(nextStepBtn)
    fireEvent.click(nextStepBtn)

    expect(screen.getByText(/Step 2 \//)).toBeInTheDocument()
    const openLabLink = screen.getByRole("link", { name: "Open Algorithm Lab" })
    expect(openLabLink).toBeInTheDocument()
    expect(openLabLink).toHaveTextContent("")

    fireEvent.keyDown(screen.getByRole("button", { name: "View options" }), {
      key: "Enter",
    })
    fireEvent.click(
      screen.getByRole("menuitemcheckbox", { name: /Show blocks/ }),
    )
    fireEvent.click(
      screen.getByRole("menuitemcheckbox", { name: /Auto-scroll/ }),
    )
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" })

    expect(screen.getByText(/Step 2 \//)).toBeInTheDocument()
  })
})
