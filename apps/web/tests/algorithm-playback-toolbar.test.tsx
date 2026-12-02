// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

globalThis.ResizeObserver ??= class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

import { AlgorithmPlaybackToolbar } from "@/features/algorithms/components/algorithm-playback-toolbar"
import { useRef } from "react"

function ScopedPlaybackHarness({
  initialStep = 2,
  totalSteps = 10,
  fullscreen = false,
  status = "paused",
  ...handlers
}: {
  initialStep?: number
  totalSteps?: number
  fullscreen?: boolean
  status?: "idle" | "ready" | "playing" | "paused" | "completed"
  onPlayPause: () => void
  onRestart: () => void
  onStepBackward: () => void
  onStepForward: () => void
  onSeek: (step: number) => void
  onJumpToStart?: () => void
  onJumpToEnd?: () => void
  onToggleFullscreen?: () => void
  onExitFullscreen?: () => void
}) {
  const scopeRef = useRef<HTMLDivElement | null>(null)
  return (
    <div ref={scopeRef} tabIndex={-1} data-testid="playback-scope">
      <input aria-label="Unrelated text input" />
      <AlgorithmPlaybackToolbar
        status={status}
        currentStep={initialStep}
        totalSteps={totalSteps}
        speed={1}
        hasTrace={totalSteps > 0}
        supportsReverse
        fullscreen={fullscreen}
        scopeRef={scopeRef}
        onChangeSpeed={vi.fn()}
        {...handlers}
      />
    </div>
  )
}

