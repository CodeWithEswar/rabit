"use client"

import {
  computeThemeDiff,
  type RabitTheme,
  type ThemeRevisionRecord,
} from "@rabit/theme"
import {
  AlertDialog,
  Badge,
  Button,
  Dialog,
  Input,
  SelectField,
  SettingsCard,
  SettingsCardContent,
  SettingsCardHeader,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useMemo, useState } from "react"
import { PreviewFrame } from "@/components/theme-studio/preview"
import "./mcp.css"

const SOURCE_LABELS: Record<ThemeRevisionRecord["source"], string> = {
  manual_editor: "Theme Studio",
  mcp_client: "MCP Client",
  theme_import: "Import",
  revision_restore: "Restore",
  system_migration: "Migration",
}

export function ThemeRevisionHistoryPanel({
  revisions,
  activeTheme,
  restoringId = null,
  onRestore,
}: {
  revisions: readonly ThemeRevisionRecord[]
  activeTheme: RabitTheme
  restoringId?: string | null
  onRestore: (revision: ThemeRevisionRecord) => void | Promise<void>
}) {
  const [sourceFilter, setSourceFilter] = useState<string>("all")
  const [search, setSearch] = useState("")
  const [compareRevision, setCompareRevision] =
    useState<ThemeRevisionRecord | null>(null)
  const [restoreTarget, setRestoreTarget] =
    useState<ThemeRevisionRecord | null>(null)

  const filteredRevisions = useMemo(() => {
    const q = search.trim().toLowerCase()
    return revisions.filter((rev) => {
      if (sourceFilter !== "all" && rev.source !== sourceFilter) return false
      if (!q) return true
      return (
        rev.changeSummary.toLowerCase().includes(q) ||
        rev.targetKey.toLowerCase().includes(q) ||
        String(rev.revision).includes(q)
      )
    })
  }, [revisions, sourceFilter, search])

  const compareChanges = useMemo(() => {
    if (!compareRevision) return []
    return computeThemeDiff(activeTheme, compareRevision.configuration)
  }, [activeTheme, compareRevision])

  return (
    <>
      <SettingsCard>
        <SettingsCardHeader
          icon={<Icon name="refresh" size={18} />}
          title="Appearance revision history"
          description="Every saved Theme Studio edit, MCP change, and restore creates an immutable forward revision."
        />
        <SettingsCardContent>
          <div className="studio-mcp-filter-bar">
            <Input
              aria-label="Search revisions"
              placeholder="Search summary or revision #..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <SelectField
              label="Filter source"
              size="sm"
              value={sourceFilter}
              onValueChange={setSourceFilter}
              options={[
                { value: "all", label: "All sources" },
                { value: "mcp_client", label: "MCP client" },
                { value: "manual_editor", label: "Theme Studio" },
                { value: "revision_restore", label: "Restore" },
              ]}
            />
          </div>

          {filteredRevisions.length === 0 ? (
            <p className="studio-muted">
              {revisions.length === 0
                ? "No committed theme revisions recorded yet. Save changes in Theme Studio or approve an MCP proposal to start history."
                : "No revisions match the selected filters."}
            </p>
          ) : (
            <Table label="Theme revision history" striped>
              <TableHeader>
                <TableRow>
                  <TableCell header>Rev</TableCell>
                  <TableCell header>Summary</TableCell>
                  <TableCell header>Source</TableCell>
                  <TableCell header>Target</TableCell>
                  <TableCell header>Recorded</TableCell>
                  <TableCell header>Actions</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRevisions.map((rev) => (
                  <TableRow key={rev.id}>
                    <TableCell numeric>
                      <strong>#{rev.revision}</strong>
                    </TableCell>
                    <TableCell>
                      {rev.changeSummary || rev.configuration.name}
                    </TableCell>
                    <TableCell>
                      <Badge
                        tone={
                          rev.source === "mcp_client" ? "information" : "note"
                        }
                      >
                        {SOURCE_LABELS[rev.source]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <code>{rev.targetKey}</code>
                    </TableCell>
                    <TableCell>
                      {new Date(rev.createdAt).toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </TableCell>
                    <TableCell>
                      <div className="studio-mcp-row-actions">
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => setCompareRevision(rev)}
                        >
                          Compare
                        </Button>
                        <Button
                          size="xs"
                          variant="outline"
                          loading={restoringId === rev.id}
                          onClick={() => setRestoreTarget(rev)}
                        >
                          Restore
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </SettingsCardContent>
      </SettingsCard>

      {compareRevision && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setCompareRevision(null)
          }}
          responsiveSheet
          className="studio-mcp-review-dialog"
          title={`Compare revision #${compareRevision.revision} vs active`}
          description={compareRevision.changeSummary}
        >
          <div className="studio-mcp-review-body">
            <div className="studio-mcp-preview-grid">
              <div className="studio-mcp-preview-pane" data-compare-active>
                <div className="studio-mcp-preview-label">
                  <span>Current active</span>
                  <strong>{activeTheme.name}</strong>
                </div>
                <PreviewFrame
                  theme={activeTheme}
                  width={0}
                  showParticles={false}
                  description={`Active theme: ${activeTheme.name}`}
                />
              </div>
              <div className="studio-mcp-preview-pane" data-compare-active>
                <div className="studio-mcp-preview-label">
                  <span>Revision #{compareRevision.revision}</span>
                  <strong>{compareRevision.configuration.name}</strong>
                </div>
                <PreviewFrame
                  theme={compareRevision.configuration}
                  width={0}
                  showParticles={false}
                  description={`Historical revision #${compareRevision.revision}`}
                />
              </div>
            </div>

            {compareChanges.length === 0 ? (
              <p className="studio-muted">
                This revision matches your current active configuration.
              </p>
            ) : (
              <Table label="Diff against current active theme" striped>
                <TableHeader>
                  <TableRow>
                    <TableCell header>Token</TableCell>
                    <TableCell header>Current</TableCell>
                    <TableCell header>
                      Revision #{compareRevision.revision}
                    </TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {compareChanges.map((change) => (
                    <TableRow key={change.path}>
                      <TableCell>
                        <div className="studio-mcp-token-name">
                          <strong>{change.label}</strong>
                          <code>{change.path}</code>
                        </div>
                      </TableCell>
                      <TableCell>
                        <code>{String(change.previousValue ?? "unset")}</code>
                      </TableCell>
                      <TableCell>
                        <code>{String(change.proposedValue ?? "unset")}</code>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            <footer className="ui-dialog-footer">
              <Button variant="ghost" onClick={() => setCompareRevision(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const target = compareRevision
                  setCompareRevision(null)
                  setRestoreTarget(target)
                }}
              >
                Restore this revision
              </Button>
            </footer>
          </div>
        </Dialog>
      )}

      <AlertDialog
        open={Boolean(restoreTarget)}
        onOpenChange={(open) => {
          if (!open) setRestoreTarget(null)
        }}
        title={
          restoreTarget
            ? `Restore revision #${restoreTarget.revision}?`
            : "Restore revision?"
        }
        description="Restoring appends a new forward revision so your history stays auditable and reversible."
        confirmLabel="Restore appearance"
        onConfirm={() => {
          if (!restoreTarget) return
          const target = restoreTarget
          setRestoreTarget(null)
          void onRestore(target)
        }}
      />
    </>
  )
}
