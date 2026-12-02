"use client"

import type { VerificationChallenge } from "@rabit/auth"
import { copyText } from "@rabit/foundation/browser"
import type {
  AppearancePolicyMode,
  RabitTheme,
  ThemeChangeProposal,
  ThemeRevisionRecord,
} from "@rabit/theme"
import {
  Badge,
  Button,
  HelpTooltip,
  SelectField,
  SettingsCard,
  SettingsCardContent,
  SettingsCardHeader,
  SettingsRow,
  Surface,
  Switch,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import Link from "next/link"
import { useMemo, useState } from "react"
import {
  broadcastAppearanceRevision,
  fetchAndReconcileCloudAppearance,
  useAppearanceSyncStore,
} from "@/features/identity/appearance-sync"
import { useIdentityVerificationDialog } from "@/features/identity/components/identity-verification"
import type { MfaFactorSummary } from "@/features/identity/types"
import { useAppearance } from "@/hooks/use-appearance"
import {
  POLICY_MODE_LABELS,
  PROPOSAL_STATUS_META,
  type ProposalStatusFilter,
  type ThemeMcpConnectionEntry,
  type ThemeMcpOverviewPayload,
} from "./contracts"
import { ThemeProposalReviewDialog } from "./proposal-review-dialog"
import { ThemeRevisionHistoryPanel } from "./revision-history-panel"
import "./mcp.css"

const PROMPT_EXAMPLES = [
  "Create a monochrome theme inspired by Linear.",
  "Make my documentation typography more comfortable for reading.",
  "Change my sidebar to graphite and increase the surface depth.",
  "Create an OLED black theme with JetBrains Mono.",
  "Check my current theme for accessibility issues.",
  "Undo the last appearance change.",
] as const

export function ThemeStudioMcpPanel({
  section,
  onSelectSection,
  activeTheme,
  initialData = null,
  disableLiveFetch = false,
}: {
  section: "mcp" | "proposals" | "revisions"
  onSelectSection?: (next: "mcp" | "proposals" | "revisions") => void
  activeTheme: RabitTheme
  initialData?: ThemeMcpOverviewPayload | null
  disableLiveFetch?: boolean
}) {
  const queryClient = useQueryClient()
  const { setPreference } = useAppearance()
  const syncStatus = useAppearanceSyncStore((s) => s.status)

  const [statusFilter, setStatusFilter] = useState<ProposalStatusFilter>("all")
  const [selectedProposal, setSelectedProposal] =
    useState<ThemeChangeProposal | null>(null)
  const [approvingId, setApprovingId] = useState<string | null>(null)
  const [rejectingId, setRejectingId] = useState<string | null>(null)
  const [restoringId, setRestoringId] = useState<string | null>(null)
  const [savingPolicyClient, setSavingPolicyClient] = useState<string | null>(
    null,
  )
  const [actionError, setActionError] = useState<string | null>(null)
  const [factors, setFactors] = useState<MfaFactorSummary[]>([])

  const { openVerification, dialog: verificationDialog } =
    useIdentityVerificationDialog(factors)

  const { data, isLoading, error, refetch } = useQuery<ThemeMcpOverviewPayload>(
    {
      queryKey: ["theme-studio-mcp-overview"],
      initialData: initialData ?? undefined,
      enabled: !disableLiveFetch,
      retry: false,
      queryFn: async () => {
        const res = await fetch("/api/theme-studio/mcp/overview", {
          cache: "no-store",
        })
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as {
            error?: { message?: string; code?: string }
          } | null
          const err = new Error(
            body?.error?.message ??
              "Sign in with MFA to manage MCP appearance policies.",
          )
          ;(err as { status?: number }).status = res.status
          throw err
        }
        return (await res.json()) as ThemeMcpOverviewPayload
      },
    },
  )

  async function ensureFactorsAndVerify(options: {
    challenge: VerificationChallenge
    resourceKey: string
    reauthNextPath: string
    onVerified: () => Promise<void>
  }) {
    let loadedFactors = factors
    if (!loadedFactors.length && !disableLiveFetch) {
      const res = await fetch("/api/identity/security/factors", {
        cache: "no-store",
      }).catch(() => null)
      if (res?.ok) {
        const json = (await res.json().catch(() => null)) as {
          factors?: MfaFactorSummary[]
        } | null
        if (Array.isArray(json?.factors)) {
          loadedFactors = json.factors
          setFactors(json.factors)
        }
      }
    }
    openVerification({
      ...options.challenge,
      resourceKey: options.resourceKey,
      reauthNextPath: options.reauthNextPath,
      onVerified: options.onVerified,
    })
  }

  async function saveConnectionPolicy(entry: ThemeMcpConnectionEntry) {
    setSavingPolicyClient(entry.clientId)
    setActionError(null)
    try {
      const res = await fetch("/api/theme-studio/mcp/policies", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: entry.clientId,
          policyMode: entry.policyMode,
          allowThemeCreation: entry.allowThemeCreation,
          allowFontChanges: entry.allowFontChanges,
          allowWorkspaceChanges: entry.allowWorkspaceChanges,
          allowDelete: entry.allowDelete,
        }),
      })
      if (res.status === 428) {
        const body = (await res.json().catch(() => null)) as {
          verificationRequired?: VerificationChallenge
        } | null
        if (body?.verificationRequired) {
          await ensureFactorsAndVerify({
            challenge: body.verificationRequired,
            resourceKey: `theme-mcp:policy:${entry.clientId}`,
            reauthNextPath: "/settings/appearance/mcp",
            onVerified: async () => {
              await saveConnectionPolicy(entry)
            },
          })
          return
        }
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string }
        } | null
        toast.error(body?.error?.message ?? "Unable to update policy.")
        return
      }
      toast.success(`Updated appearance policy for ${entry.clientName}`)
      await queryClient.invalidateQueries({
        queryKey: ["theme-studio-mcp-overview"],
      })
    } finally {
      setSavingPolicyClient(null)
    }
  }

  async function handleApproveProposal(proposal: ThemeChangeProposal) {
    setApprovingId(proposal.id)
    setActionError(null)
    try {
      if (disableLiveFetch) {
        toast.success(
          `Preview fixture: approved "${proposal.candidateConfiguration.name}"`,
        )
        setSelectedProposal(null)
        return
      }
      const res = await fetch(
        `/api/theme-studio/mcp/proposals/${encodeURIComponent(proposal.id)}/approve`,
        { method: "POST" },
      )
      if (res.status === 428) {
        const body = (await res.json().catch(() => null)) as {
          verificationRequired?: VerificationChallenge
        } | null
        if (body?.verificationRequired) {
          await ensureFactorsAndVerify({
            challenge: body.verificationRequired,
            resourceKey: `theme-mcp:proposal:${proposal.id}:delete`,
            reauthNextPath: "/settings/appearance/proposals",
            onVerified: async () => {
              await handleApproveProposal(proposal)
            },
          })
          return
        }
      }
      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string }
        newRevision?: number
      } | null
      if (!res.ok) {
        setActionError(body?.error?.message ?? "Proposal could not be applied.")
        return
      }
      toast.success(
        `Applied changes from ${proposal.clientName || proposal.clientId}`,
      )
      setSelectedProposal(null)
      if (typeof body?.newRevision === "number") {
        broadcastAppearanceRevision(body.newRevision)
      }
      await Promise.all([
        fetchAndReconcileCloudAppearance({ setPreference, forceApply: true }),
        queryClient.invalidateQueries({
          queryKey: ["theme-studio-mcp-overview"],
        }),
      ])
    } finally {
      setApprovingId(null)
    }
  }

  async function handleRejectProposal(proposal: ThemeChangeProposal) {
    setRejectingId(proposal.id)
    setActionError(null)
    try {
      if (disableLiveFetch) {
        toast.info("Preview fixture: proposal rejected")
        setSelectedProposal(null)
        return
      }
      const res = await fetch(
        `/api/theme-studio/mcp/proposals/${encodeURIComponent(proposal.id)}/reject`,
        { method: "POST" },
      )
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string }
        } | null
        setActionError(body?.error?.message ?? "Unable to reject proposal.")
        return
      }
      toast.success("Proposal rejected")
      setSelectedProposal(null)
      await queryClient.invalidateQueries({
        queryKey: ["theme-studio-mcp-overview"],
      })
    } finally {
      setRejectingId(null)
    }
  }

  async function handleRestoreRevision(revision: ThemeRevisionRecord) {
    setRestoringId(revision.id)
    try {
      if (disableLiveFetch) {
        toast.success(
          `Preview fixture: restored revision #${revision.revision}`,
        )
        return
      }
      const res = await fetch(
        `/api/theme-studio/mcp/revisions/${encodeURIComponent(revision.id)}/restore`,
        { method: "POST" },
      )
      const body = (await res.json().catch(() => null)) as {
        error?: { message?: string }
        newRevision?: number
      } | null
      if (!res.ok) {
        toast.error(body?.error?.message ?? "Failed to restore revision.")
        return
      }
      toast.success(`Restored revision #${revision.revision}`)
      if (typeof body?.newRevision === "number") {
        broadcastAppearanceRevision(body.newRevision)
      }
      await Promise.all([
        fetchAndReconcileCloudAppearance({ setPreference, forceApply: true }),
        queryClient.invalidateQueries({
          queryKey: ["theme-studio-mcp-overview"],
        }),
      ])
    } finally {
      setRestoringId(null)
    }
  }

  const filteredProposals = useMemo(() => {
    const list = data?.proposals ?? []
    if (statusFilter === "all") return list
    return list.filter((p) => p.status === statusFilter)
  }, [data?.proposals, statusFilter])

  const authStatus = (error as { status?: number } | null)?.status
  if (!isLoading && error) {
    return (
      <SettingsCard>
        <SettingsCardHeader
          icon={<Icon name="shield" size={18} />}
          title="Theme Studio MCP"
          description="Connect ChatGPT, Claude, Cursor, or Antigravity via OAuth 2.1 with AAL2 verification."
        />
        <SettingsCardContent>
          <Surface variant="inset" className="studio-mcp-empty">
            <p>
              {authStatus === 401 || authStatus === 403
                ? "Sign in and complete two-factor authentication to inspect connected MCP clients, pending appearance proposals, and revision history."
                : error instanceof Error
                  ? error.message
                  : "Unable to load Theme Studio MCP status."}
            </p>
            <div className="studio-mcp-empty-actions">
              <Button asChild size="sm" variant="primary">
                <Link href="/settings/mcp">Open MCP Console</Link>
              </Button>
              <Button size="sm" variant="ghost" onClick={() => void refetch()}>
                Retry
              </Button>
            </div>
          </Surface>
        </SettingsCardContent>
      </SettingsCard>
    )
  }

  const overview = data ?? {
    activePreferences: null,
    customThemes: [],
    connections: [],
    proposals: [],
    revisions: [],
    totalRevisions: 0,
    pendingCount: 0,
  }

  return (
    <div className="studio-mcp-stack">
      {verificationDialog}

      <ThemeProposalReviewDialog
        open={Boolean(selectedProposal)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedProposal(null)
            setActionError(null)
          }
        }}
        proposal={selectedProposal}
        beforeTheme={activeTheme}
        approving={Boolean(approvingId)}
        rejecting={Boolean(rejectingId)}
        actionError={actionError}
        onApprove={handleApproveProposal}
        onReject={handleRejectProposal}
      />

      {section === "mcp" && (
        <>
          <div className="studio-mcp-metrics">
            <Surface variant="raised" className="studio-mcp-metric-card">
              <span className="studio-mcp-metric-label">
                Active theme revision
              </span>
              <strong>#{overview.activePreferences?.revision ?? 1}</strong>
              <span className="studio-muted">{activeTheme.name}</span>
            </Surface>
            <Surface variant="raised" className="studio-mcp-metric-card">
              <span className="studio-mcp-metric-label">Cloud sync</span>
              <strong>
                {syncStatus === "subscribed"
                  ? "Realtime live"
                  : syncStatus === "external_conflict"
                    ? "Draft protected"
                    : "Cloud ready"}
              </strong>
              <span className="studio-muted">AAL2 + cross-tab synced</span>
            </Surface>
            <Surface variant="raised" className="studio-mcp-metric-card">
              <span className="studio-mcp-metric-label">Pending proposals</span>
              <strong>{overview.pendingCount}</strong>
              {onSelectSection ? (
                <button
                  type="button"
                  className="studio-mcp-inline-link"
                  onClick={() => onSelectSection("proposals")}
                >
                  Open review queue
                </button>
              ) : (
                <Link
                  href="/settings/appearance/proposals"
                  className="studio-mcp-inline-link"
                >
                  Open review queue
                </Link>
              )}
            </Surface>
            <Surface variant="raised" className="studio-mcp-metric-card">
              <span className="studio-mcp-metric-label">Saved revisions</span>
              <strong>{overview.totalRevisions}</strong>
              {onSelectSection ? (
                <button
                  type="button"
                  className="studio-mcp-inline-link"
                  onClick={() => onSelectSection("revisions")}
                >
                  Browse history
                </button>
              ) : (
                <Link
                  href="/settings/appearance/revisions"
                  className="studio-mcp-inline-link"
                >
                  Browse history
                </Link>
              )}
            </Surface>
          </div>

          <SettingsCard>
            <SettingsCardHeader
              icon={<Icon name="terminal" size={18} />}
              title="Connected MCP clients & approval policies"
              description="Control whether each authorized AI assistant proposes changes for review or can apply low-risk WCAG-passing updates."
              action={
                <Button asChild size="xs" variant="ghost">
                  <Link href="/settings/mcp">Manage OAuth grants</Link>
                </Button>
              }
            />
            <SettingsCardContent>
              {overview.connections.length === 0 ? (
                <Surface variant="inset" className="studio-mcp-empty">
                  <p>
                    No external MCP clients are connected to this account yet.
                    Connect ChatGPT, Claude, Cursor, or Antigravity from the MCP
                    Console using OAuth 2.1.
                  </p>
                  <Button asChild size="sm" variant="secondary">
                    <Link href="/settings/mcp">Set up an MCP client</Link>
                  </Button>
                </Surface>
              ) : (
                <div className="studio-mcp-connections">
                  {overview.connections.map((entry) => {
                    const policyMeta = POLICY_MODE_LABELS[entry.policyMode]
                    const busy = savingPolicyClient === entry.clientId
                    return (
                      <Surface
                        key={entry.clientId}
                        variant="inset"
                        className="studio-mcp-connection-card"
                      >
                        <div className="studio-mcp-connection-top">
                          <div>
                            <div className="studio-mcp-connection-title">
                              <strong>{entry.clientName}</strong>
                              <Badge tone={policyMeta.badgeTone}>
                                {policyMeta.label}
                              </Badge>
                              {entry.pendingCount > 0 && (
                                <Badge tone="warning">
                                  {entry.pendingCount} pending
                                </Badge>
                              )}
                            </div>
                            <p className="studio-muted">
                              Scopes:{" "}
                              {entry.grantedScopes.length
                                ? entry.grantedScopes.join(", ")
                                : "None granted"}
                            </p>
                          </div>

                          <SelectField
                            label={`Approval policy for ${entry.clientName}`}
                            size="sm"
                            value={entry.policyMode}
                            disabled={busy}
                            onValueChange={(nextMode) =>
                              void saveConnectionPolicy({
                                ...entry,
                                policyMode: nextMode as AppearancePolicyMode,
                              })
                            }
                            options={[
                              { value: "read_only", label: "Read-only" },
                              { value: "preview_only", label: "Preview-only" },
                              {
                                value: "review_required",
                                label: "Review required",
                              },
                              {
                                value: "auto_low_risk",
                                label: "Auto-apply low risk",
                              },
                            ]}
                          />
                        </div>

                        <div className="studio-mcp-policy-switches">
                          <SettingsRow
                            label={
                              <span className="studio-mcp-label-help">
                                Theme creation &amp; duplication
                                <HelpTooltip
                                  title="Theme creation"
                                  description="Allows this AI client to propose creating or duplicating custom themes."
                                />
                              </span>
                            }
                            control={
                              <Switch
                                aria-label={`Allow theme creation for ${entry.clientName}`}
                                checked={entry.allowThemeCreation}
                                disabled={busy}
                                onCheckedChange={(checked) =>
                                  void saveConnectionPolicy({
                                    ...entry,
                                    allowThemeCreation: checked,
                                  })
                                }
                              />
                            }
                          />
                          <SettingsRow
                            label={
                              <span className="studio-mcp-label-help">
                                Typography &amp; font customization
                                <HelpTooltip
                                  title="Typography updates"
                                  description="Allows changes to interface, reading, heading, and code font families or scale."
                                />
                              </span>
                            }
                            control={
                              <Switch
                                aria-label={`Allow font changes for ${entry.clientName}`}
                                checked={entry.allowFontChanges}
                                disabled={busy}
                                onCheckedChange={(checked) =>
                                  void saveConnectionPolicy({
                                    ...entry,
                                    allowFontChanges: checked,
                                  })
                                }
                              />
                            }
                          />
                          <SettingsRow
                            label="Workspace surfaces & layout depth"
                            control={
                              <Switch
                                aria-label={`Allow workspace edits for ${entry.clientName}`}
                                checked={entry.allowWorkspaceChanges}
                                disabled={busy}
                                onCheckedChange={(checked) =>
                                  void saveConnectionPolicy({
                                    ...entry,
                                    allowWorkspaceChanges: checked,
                                  })
                                }
                              />
                            }
                          />
                          <SettingsRow
                            label={
                              <span className="studio-mcp-label-help">
                                Allow theme deletion proposals
                                <HelpTooltip
                                  title="Protected deletion"
                                  description="Requires fresh TOTP confirmation both to enable this policy and before any deletion proposal executes."
                                />
                              </span>
                            }
                            control={
                              <Switch
                                aria-label={`Allow deletion for ${entry.clientName}`}
                                checked={entry.allowDelete}
                                disabled={busy}
                                onCheckedChange={(checked) =>
                                  void saveConnectionPolicy({
                                    ...entry,
                                    allowDelete: checked,
                                  })
                                }
                              />
                            }
                          />
                        </div>
                      </Surface>
                    )
                  })}
                </div>
              )}
            </SettingsCardContent>
          </SettingsCard>

          <SettingsCard>
            <SettingsCardHeader
              icon={<Icon name="code" size={18} />}
              title="Natural-language customization prompts"
              description="Try these prompts inside any connected MCP client to customize tokens, typography, contrast, or revision history."
            />
            <SettingsCardContent>
              <ul className="studio-mcp-prompt-list">
                {PROMPT_EXAMPLES.map((prompt) => (
                  <li key={prompt}>
                    <span>&ldquo;{prompt}&rdquo;</span>
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() =>
                        void copyText(prompt)
                          .then(() => toast.success("Prompt copied"))
                          .catch(() => toast.error("Clipboard unavailable"))
                      }
                    >
                      Copy
                    </Button>
                  </li>
                ))}
              </ul>
            </SettingsCardContent>
          </SettingsCard>
        </>
      )}

      {section === "proposals" && (
        <SettingsCard>
          <SettingsCardHeader
            icon={<Icon name="filter" size={18} />}
            title="MCP appearance proposals"
            description="Review before/after previews, semantic diffs, and WCAG contrast checks before committing AI-proposed appearance edits."
          />
          <SettingsCardContent>
            <div className="studio-mcp-filter-tabs" role="tablist">
              {(
                [
                  ["all", "All"],
                  ["pending", "Pending"],
                  ["applied", "Applied"],
                  ["rejected", "Rejected"],
                  ["expired", "Expired"],
                  ["conflicted", "Conflicted"],
                ] as const
              ).map(([key, label]) => (
                <Button
                  key={key}
                  size="xs"
                  variant={statusFilter === key ? "secondary" : "ghost"}
                  onClick={() => setStatusFilter(key)}
                >
                  {label}
                </Button>
              ))}
            </div>

            {filteredProposals.length === 0 ? (
              <p className="studio-muted">
                No {statusFilter === "all" ? "" : statusFilter + " "}appearance
                proposals found.
              </p>
            ) : (
              <div className="studio-mcp-proposal-list">
                {filteredProposals.map((proposal) => {
                  const meta = PROPOSAL_STATUS_META[proposal.status]
                  return (
                    <Surface
                      key={proposal.id}
                      variant="inset"
                      className="studio-mcp-proposal-card"
                    >
                      <div className="studio-mcp-proposal-main">
                        <div className="studio-mcp-proposal-title">
                          <strong>
                            {proposal.operation.replaceAll("_", " ")}
                          </strong>
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                          <Badge
                            tone={
                              proposal.validation?.hasCriticalFailures
                                ? "danger"
                                : "success"
                            }
                          >
                            {proposal.changes.length} diff
                            {proposal.changes.length === 1 ? "" : "s"}
                          </Badge>
                        </div>
                        <p className="studio-muted">
                          {proposal.clientName || proposal.clientId} · Target:{" "}
                          {proposal.candidateConfiguration.name} · Base rev #
                          {proposal.baseRevision}
                        </p>
                      </div>

                      <div className="studio-mcp-row-actions">
                        <Button
                          size="xs"
                          variant={
                            proposal.status === "pending"
                              ? "primary"
                              : "secondary"
                          }
                          onClick={() => {
                            setActionError(null)
                            setSelectedProposal(proposal)
                          }}
                        >
                          {proposal.status === "pending"
                            ? "Review & apply"
                            : "Inspect"}
                        </Button>
                        {proposal.status === "pending" && (
                          <Button
                            size="xs"
                            variant="ghost"
                            loading={rejectingId === proposal.id}
                            onClick={() => void handleRejectProposal(proposal)}
                          >
                            Reject
                          </Button>
                        )}
                      </div>
                    </Surface>
                  )
                })}
              </div>
            )}
          </SettingsCardContent>
        </SettingsCard>
      )}

      {section === "revisions" && (
        <ThemeRevisionHistoryPanel
          revisions={overview.revisions}
          activeTheme={activeTheme}
          restoringId={restoringId}
          onRestore={handleRestoreRevision}
        />
      )}
    </div>
  )
}
