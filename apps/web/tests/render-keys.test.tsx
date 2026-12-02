// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import { ArrayBarRenderer } from "@/features/algorithms/components/renderers/array-bar-renderer"
import { ArrayCellRenderer } from "@/features/algorithms/components/renderers/array-cell-renderer"
import { LevelOverviewRenderer } from "@/features/algorithms/merge-sort/components/level-overview"
import {
  applyUniversalEvent,
  generateExecutionTrace,
  mergeSortAlgorithm,
} from "@rabit/algorithm-engine"
import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

describe("Renderer unique element keys across out-of-place write-backs", () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it("renders every step of Merge Sort across ArrayBarRenderer, ArrayCellRenderer, and LevelOverviewRenderer with zero duplicate-key errors", () => {
    const traceResult = generateExecutionTrace(
      mergeSortAlgorithm,
      mergeSortAlgorithm.defaultInput,
      { variant: mergeSortAlgorithm.defaultVariant, seed: 1337 },
    )
    expect(traceResult.ok).toBe(true)
    if (!traceResult.ok) return

    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    let state = traceResult.trace.initialState
    for (const evt of traceResult.trace.events) {
      state = applyUniversalEvent(state, evt)
      if (evt.type === "element.write") {
        const view = render(
          <>
            <ArrayBarRenderer state={state} />
            <ArrayCellRenderer state={state} />
            <LevelOverviewRenderer state={state} />
          </>,
        )
        view.unmount()
      }
    }

    const dupKeyErrors = consoleErrorSpy.mock.calls.filter((args) =>
      args.some((arg) => String(arg).includes("same key")),
    )
    expect(dupKeyErrors).toEqual([])
  })
})
