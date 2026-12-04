"use client"

import { csv, downloadFile } from "@rabit/foundation/browser"
import { DataTable, type ColumnDef } from "@rabit/foundation/table"
import {
  Badge,
  Button,
  CopyButton,
  Dialog,
  InlineMessage,
  SearchInput,
  SelectField,
} from "@rabit/ui"
import { useQuery } from "@tanstack/react-query"
import { useEffect, useMemo, useState } from "react"
import { RabitIllustration } from "@/components/illustrations"
import {
  formatMcpTimestamp,
  mcpKeys,
  type McpActivityEvent,
  type McpActivityListResponse,
  type McpUsageSummary,
} from "../contracts"
import { fetchMcpActivity } from "../mcp.client"
import {
  McpConsoleLayout,
  McpResponsiveAction,
  McpSection,
  McpSectionHeader,
} from "./mcp-console-layout"
import "@rabit/foundation/styles.css"

const emptyEvents: McpActivityEvent[] = []
const pageSizes = [12, 25, 48]
const dayMs = 86_400_000
const dayLabel = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
})

function outcomeBadgeTone(outcome: McpActivityEvent["outcome"]) {
  if (outcome === "success") return "success"
  if (outcome === "denied") return "warning"
  return "danger"
}

function UsageAnalyticsSection({ usage }: { usage: McpUsageSummary }) {
  const maxDayTotal = Math.max(1, ...usage.dailySeries.map((d) => d.total))
  const maxCapCount = Math.max(1, ...usage.topCapabilities.map((c) => c.count))
  const firstDay = usage.dailySeries[0]
  const lastDay = usage.dailySeries.at(-1)
  const firstDayMs = firstDay ? Date.parse(firstDay.bucket) : 0

  return (
    <McpSection aria-labelledby="mcp-usage-heading">
      <McpSectionHeader
        className="mcp-usage-header"
        titleId="mcp-usage-heading"
        title="Telemetry"
        description={`Recorded MCP requests over the last ${usage.days === 1 ? "24 hours" : `${usage.days} days`}.`}
        actions={
          <span className="mcp-usage-note">
            Limits: 60/m public · 120/m read · 20/m write
          </span>
        }
      />

      <div className="mcp-metric-strip mcp-usage-metrics">
        <div className="mcp-metric-pill">
          <strong>{usage.totalRequests}</strong>
          <span>Total requests</span>
        </div>
        <div className="mcp-metric-pill">
          <strong>{usage.successCount}</strong>
          <span>Succeeded</span>
        </div>
        <div className="mcp-metric-pill">
          <strong>{usage.deniedCount + usage.errorCount}</strong>
          <span>Denied / Failed</span>
        </div>
        <div className="mcp-metric-pill" data-metric-group="latency">
          <strong>
            {usage.totalRequests > 0 ? `${usage.medianLatencyMs}ms` : "—"}
          </strong>
          <span>Median latency</span>
        </div>
        <div className="mcp-metric-pill" data-metric-group="latency">
          <strong>
            {usage.totalRequests > 0 ? `${usage.p95LatencyMs}ms` : "—"}
          </strong>
          <span>p95 latency</span>
        </div>
      </div>

      {usage.totalRequests === 0 ? (
        <InlineMessage variant="note">
          Zero requests recorded in this {usage.days}-day window. Charts
          populate automatically once authorized clients or the explorer run
          requests.
        </InlineMessage>
      ) : (
        <div className="mcp-activity-charts">
          <div className="mcp-chart-card">
            <h3>
              Daily volume <span>UTC</span>
            </h3>
            {firstDay &&
              lastDay &&
              (firstDay === lastDay ? (
                <div className="mcp-activity-single-day">
                  <time dateTime={firstDay.bucket}>
                    {dayLabel.format(new Date(firstDay.bucket))}
                  </time>
                  <strong>
                    {firstDay.total}{" "}
                    {firstDay.total === 1 ? "request" : "requests"}
                  </strong>
                </div>
              ) : (
                <>
                  <div
                    className="mcp-activity-volume"
                    role="img"
                    aria-label={usage.dailySeries
                      .map((day) => `${day.bucket} · ${day.total} requests`)
                      .join(", ")}
                    style={{
                      gridTemplateColumns: `repeat(${1 + (Date.parse(lastDay.bucket) - firstDayMs) / dayMs}, minmax(0, 1fr))`,
                    }}
                  >
                    {usage.dailySeries.map((day) => (
                      <span
                        key={day.bucket}
                        title={`${day.bucket} · ${day.total} requests`}
                        style={{
                          blockSize: `${(day.total / maxDayTotal) * 100}%`,
                          gridColumn:
                            1 + (Date.parse(day.bucket) - firstDayMs) / dayMs,
                        }}
                      />
                    ))}
                  </div>
                  <div className="mcp-activity-volume-axis" aria-hidden="true">
                    <span>{dayLabel.format(new Date(firstDay.bucket))}</span>
                    <span>{dayLabel.format(new Date(lastDay.bucket))}</span>
                  </div>
                </>
              ))}
          </div>

          <div className="mcp-chart-card">
            <h3>Top capabilities</h3>
            <ul className="mcp-capability-ranking">
              {usage.topCapabilities.map((cap) => (
                <li
                  key={`${cap.capability_type}:${cap.capability_name}`}
                  className="mcp-bar-row"
                >
                  <div className="mcp-bar-label">
                    <span>{cap.capability_name}</span>
                    <span>{cap.count}</span>
                  </div>
                  <div className="mcp-bar-track" aria-hidden="true">
                    <div
                      className="mcp-bar-fill"
                      style={{
                        inlineSize: `${(cap.count / maxCapCount) * 100}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </McpSection>
  )
}

export function ActivityPanel({
  userId,
  initialData,
  defaultDays,
}: {
  userId: string
  initialData: McpActivityListResponse
  defaultDays: 1 | 7 | 30 | 90
}) {
  const [search, setSearch] = useState("")
  const [outcomeFilter, setOutcomeFilter] = useState<string>("all")
  const [days, setDays] = useState<number>(defaultDays)
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 25 })
  const [pageVisible, setPageVisible] = useState(true)
  const [selectedEvent, setSelectedEvent] = useState<McpActivityEvent | null>(
    null,
  )

  useEffect(() => {
    const onVis = () => setPageVisible(document.visibilityState === "visible")
    onVis()
    document.addEventListener("visibilitychange", onVis)
    return () => document.removeEventListener("visibilitychange", onVis)
  }, [])

  const { pageIndex, pageSize } = pagination
  const filters = {
    search: search.trim() || undefined,
    outcome: outcomeFilter === "all" ? undefined : outcomeFilter,
    days,
  }
  const activityQuery = useQuery({
    queryKey: mcpKeys.activity(userId, {
      ...filters,
      page: pageIndex,
      pageSize,
    }),
    queryFn: async ({ signal }) => {
      const res = await fetchMcpActivity(
        {
          ...filters,
          limit: pageSize,
          offset: pageIndex * pageSize,
        },
        signal,
      )
      if (!res.ok) throw new Error(res.error.message)
      return res.data
    },
    initialData:
      !filters.search &&
      !filters.outcome &&
      days === defaultDays &&
      pageIndex === 0 &&
      pageSize === 25
        ? initialData
        : undefined,
    refetchInterval: pageVisible ? 15_000 : false,
    staleTime: 5_000,
  })

  const data = activityQuery.data
  const events = data?.events ?? emptyEvents
  const usage =
    data?.usage ?? (days === defaultDays ? initialData.usage : undefined)

  function resetPage() {
    setPagination((current) => ({ ...current, pageIndex: 0 }))
  }

  function handleExportCsv() {
    const rows = [
      [
        "Timestamp",
        "Client",
        "Capability",
        "Type",
        "Outcome",
        "Auth Outcome",
        "Duration (ms)",
        "Transport",
        "Request ID",
      ],
      ...events.map((evt) => [
        evt.occurredAt,
        evt.clientName || evt.clientId,
        evt.capabilityName,
        evt.capabilityType,
        evt.outcome,
        evt.authOutcome,
        evt.durationMs,
        evt.transport,
        evt.requestId,
      ]),
    ]
    downloadFile(csv(rows), `rabit-mcp-activity-${days}d.csv`, "text/csv")
  }

  function handleExportJson() {
    downloadFile(
      JSON.stringify(events, null, 2),
      `rabit-mcp-activity-${days}d.json`,
      "application/json",
    )
  }

  const columns = useMemo<ColumnDef<McpActivityEvent>[]>(
    () => [
      {
        id: "occurredAt",
        accessorKey: "occurredAt",
        header: "Timestamp",
        enableSorting: false,
        size: 146,
        cell: ({ row }) => (
          <time dateTime={row.original.occurredAt}>
            {formatMcpTimestamp(row.original.occurredAt)}
          </time>
        ),
      },
      {
        id: "clientName",
        accessorFn: (r) => r.clientName || r.clientId,
        header: "Client",
        enableSorting: false,
        size: 128,
      },
      {
        id: "capabilityName",
        accessorKey: "capabilityName",
        header: "Capability",
        enableSorting: false,
        size: 154,
        cell: ({ row }) => (
          <code className="mcp-activity-capability">
            {row.original.capabilityName}
          </code>
        ),
      },
      {
        id: "capabilityType",
        accessorKey: "capabilityType",
        header: "Type",
        enableSorting: false,
        size: 72,
      },
      {
        id: "outcome",
        accessorKey: "outcome",
        header: "Outcome",
        enableSorting: false,
        size: 88,
        cell: ({ row }) => (
          <Badge tone={outcomeBadgeTone(row.original.outcome)}>
            {row.original.outcome}
          </Badge>
        ),
      },
      {
        id: "durationMs",
        accessorKey: "durationMs",
        header: "Duration",
        enableSorting: false,
        size: 72,
        cell: ({ row }) => (
          <span className="mcp-activity-duration">
            {row.original.durationMs}ms
          </span>
        ),
      },
    ],
    [],
  )

  return (
    <McpConsoleLayout
      section="activity"
      title="Activity"
      description="Operational request logs and usage metrics recorded exclusively for your account. Raw credentials and full private payloads are omitted."
      actions={
        <div style={{ display: "flex", gap: "0.45rem" }}>
          <McpResponsiveAction
            icon="refresh"
            label="Refresh"
            variant="outline"
            loading={activityQuery.isFetching}
            loadingLabel="Refreshing activity"
            onClick={() => void activityQuery.refetch()}
          />
          {events.length > 0 && (
            <>
              <McpResponsiveAction
                icon="download"
                label="Export CSV"
                variant="outline"
                onClick={handleExportCsv}
              />
              <McpResponsiveAction
                icon="code"
                label="Export JSON"
                variant="outline"
                onClick={handleExportJson}
              />
            </>
          )}
        </div>
      }
    >
      {usage && <UsageAnalyticsSection usage={usage} />}

      <McpSection
        innerClassName="mcp-activity-log"
        aria-labelledby="mcp-activity-log-heading"
      >
        <McpSectionHeader titleId="mcp-activity-log-heading" title="Request log" />
        <DataTable
          title="Recorded MCP requests"
          data={events}
          columns={columns}
          rowId={(row) => row.id}
          server={{
            rowCount: data?.totalCount ?? 0,
            state: { search, sorting: [], filters: [], pagination },
            onChange: (state) => setPagination(state.pagination),
          }}
          pageSizes={pageSizes}
          stackedOnNarrow
          readState={
            activityQuery.isError
              ? events.length > 0
                ? "offline"
                : "error"
              : activityQuery.isPending
                ? "loading"
                : "ready"
          }
          onRetry={() => void activityQuery.refetch()}
          toolbar={
            <div className="mcp-activity-filters">
              <SearchInput
                placeholder="Search requests…"
                aria-label="Search request activity"
                value={search}
                maxLength={120}
                onChange={(e) => {
                  setSearch(e.target.value)
                  resetPage()
                }}
              />
              <SelectField
                label="Filter activity outcome"
                value={outcomeFilter}
                options={[
                  { value: "all", label: "All outcomes" },
                  { value: "success", label: "Success" },
                  { value: "denied", label: "Denied" },
                  { value: "error", label: "Error" },
                  { value: "timeout", label: "Timeout" },
                  { value: "cancelled", label: "Cancelled" },
                ]}
                onValueChange={(v) => {
                  setOutcomeFilter(v)
                  resetPage()
                }}
              />
              <SelectField
                label="Activity time window"
                value={String(days)}
                options={[
                  { value: "1", label: "Last 24 hours" },
                  { value: "7", label: "Last 7 days" },
                  { value: "30", label: "Last 30 days" },
                  { value: "90", label: "Last 90 days" },
                ]}
                onValueChange={(v) => {
                  setDays(Number(v))
                  resetPage()
                }}
              />
            </div>
          }
          empty={
            <div className="foundation-empty">
              <RabitIllustration name="nothing-here" size="sm" decorative />
              {filters.search || filters.outcome
                ? "No matching requests."
                : "No requests recorded in this window."}
            </div>
          }
          actions={(row) => (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSelectedEvent(row)}
            >
              Inspect
            </Button>
          )}
        />
      </McpSection>

      <Dialog
        responsiveSheet
        className="mcp-inspect-dialog"
        open={Boolean(selectedEvent)}
        onOpenChange={(open) => {
          if (!open) setSelectedEvent(null)
        }}
        title={selectedEvent?.capabilityName ?? "Request details"}
        description="Permitted operational metadata for this MCP request."
      >
        {selectedEvent && (
          <div className="mcp-inspect-stack">
            <div className="mcp-inspect-summary">
              <Badge tone={outcomeBadgeTone(selectedEvent.outcome)}>
                {selectedEvent.outcome}
              </Badge>
              <span className="mcp-inspect-tag">
                {selectedEvent.capabilityType}
              </span>
              <span className="mcp-inspect-tag">
                {selectedEvent.durationMs}ms · {selectedEvent.transport}
              </span>
            </div>

            <div className="mcp-inspect-ref-card">
              <span className="mcp-meta-label">Request reference</span>
              <div className="mcp-inspect-ref-row">
                <code className="mcp-inspect-ref-value">
                  {selectedEvent.requestId}
                </code>
                <CopyButton
                  value={selectedEvent.requestId}
                  label="Copy request reference"
                />
              </div>
            </div>

            <dl className="mcp-inspect-grid">
              <div className="mcp-inspect-cell">
                <dt className="mcp-meta-label">Client</dt>
                <dd className="mcp-meta-value">
                  {selectedEvent.clientName || selectedEvent.clientId}
                </dd>
              </div>
              <div className="mcp-inspect-cell">
                <dt className="mcp-meta-label">Timestamp</dt>
                <dd className="mcp-meta-value">
                  {formatMcpTimestamp(selectedEvent.occurredAt)}
                </dd>
              </div>
              <div className="mcp-inspect-cell">
                <dt className="mcp-meta-label">Auth outcome</dt>
                <dd className="mcp-meta-value">
                  {selectedEvent.authOutcome}
                </dd>
              </div>
              <div className="mcp-inspect-cell">
                <dt className="mcp-meta-label">Duration / Transport</dt>
                <dd className="mcp-meta-value">
                  {selectedEvent.durationMs}ms · {selectedEvent.transport}
                </dd>
              </div>
              {selectedEvent.errorCode && (
                <div className="mcp-inspect-cell mcp-inspect-cell--full mcp-inspect-cell--error">
                  <dt className="mcp-meta-label">Error code</dt>
                  <dd className="mcp-meta-value">{selectedEvent.errorCode}</dd>
                </div>
              )}
            </dl>
          </div>
        )}
      </Dialog>
    </McpConsoleLayout>
  )
}