describe("AlgorithmPlaybackToolbar", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders controls in canonical order with only Play/Pause using primary variant", () => {
    render(
      <AlgorithmPlaybackToolbar
        status="paused"
        currentStep={3}
        totalSteps={18}
        speed={1}
        hasTrace
        supportsReverse
        onPlayPause={vi.fn()}
        onRestart={vi.fn()}
        onStepBackward={vi.fn()}
        onStepForward={vi.fn()}
        onSeek={vi.fn()}
        onChangeSpeed={vi.fn()}
        onToggleFullscreen={vi.fn()}
      />,
    )

    const toolbar = screen.getByRole("toolbar", {
      name: "Execution playback controls",
    })
    const buttons = Array.from(toolbar.querySelectorAll("button"))
    const labels = buttons.map((btn) => btn.getAttribute("aria-label"))

    expect(labels).toEqual([
      "Restart execution",
      "Previous step",
      "Play",
      "Next step",
      "Playback speed",
      "Fullscreen",
    ])

    const primaryButtons = buttons.filter((btn) =>
      btn.classList.contains("ui-primary"),
    )
    expect(primaryButtons).toHaveLength(1)
    expect(primaryButtons[0]).toHaveAttribute("aria-label", "Play")

    expect(screen.getByTestId("playback-step-counter")).toHaveTextContent(
      "4/18",
    )
    expect(
      screen.getByRole("combobox", { name: "Playback speed" }),
    ).toHaveTextContent("1×")
  })

  it("enforces disabled states at start, completion (Replay), and unavailable trace", () => {
    const { rerender } = render(
      <AlgorithmPlaybackToolbar
        status="ready"
        currentStep={-1}
        totalSteps={12}
        speed={1}
        hasTrace
        supportsReverse
        onPlayPause={vi.fn()}
        onRestart={vi.fn()}
        onStepBackward={vi.fn()}
        onStepForward={vi.fn()}
        onSeek={vi.fn()}
        onChangeSpeed={vi.fn()}
      />,
    )

    expect(
      screen.getByRole("button", { name: "Restart execution" }),
    ).toBeDisabled()
    expect(screen.getByRole("button", { name: "Previous step" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Play" })).toBeEnabled()
    expect(screen.getByRole("button", { name: "Next step" })).toBeEnabled()

    // Completed state replaces Play with Replay and disables Next
    rerender(
      <AlgorithmPlaybackToolbar
        status="completed"
        currentStep={11}
        totalSteps={12}
        speed={1}
        hasTrace
        supportsReverse
        onPlayPause={vi.fn()}
        onRestart={vi.fn()}
        onStepBackward={vi.fn()}
        onStepForward={vi.fn()}
        onSeek={vi.fn()}
        onChangeSpeed={vi.fn()}
      />,
    )
    expect(screen.getByRole("button", { name: "Replay" })).toBeEnabled()
    expect(screen.getByRole("button", { name: "Next step" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Previous step" })).toBeEnabled()

    // Unavailable trace without canLazyStart disables playback & seeking
    rerender(
      <AlgorithmPlaybackToolbar
        status="idle"
        currentStep={-1}
        totalSteps={0}
        speed={1}
        hasTrace={false}
        supportsReverse
        onPlayPause={vi.fn()}
        onRestart={vi.fn()}
        onStepBackward={vi.fn()}
        onStepForward={vi.fn()}
        onSeek={vi.fn()}
        onChangeSpeed={vi.fn()}
      />,
    )
    expect(screen.getByRole("button", { name: "Play" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Next step" })).toBeDisabled()
    expect(
      screen.getByRole("slider", { name: "Execution timeline" }),
    ).toHaveAttribute("data-disabled")
  })

  it("exposes all 8 supported playback speeds cleanly", () => {
    const onChangeSpeed = vi.fn()
    render(
      <AlgorithmPlaybackToolbar
        status="paused"
        currentStep={1}
        totalSteps={10}
        speed={1}
        hasTrace
        onPlayPause={vi.fn()}
        onRestart={vi.fn()}
        onStepBackward={vi.fn()}
        onStepForward={vi.fn()}
        onSeek={vi.fn()}
        onChangeSpeed={onChangeSpeed}
      />,
    )

    fireEvent.click(screen.getByRole("combobox", { name: "Playback speed" }))
    for (const label of [
      "0.25×",
      "0.5×",
      "0.75×",
      "1×",
      "1.5×",
      "2×",
      "3×",
      "4×",
    ]) {
      expect(screen.getByRole("option", { name: label })).toBeInTheDocument()
    }
    fireEvent.click(screen.getByRole("option", { name: "2×" }))
    expect(onChangeSpeed).toHaveBeenCalledWith(2)
  })

  it("handles scoped keyboard shortcuts and ignores typing or slider/button events", () => {
    const onPlayPause = vi.fn()
    const onRestart = vi.fn()
    const onStepBackward = vi.fn()
    const onStepForward = vi.fn()
    const onSeek = vi.fn()
    const onJumpToStart = vi.fn()
    const onJumpToEnd = vi.fn()
    const onToggleFullscreen = vi.fn()
    const onExitFullscreen = vi.fn()

    render(
      <ScopedPlaybackHarness
        fullscreen
        onPlayPause={onPlayPause}
        onRestart={onRestart}
        onStepBackward={onStepBackward}
        onStepForward={onStepForward}
        onSeek={onSeek}
        onJumpToStart={onJumpToStart}
        onJumpToEnd={onJumpToEnd}
        onToggleFullscreen={onToggleFullscreen}
        onExitFullscreen={onExitFullscreen}
      />,
    )

    const scope = screen.getByTestId("playback-scope")
    fireEvent.keyDown(scope, { key: " " })
    fireEvent.keyDown(scope, { key: "ArrowLeft" })
    fireEvent.keyDown(scope, { key: "ArrowRight" })
    fireEvent.keyDown(scope, { key: "Home" })
    fireEvent.keyDown(scope, { key: "End" })
    fireEvent.keyDown(scope, { key: "r" })
    fireEvent.keyDown(scope, { key: "f" })
    fireEvent.keyDown(scope, { key: "Escape" })

    expect(onPlayPause).toHaveBeenCalledTimes(1)
    expect(onStepBackward).toHaveBeenCalledTimes(1)
    expect(onStepForward).toHaveBeenCalledTimes(1)
    expect(onJumpToStart).toHaveBeenCalledTimes(1)
    expect(onJumpToEnd).toHaveBeenCalledTimes(1)
    expect(onRestart).toHaveBeenCalledTimes(1)
    expect(onToggleFullscreen).toHaveBeenCalledTimes(1)
    expect(onExitFullscreen).toHaveBeenCalledTimes(1)

    // Typing inside input must NOT trigger shortcuts
    const textInput = screen.getByLabelText("Unrelated text input")
    fireEvent.keyDown(textInput, { key: "r" })
    fireEvent.keyDown(textInput, { key: "ArrowRight" })
    expect(onRestart).toHaveBeenCalledTimes(1)
    expect(onStepForward).toHaveBeenCalledTimes(1)

    // Arrow keys on Slider must NOT double-trigger toolbar step shortcuts
    const slider = screen.getByRole("slider", { name: "Execution timeline" })
    fireEvent.keyDown(slider, { key: "ArrowRight" })
    expect(onStepForward).toHaveBeenCalledTimes(1)
  })
})
