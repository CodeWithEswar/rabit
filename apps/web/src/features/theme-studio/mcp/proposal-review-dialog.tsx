"use client"

import {
  evaluateThemeAccessibility,
  type RabitTheme,
  type ThemeChange,
  type ThemeChangeProposal,
} from "@rabit/theme"
import {
  Badge,
  Button,
  Dialog,
  Input,
  SegmentedControl,
  Surface,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useMemo, useState } from "react"
import { PreviewFrame } from "@/components/theme-studio/preview"
import { PROPOSAL_STATUS_META } from "./contracts"
import "./mcp.css"

function formatChangeValue(val: unknown): string {
  if (val === undefined) return "unset"
  if (val === null) return "none"
  if (typeof val === "string") return val
  if (typeof val === "number" || typeof val === "boolean") return String(val)
  return JSON.stringify(val)
}

function ColorSwatchValue({
  value,
  isColor,
}: {
  value: unknown
  isColor: boolean
}) {
  const formatted = formatChangeValue(value)
  return (
    <span className="studio-mcp-token-value">
      {isColor && typeof value === "string" ? (
        <span
          className="studio-mcp-swatch"
          style={{ backgroundColor: value }}
          aria-hidden="true"
        />
      ) : null}
      <code>{formatted}</code>
    </span>
  )
}

