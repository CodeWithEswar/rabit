"use client"

import {
  applyThemePatch,
  buildProposalAnalysis,
  preset,
  type ThemeChangeProposal,
} from "@rabit/theme"
import {
  Button,
  SettingsCard,
  SettingsCardContent,
  SettingsCardHeader,
} from "@rabit/ui"
import { useMemo, useState } from "react"
import type { ThemeMcpOverviewPayload } from "./contracts"
import { ThemeStudioMcpPanel } from "./mcp-studio-panel"
import { ThemeProposalReviewDialog } from "./proposal-review-dialog"

export function ThemeMcpFixtureShowcase() {
  const [section, setSection] = useState<"mcp" | "proposals" | "revisions">(
    "proposals",
  )
  const [fixtureProposalOpen, setFixtureProposalOpen] = useState(false)
  const [fixtureVariant, setFixtureVariant] = useState<
    "valid" | "contrast_fail" | "conflict"
  >("valid")

  const baseTheme = useMemo(() => preset("rabit-black")!, [])

  const fixturePayload = useMemo<ThemeMcpOverviewPayload>(() => {
    const monochromeTheme = applyThemePatch(baseTheme, {
      name: "Linear Graphite",
      "colors.background": "#0B0C0E",
      "colors.sidebarBackground": "#111216",
      "colors.surface": "#16181D",
      "colors.primary": "#F4F5F8",
      "surfaces.radius": 10,
      "surfaces.depth": 0.72,
    })
    const validAnalysis = buildProposalAnalysis(baseTheme, monochromeTheme)

    const lowContrastTheme = applyThemePatch(baseTheme, {
      name: "Muted Gray Draft",
      "colors.background": "#121316",
      "colors.foreground": "#2A2D34",
    })
    const contrastAnalysis = buildProposalAnalysis(baseTheme, lowContrastTheme)

    const validProposal: ThemeChangeProposal = {
      id: "fixture-proposal-valid",
      userId: "fixture-user",
      grantId: "fixture-grant",
      clientId: "claude-desktop",
      clientName: "Claude Desktop",
      targetThemeId: null,
      operation: "update_theme_tokens",
      baseRevision: 4,
      changes: validAnalysis.changes,
      candidateConfiguration: monochromeTheme,
      candidatePreferences: null,
      changeDigest: "f".repeat(64),
      validation: validAnalysis.validation,
      status: "pending",
      createdAt: "2026-11-30T10:00:00.000Z",
      expiresAt: "2099-11-30T12:00:00.000Z",
    }

    const contrastProposal: ThemeChangeProposal = {
      ...validProposal,
      id: "fixture-proposal-contrast",
      clientId: "cursor-ide",
      clientName: "Cursor",
      operation: "create_theme",
      changes: contrastAnalysis.changes,
      candidateConfiguration: lowContrastTheme,
      validation: contrastAnalysis.validation,
      status: "pending",
    }

    const conflictedProposal: ThemeChangeProposal = {
      ...validProposal,
      id: "fixture-proposal-conflict",
      baseRevision: 2,
      status: "conflicted",
    }

    return {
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
          grantId: "fixture-grant",
          clientId: "claude-desktop",
          clientName: "Claude Desktop",
          grantedScopes: [
            "docs:read",
            "themes:read",
            "themes:write",
            "appearance:read",
          ],
          lastUsedAt: "2026-11-30T10:05:00.000Z",
          policyMode: "review_required",
          allowThemeCreation: true,
          allowFontChanges: true,
          allowWorkspaceChanges: true,
          allowDelete: false,
          pendingCount: 2,
        },
      ],
      proposals: [validProposal, contrastProposal, conflictedProposal],
      revisions: [
        {
          id: "rev-4",
          userId: "fixture-user",
          themeId: null,
          targetKey: "builtin:rabit-black",
          revision: 4,
          parentRevision: 3,
          configuration: monochromeTheme,
          changeSummary: "Applied Linear Graphite palette via Claude Desktop",
          source: "mcp_client",
          connectionId: "fixture-grant",
          createdAt: "2026-11-30T09:50:00.000Z",
        },
        {
          id: "rev-3",
          userId: "fixture-user",
          themeId: null,
          targetKey: "builtin:rabit-black",
          revision: 3,
          parentRevision: 2,
          configuration: baseTheme,
          changeSummary: "Manual save in Theme Studio",
          source: "manual_editor",
          connectionId: null,
          createdAt: "2026-11-30T09:20:00.000Z",
        },
      ],
      totalRevisions: 2,
      pendingCount: 2,
    }
  }, [baseTheme])

  const activeFixtureProposal =
    fixtureVariant === "contrast_fail"
      ? fixturePayload.proposals[1]!
      : fixtureVariant === "conflict"
        ? fixturePayload.proposals[2]!
        : fixturePayload.proposals[0]!

  return (
    <SettingsCard>
      <SettingsCardHeader
        icon="terminal"
        title="Theme Studio MCP Fixture"
        description="Deterministic review dialog, WCAG warnings, revision conflict, and policy fixtures."
        action={
          <div className="foundation-inline">
            <Button
              size="xs"
              variant={section === "mcp" ? "secondary" : "ghost"}
              onClick={() => setSection("mcp")}
            >
              MCP Studio
            </Button>
            <Button
              size="xs"
              variant={section === "proposals" ? "secondary" : "ghost"}
              onClick={() => setSection("proposals")}
            >
              Proposals
            </Button>
            <Button
              size="xs"
              variant={section === "revisions" ? "secondary" : "ghost"}
              onClick={() => setSection("revisions")}
            >
              Revisions
            </Button>
          </div>
        }
      />
      <SettingsCardContent>
        <div className="foundation-inline" style={{ marginBottom: "0.75rem" }}>
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              setFixtureVariant("valid")
              setFixtureProposalOpen(true)
            }}
          >
            Open proposal review fixture
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setFixtureVariant("contrast_fail")
              setFixtureProposalOpen(true)
            }}
          >
            Open contrast warning fixture
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setFixtureVariant("conflict")
              setFixtureProposalOpen(true)
            }}
          >
            Open revision conflict fixture
          </Button>
        </div>

        <ThemeStudioMcpPanel
          section={section}
          onSelectSection={setSection}
          activeTheme={baseTheme}
          initialData={fixturePayload}
          disableLiveFetch
        />

        <ThemeProposalReviewDialog
          open={fixtureProposalOpen}
          onOpenChange={setFixtureProposalOpen}
          proposal={activeFixtureProposal}
          beforeTheme={baseTheme}
          onApprove={() => setFixtureProposalOpen(false)}
          onReject={() => setFixtureProposalOpen(false)}
        />
      </SettingsCardContent>
    </SettingsCard>
  )
}
