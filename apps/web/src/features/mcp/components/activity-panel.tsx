"use client"

import { csv, downloadFile } from "@rabit/foundation/browser"
import { DataTable, type ColumnDef } from "@rabit/foundation/table"
import {
  Badge,
  Button,
  Drawer,
  InlineMessage,
  Loader,
  SearchInput,
  SelectField,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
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
import { McpConsoleLayout } from "./mcp-console-layout"
import "@rabit/foundation/styles.css"

const emptyEvents: McpActivityEvent[] = []
const pageSizes = [12, 25, 48]
const dayMs = 86_400_000
const dayLabel = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
})

function UsageAnalyticsSection({ usage }: { usage: McpUsageSummary }) {
  const maxDayTotal = Math.max(1, ...usage.dailySeries.map((d) => d.total))
  const maxCapCount = Math.max(1, ...usage.topCapabilities.map((c) => c.count))
  const firstDay = usage.dailySeries[0]
  const lastDay = usage.dailySeries.at(-1)
  const firstDayMs = firstDay ? Date.parse(firstDay.bucket) : 0

  return (
    <section className="mcp-section" aria-labelledby="mcp-usage-heading">
      <div className="mcp-section-header">
        <div>
          <h2 id="mcp-usage-heading">Usage telemetry</h2>
          <p>
            Recorded MCP requests over the last{" "}
            {usage.days === 1 ? "24 hours" : `${usage.days} days`}.
          </p>
        </div>
        <span className="mcp-usage-note">
          Policy limits: 60/min public · 120/min read · 20/min write
        </span>
      </div>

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
    </section>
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
          <Badge
            tone={
              row.original.outcome === "success"
                ? "success"
                : row.original.outcome === "denied"
                  ? "warning"
                  : "danger"
            }
          >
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
      title="Request activity"
      description="Operational request logs and usage metrics recorded exclusively for your account. Raw credentials and full private payloads are omitted."
      actions={
        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
          <Button
            size="sm"
            variant="outline"
            disabled={activityQuery.isFetching}
            leading={
              activityQuery.isFetching ? (
                <Loader size="xs" label="Refreshing activity" />
              ) : (
                <Icon name="refresh" size={16} />
              )
            }
            onClick={() => void activityQuery.refetch()}
          >
            Refresh
          </Button>
          {events.length > 0 && (
            <>
              <Button size="sm" variant="outline" onClick={handleExportCsv}>
                Export CSV
              </Button>
              <Button size="sm" variant="outline" onClick={handleExportJson}>
                Export JSON
              </Button>
            </>
          )}
        </div>
      }
    >
      {usage && <UsageAnalyticsSection usage={usage} />}

      <section
        className="mcp-section mcp-activity-log"
        aria-labelledby="mcp-activity-log-heading"
      >
        <div className="mcp-section-header">
          <h2 id="mcp-activity-log-heading">Request log</h2>
        </div>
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
              ? "error"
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
      </section>

      <Drawer
        open={Boolean(selectedEvent)}
        onOpenChange={(open) => {
          if (!open) setSelectedEvent(null)
        }}
        title={selectedEvent?.capabilityName ?? "Request details"}
        description="Permitted operational metadata for this MCP request."
      >
        {selectedEvent && (
          <div className="mcp-meta-grid">
            <div className="mcp-meta-cell">
              <span className="mcp-meta-label">Request reference</span>
              <span className="mcp-meta-value">{selectedEvent.requestId}</span>
            </div>
            <div className="mcp-meta-cell">
              <span className="mcp-meta-label">Client</span>
              <span className="mcp-meta-value">
                {selectedEvent.clientName || selectedEvent.clientId}
              </span>
            </div>
            <div className="mcp-meta-cell">
              <span className="mcp-meta-label">Timestamp</span>
              <span className="mcp-meta-value">
                {formatMcpTimestamp(selectedEvent.occurredAt)}
              </span>
            </div>
            <div className="mcp-meta-cell">
              <span className="mcp-meta-label">Outcome / Auth</span>
              <span className="mcp-meta-value">
                {selectedEvent.outcome} ({selectedEvent.authOutcome})
              </span>
            </div>
            <div className="mcp-meta-cell">
              <span className="mcp-meta-label">Duration / Transport</span>
              <span className="mcp-meta-value">
                {selectedEvent.durationMs}ms · {selectedEvent.transport}
              </span>
            </div>
            {selectedEvent.errorCode && (
              <div className="mcp-meta-cell">
                <span className="mcp-meta-label">Error code</span>
                <span className="mcp-meta-value">
                  {selectedEvent.errorCode}
                </span>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </McpConsoleLayout>
  )
}