export function ThemeProposalReviewDialog({
  open,
  onOpenChange,
  proposal,
  beforeTheme,
  approving = false,
  rejecting = false,
  actionError = null,
  onApprove,
  onReject,
  readOnly = false,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  proposal: ThemeChangeProposal | null
  beforeTheme: RabitTheme
  approving?: boolean
  rejecting?: boolean
  actionError?: string | null
  onApprove?: (proposal: ThemeChangeProposal) => void | Promise<void>
  onReject?: (proposal: ThemeChangeProposal) => void | Promise<void>
  readOnly?: boolean
}) {
  const [mobileSection, setMobileSection] = useState<string>("comparison")
  const [compareSide, setCompareSide] = useState<string>("after")
  const [query, setQuery] = useState("")

  const report = useMemo(() => {
    if (!proposal) return null
    return (
      proposal.validation ??
      evaluateThemeAccessibility(proposal.candidateConfiguration)
    )
  }, [proposal])

  const filteredChanges = useMemo(() => {
    const list: ThemeChange[] = proposal?.changes ?? []
    const q = query.trim().toLowerCase()
    if (!q) return list
    return list.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.path.toLowerCase().includes(q) ||
        c.group.toLowerCase().includes(q),
    )
  }, [proposal, query])

  if (!proposal || !report) return null

  const statusMeta = PROPOSAL_STATUS_META[proposal.status]
  const canMutate = !readOnly && proposal.status === "pending"
  const isBusy = approving || rejecting
  const failingChecks = report.pairs.filter((pair) => !pair.passed)
  const warningChecks = report.pairs.filter(
    (pair) => pair.severity === "warning",
  )

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      responsiveSheet
      className="studio-mcp-review-dialog"
      title={`Review ${proposal.operation.replaceAll("_", " ")}`}
      description={`Proposed by ${proposal.clientName || proposal.clientId} on base revision #${proposal.baseRevision}`}
    >
      <div className="studio-mcp-review-body">
        <div className="studio-mcp-review-meta">
          <div className="studio-mcp-review-badges">
            <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
            <Badge tone={report.hasCriticalFailures ? "danger" : "success"}>
              WCAG {report.passingCount}/{report.pairs.length} pairs AA
            </Badge>
            <Badge tone="note">
              {proposal.changes.length} change
              {proposal.changes.length === 1 ? "" : "s"}
            </Badge>
          </div>
          <div className="studio-mcp-review-details">
            <span>Client: {proposal.clientName || proposal.clientId}</span>
            <span>Base rev #{proposal.baseRevision}</span>
            <span>
              Expires{" "}
              {new Date(proposal.expiresAt).toLocaleString(undefined, {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
        </div>

        {actionError && (
          <Surface variant="inset" className="studio-mcp-alert" role="alert">
            <Icon name="alert" size={16} />
            <span>{actionError}</span>
          </Surface>
        )}

        {proposal.status === "conflicted" && (
          <Surface variant="inset" className="studio-mcp-alert" role="status">
            <Icon name="alert" size={16} />
            <span>
              This proposal targets revision #{proposal.baseRevision}, which has
              since changed. Ask your MCP client to inspect the latest theme and
              regenerate.
            </span>
          </Surface>
        )}

        {report.hasCriticalFailures && (
          <Surface variant="inset" className="studio-mcp-alert" role="status">
            <Icon name="alert" size={16} />
            <span>
              {failingChecks.length} semantic pair
              {failingChecks.length === 1 ? "" : "s"} below WCAG AA minimum
              contrast. Review the Accessibility tab before applying.
            </span>
          </Surface>
        )}

        <div className="studio-mcp-mobile-tabs">
          <SegmentedControl
            label="Review sections"
            value={mobileSection}
            onValueChange={setMobileSection}
            options={[
              { value: "comparison", label: "Preview" },
              {
                value: "changes",
                label: `Changes (${proposal.changes.length})`,
              },
              {
                value: "accessibility",
                label: `Contrast (${failingChecks.length} fail)`,
              },
            ]}
          />
        </div>

        <section
          className="studio-mcp-section"
          data-mobile-active={mobileSection === "comparison" || undefined}
        >
          <div className="studio-mcp-section-head">
            <h3>Before &amp; After comparison</h3>
            <div className="studio-mcp-mobile-compare-switch">
              <SegmentedControl
                label="Compare snapshot"
                value={compareSide}
                onValueChange={setCompareSide}
                options={[
                  { value: "before", label: "Before" },
                  { value: "after", label: "Proposed" },
                ]}
              />
            </div>
          </div>

          <div className="studio-mcp-preview-grid">
            <div
              className="studio-mcp-preview-pane"
              data-compare-active={compareSide === "before" || undefined}
            >
              <div className="studio-mcp-preview-label">
                <span>Before</span>
                <strong>{beforeTheme.name}</strong>
              </div>
              <PreviewFrame
                theme={beforeTheme}
                width={0}
                showParticles={false}
                description={`Before snapshot: ${beforeTheme.name}`}
              />
            </div>
            <div
              className="studio-mcp-preview-pane"
              data-compare-active={compareSide === "after" || undefined}
            >
              <div className="studio-mcp-preview-label">
                <span>Proposed</span>
                <strong>{proposal.candidateConfiguration.name}</strong>
              </div>
              <PreviewFrame
                theme={proposal.candidateConfiguration}
                width={0}
                showParticles={false}
                description={`Proposed snapshot: ${proposal.candidateConfiguration.name}`}
              />
            </div>
          </div>
        </section>

        <section
          className="studio-mcp-section"
          data-mobile-active={mobileSection === "changes" || undefined}
        >
          <div className="studio-mcp-section-head">
            <h3>Semantic token &amp; configuration diff</h3>
            <Input
              aria-label="Filter token changes"
              placeholder="Filter tokens or groups..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="studio-mcp-diff-search"
            />
          </div>

          {filteredChanges.length === 0 ? (
            <p className="studio-muted">
              {proposal.changes.length === 0
                ? "Preferences or active theme pointer update (no token overrides modified)."
                : "No changed tokens match your filter."}
            </p>
          ) : (
            <Table label="Proposed semantic token changes" striped stickyHeader>
              <TableHeader>
                <TableRow>
                  <TableCell header>Token</TableCell>
                  <TableCell header>Group</TableCell>
                  <TableCell header>Before</TableCell>
                  <TableCell header>Proposed</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredChanges.map((change) => (
                  <TableRow key={change.path}>
                    <TableCell>
                      <div className="studio-mcp-token-name">
                        <strong>{change.label}</strong>
                        <code>{change.path}</code>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge tone="note">{change.group}</Badge>
                    </TableCell>
                    <TableCell>
                      <ColorSwatchValue
                        value={change.previousValue}
                        isColor={change.valueType === "color"}
                      />
                    </TableCell>
                    <TableCell>
                      <ColorSwatchValue
                        value={change.proposedValue}
                        isColor={change.valueType === "color"}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>

        <section
          className="studio-mcp-section"
          data-mobile-active={mobileSection === "accessibility" || undefined}
        >
          <div className="studio-mcp-section-head">
            <h3>Accessibility &amp; WCAG contrast report</h3>
            <span className="studio-muted">
              {warningChecks.length > 0
                ? `${warningChecks.length} pair(s) pass AA but not AAA`
                : "Calculated across resolved surface and text tokens"}
            </span>
          </div>
          <div className="studio-mcp-contrast-grid">
            {report.pairs.map((pair) => (
              <Surface
                key={pair.id}
                variant="inset"
                className="studio-mcp-contrast-card"
              >
                <div className="studio-mcp-contrast-head">
                  <strong>{pair.label}</strong>
                  <Badge tone={pair.passed ? "success" : "danger"}>
                    {pair.ratio.toFixed(2)}:1 {pair.passed ? "Pass" : "Fail"}
                  </Badge>
                </div>
                <div className="studio-mcp-contrast-swatches">
                  <span>
                    <span
                      className="studio-mcp-swatch"
                      style={{ backgroundColor: pair.foregroundHex }}
                      aria-hidden="true"
                    />
                    <code>{pair.foregroundToken}</code>
                  </span>
                  <span>on</span>
                  <span>
                    <span
                      className="studio-mcp-swatch"
                      style={{ backgroundColor: pair.backgroundHex }}
                      aria-hidden="true"
                    />
                    <code>{pair.backgroundToken}</code>
                  </span>
                </div>
              </Surface>
            ))}
          </div>
        </section>

        <footer className="ui-dialog-footer studio-mcp-review-footer">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={isBusy}
          >
            Close
          </Button>
          {canMutate && onReject && (
            <Button
              variant="outline"
              disabled={isBusy}
              loading={rejecting}
              onClick={() => void onReject(proposal)}
            >
              Reject
            </Button>
          )}
          {canMutate && onApprove && (
            <Button
              variant={
                proposal.operation === "delete_theme"
                  ? "destructive"
                  : "primary"
              }
              disabled={isBusy}
              loading={approving}
              onClick={() => void onApprove(proposal)}
            >
              {proposal.operation === "delete_theme"
                ? "Approve deletion"
                : "Approve and apply"}
            </Button>
          )}
        </footer>
      </div>
    </Dialog>
  )
}
