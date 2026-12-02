// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { TooltipProvider } from "@rabit/ui"
import {
  applyThemePatch,
  buildProposalAnalysis,
  preset,
  type ThemeChangeProposal,
  type ThemeRevisionRecord,
} from "@rabit/theme"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ThemeStudioMcpPanel } from "@/features/theme-studio/mcp/mcp-studio-panel"
import { ThemeProposalReviewDialog } from "@/features/theme-studio/mcp/proposal-review-dialog"
import { ThemeRevisionHistoryPanel } from "@/features/theme-studio/mcp/revision-history-panel"

vi.mock("@/hooks/use-appearance", () => ({
  useAppearance: () => ({
    preference: "dark",
    resolved: "dark",
    setPreference: vi.fn(),
  }),
}))

afterEach(() => {
  cleanup()
})

function buildSampleProposal(
  overrides: Partial<ThemeChangeProposal> = {},
): ThemeChangeProposal {
  const base = preset("rabit-black")!
  const candidate = applyThemePatch(base, {
    name: "Linear Graphite",
    "colors.background": "#0B0C0E",
    "surfaces.radius": 12,
  })
  const analysis = buildProposalAnalysis(base, candidate)
  return {
    id: "prop-ui-1",
    userId: "user-1",
    grantId: "grant-1",
    clientId: "claude-desktop",
    clientName: "Claude Desktop",
    targetThemeId: null,
    operation: "update_theme_tokens",
    baseRevision: 4,
    changes: analysis.changes,
    candidateConfiguration: candidate,
    candidatePreferences: null,
    changeDigest: "a".repeat(64),
    validation: analysis.validation,
    status: "pending",
    createdAt: "2026-11-30T10:00:00.000Z",
    expiresAt: "2099-11-30T12:00:00.000Z",
    ...overrides,
  }
}

describe("Phase 16 Theme Studio MCP UI & Review Dialog", () => {
  it("renders proposal semantic diffs, WCAG report, and triggers approve/reject actions", async () => {
    const base = preset("rabit-black")!
    const proposal = buildSampleProposal()
    const onApprove = vi.fn()
    const onReject = vi.fn()

    render(
      <TooltipProvider>
        <ThemeProposalReviewDialog
          open
          onOpenChange={vi.fn()}
          proposal={proposal}
          beforeTheme={base}
          onApprove={onApprove}
          onReject={onReject}
        />
      </TooltipProvider>,
    )

    expect(screen.getByText(/Review update theme tokens/i)).toBeInTheDocument()
    expect(screen.getAllByText(/Linear Graphite/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText("colors.background").length).toBeGreaterThan(0)
    expect(screen.getByText("surfaces.radius")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /Approve and apply/i }))
    await waitFor(() => expect(onApprove).toHaveBeenCalledWith(proposal))

    fireEvent.click(screen.getByRole("button", { name: /^Reject$/i }))
    await waitFor(() => expect(onReject).toHaveBeenCalledWith(proposal))
  })

  it("displays contrast failure warnings and conflict alerts cleanly", () => {
    const base = preset("rabit-black")!
    const broken = applyThemePatch(base, {
      "colors.background": "#111214",
      "colors.foreground": "#1D1F24",
    })
    const analysis = buildProposalAnalysis(base, broken)
    const proposal = buildSampleProposal({
      status: "conflicted",
      candidateConfiguration: broken,
      changes: analysis.changes,
      validation: analysis.validation,
    })

    render(
      <TooltipProvider>
        <ThemeProposalReviewDialog
          open
          onOpenChange={vi.fn()}
          proposal={proposal}
          beforeTheme={base}
        />
      </TooltipProvider>,
    )

    expect(
      screen.getByText(/targets revision #4, which has since changed/i),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/below WCAG AA minimum contrast/i),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /Approve and apply/i }),
    ).not.toBeInTheDocument()
  })

  it("renders revision history table, filters sources, and confirms restore", async () => {
    const base = preset("rabit-black")!
    const revisions: ThemeRevisionRecord[] = [
      {
        id: "rev-2",
        userId: "user-1",
        themeId: null,
        targetKey: "builtin:rabit-black",
        revision: 2,
        parentRevision: 1,
        configuration: base,
        changeSummary: "MCP contrast polish",
        source: "mcp_client",
        connectionId: "grant-1",
        createdAt: "2026-11-30T10:15:00.000Z",
      },
      {
        id: "rev-1",
        userId: "user-1",
        themeId: null,
        targetKey: "builtin:rabit-black",
        revision: 1,
        parentRevision: null,
        configuration: base,
        changeSummary: "Manual Theme Studio save",
        source: "manual_editor",
        connectionId: null,
        createdAt: "2026-11-30T10:00:00.000Z",
      },
    ]
    const onRestore = vi.fn()

    render(
      <TooltipProvider>
        <ThemeRevisionHistoryPanel
          revisions={revisions}
          activeTheme={base}
          onRestore={onRestore}
        />
      </TooltipProvider>,
    )

    expect(screen.getByText("MCP contrast polish")).toBeInTheDocument()
    expect(screen.getByText("Manual Theme Studio save")).toBeInTheDocument()

    const restoreButtons = screen.getAllByRole("button", { name: /^Restore$/i })
    fireEvent.click(restoreButtons[0]!)
    expect(screen.getByText(/Restore revision #2\?/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: /Restore appearance/i }))
    await waitFor(() => expect(onRestore).toHaveBeenCalledWith(revisions[0]))
  })

  it("renders ThemeStudioMcpPanel metrics, policies, and natural-language prompt examples", () => {
    const base = preset("rabit-black")!
    const queryClient = new QueryClient()
    render(
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <ThemeStudioMcpPanel
            section="mcp"
            activeTheme={base}
            disableLiveFetch
            initialData={{
              activePreferences: {
                appearanceMode: "dark",
                activeCustomThemeId: null,
                builtinThemeKey: "rabit-black",
                systemLightThemeKey: "rabit-white",
                systemDarkThemeKey: "rabit-black",
                interfaceFontKey: "geist",
                readingFontKey: "geist",
                codeFontKey: "geist-mono",
                density: "comfortable",
                revision: 4,
              },
              customThemes: [],
              connections: [
                {
                  grantId: "g1",
                  clientId: "claude-desktop",
                  clientName: "Claude Desktop",
                  grantedScopes: ["themes:read", "themes:write"],
                  lastUsedAt: null,
                  policyMode: "review_required",
                  allowThemeCreation: true,
                  allowFontChanges: true,
                  allowWorkspaceChanges: true,
                  allowDelete: false,
                  pendingCount: 1,
                },
              ],
              proposals: [],
              revisions: [],
              totalRevisions: 2,
              pendingCount: 1,
            }}
          />
        </TooltipProvider>
      </QueryClientProvider>,
    )

    expect(screen.getByText("Claude Desktop")).toBeInTheDocument()
    expect(
      screen.getByText(/Create a monochrome theme inspired by Linear\./i),
    ).toBeInTheDocument()
  })
})
