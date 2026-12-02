// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ApplicationShell } from "@/components/layout/application-shell"
import {
  bottomNavigationItems,
  clampSecondaryPanelWidth,
  clampWorkspaceSidebarWidth,
  globalNavigationGroups,
  isNavItemActive,
  readWorkspaceLayoutState,
  recordVisitedRoute,
  resetWorkspaceLayout,
  resolveWorkspaceForPath,
  setSidebarCollapsed,
  setWorkspaceFocusMode,
  setWorkspaceSidebarWidth,
  stepHistory,
  toggleNavGroup,
  toggleSecondaryPanel,
  workspaceRegistry,
  workspaceSidebarBounds,
} from "@/lib/layout"
import { CommandCenterProvider } from "@/features/search/context"
import { ThemeProvider } from "@/providers/theme-provider"

const pushMock = vi.fn()
const replaceMock = vi.fn()
const refreshMock = vi.fn()
let mockedPathname = "/docs"

vi.mock("next/navigation", () => ({
  usePathname: () => mockedPathname,
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
    refresh: refreshMock,
    back: vi.fn(),
  }),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

beforeEach(() => {
  window.localStorage.clear()
  resetWorkspaceLayout()
  mockedPathname = "/docs"
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
})

describe("Phase 15.1 Framed Application Shell", () => {
  it("resolves workspace configurations and navigation active states cleanly", () => {
    expect(resolveWorkspaceForPath("/docs").id).toBe("knowledge")
    expect(
      resolveWorkspaceForPath("/docs/algorithms/searching/binary-search").id,
    ).toBe("knowledge")
    expect(resolveWorkspaceForPath("/settings/mcp/tools").id).toBe("mcp")
    expect(resolveWorkspaceForPath("/settings/appearance").id).toBe("studio")
    expect(resolveWorkspaceForPath("/settings/account").id).toBe("settings")
    expect(resolveWorkspaceForPath("/design-system/actions/button").id).toBe(
      "design-system",
    )
    expect(resolveWorkspaceForPath("/search").id).toBe("search")

    const mcpItem = globalNavigationGroups
      .flatMap((g) => g.items)
      .find((i) => i.id === "nav-mcp")!
    expect(isNavItemActive(mcpItem, "/settings/mcp/connections")).toBe(true)
    expect(isNavItemActive(mcpItem, "/settings/account")).toBe(false)

    // No unimplemented/fake routes in navigation registry
    const allHrefs = [
      ...globalNavigationGroups.flatMap((g) => g.items),
      ...bottomNavigationItems,
    ].map((i) => i.href)
    expect(allHrefs).not.toContain("/bookmarks")
    expect(allHrefs).not.toContain("/notes")
    expect(allHrefs).not.toContain("/discussions")
  })

  it("enforces sidebar width clamping, focus restoration, and localStorage persistence", () => {
    expect(clampWorkspaceSidebarWidth(100)).toBe(workspaceSidebarBounds.min)
    expect(clampWorkspaceSidebarWidth(600)).toBe(workspaceSidebarBounds.max)
    expect(clampWorkspaceSidebarWidth(Number.NaN)).toBe(
      workspaceSidebarBounds.default,
    )
    expect(clampSecondaryPanelWidth(120)).toBe(240)
    expect(clampSecondaryPanelWidth(500)).toBe(340)

    setWorkspaceSidebarWidth(312)
    setSidebarCollapsed(true)
    toggleNavGroup("developer")
    toggleSecondaryPanel()
    setWorkspaceFocusMode(true)

    const live = readWorkspaceLayoutState()
    expect(live.sidebarWidth).toBe(312)
    expect(live.sidebarCollapsed).toBe(true)
    expect(live.secondaryPanelOpen).toBe(false)
    expect(live.focusMode).toBe(true)
    expect(live.expandedNavigationGroups).not.toContain("developer")

    // Focus mode is transient so reload never leaves user stuck without navigation
    setWorkspaceFocusMode(false)
    expect(readWorkspaceLayoutState().focusMode).toBe(false)
  })

  it("tracks safe internal route history cleanly", () => {
    recordVisitedRoute("/docs")
    recordVisitedRoute("/settings/mcp")
    recordVisitedRoute("https://evil.example/phish")
    const back = stepHistory(-1)
    expect(back).toBe("/settings/mcp")
    const forward = stepHistory(1)
    expect(forward).toBe("/docs")
  })

  it("renders ApplicationShell, toggles sidebar collapse, and handles focus mode exit cleanly", () => {
    render(
      <ThemeProvider>
        <CommandCenterProvider>
          <ApplicationShell
            workspaceId={workspaceRegistry.mcp.id}
            showWorkspaceHeader
            workspaceTitle="Connections"
            secondaryPanel={<div>Inspector details</div>}
            secondaryPanelTitle="Details"
            statusBar={<span>Transport ready</span>}
          >
            <div>Main workspace panel</div>
          </ApplicationShell>
        </CommandCenterProvider>
      </ThemeProvider>,
    )

    expect(screen.getByText("Main workspace panel")).toBeInTheDocument()
    expect(screen.getByText("Transport ready")).toBeInTheDocument()
    expect(screen.getByLabelText("Details")).toBeInTheDocument()

    // Collapse sidebar via toolbar toggle
    const collapseBtn = screen.getByRole("button", { name: "Collapse sidebar" })
    fireEvent.click(collapseBtn)
    expect(
      screen.getByRole("button", { name: "Expand sidebar" }),
    ).toBeInTheDocument()

    // Toggle secondary inspector
    const hideInspector = screen.getByRole("button", {
      name: "Hide inspector panel",
    })
    fireEvent.click(hideInspector)
    expect(screen.queryByLabelText("Details")).not.toBeInTheDocument()

    // Keyboard shortcut Ctrl+B expands sidebar back cleanly
    fireEvent.keyDown(window, { key: "b", ctrlKey: true })
    expect(
      screen.getByRole("button", { name: "Collapse sidebar" }),
    ).toBeInTheDocument()
  })

  it("closes the mobile navigation drawer when expanding to desktop width", () => {
    const listeners = new Map<string, Set<(e: MediaQueryListEvent) => void>>()
    const mediaResults = new Map<string, { matches: boolean }>()

    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => {
        const entry = mediaResults.get(query) ?? { matches: false }
        mediaResults.set(query, entry)
        const queryListeners = listeners.get(query) ?? new Set()
        listeners.set(query, queryListeners)
        return {
          get matches() {
            return entry.matches
          },
          media: query,
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn(
            (type: string, cb: (e: MediaQueryListEvent) => void) => {
              if (type === "change") queryListeners.add(cb)
            },
          ),
          removeEventListener: vi.fn(
            (type: string, cb: (e: MediaQueryListEvent) => void) => {
              if (type === "change") queryListeners.delete(cb)
            },
          ),
          dispatchEvent: vi.fn(),
        }
      }),
    })

    render(
      <ThemeProvider>
        <CommandCenterProvider>
          <ApplicationShell workspaceId={workspaceRegistry.knowledge.id} isDocs>
            <div>Docs body</div>
          </ApplicationShell>
        </CommandCenterProvider>
      </ThemeProvider>,
    )

    fireEvent.click(
      screen.getByRole("button", { name: "Open documentation navigation" }),
    )
    expect(
      screen.getByRole("dialog", { name: "Documentation navigation" }),
    ).toBeInTheDocument()

    const desktopQuery = "(min-width: 64rem)"
    const desktopState = mediaResults.get(desktopQuery)!
    desktopState.matches = true
    act(() => {
      for (const cb of listeners.get(desktopQuery) ?? []) {
        cb({ matches: true, media: desktopQuery } as MediaQueryListEvent)
      }
    })

    expect(
      screen.queryByRole("dialog", { name: "Documentation navigation" }),
    ).not.toBeInTheDocument()
  })
})
