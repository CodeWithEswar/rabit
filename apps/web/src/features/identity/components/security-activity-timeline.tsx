"use client"

import { securityEventLabels } from "@rabit/auth"
import { Badge, InlineMessage, Pagination, Timeline } from "@rabit/ui"
import { useState } from "react"
import type { SecurityEventRecord } from "@/features/identity/types"

const pageSize = 5
export function SecurityActivityTimeline({
  events,
  timeZone,
}: {
  events: SecurityEventRecord[]
  timeZone: string
}) {
  const [requestedPage, setPage] = useState(1)
  if (!events.length) {
    return (
      <InlineMessage variant="information">
        No security events yet.
      </InlineMessage>
    )
  }

  const totalPages = Math.ceil(events.length / pageSize)
  const page = Math.min(requestedPage, totalPages)
  const start = (page - 1) * pageSize
  const end = Math.min(start + pageSize, events.length)
  const day = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone })
  const clock = new Intl.DateTimeFormat("en", { timeStyle: "short", timeZone })
  const groups = new Map<
    string,
    Parameters<typeof Timeline>[0]["items"][number][]
  >()

  for (const event of events.slice(start, end)) {
    const date = new Date(event.occurredAt)
    const validDate = !Number.isNaN(date.getTime())
    const label = validDate ? day.format(date) : "Unknown date"
    const item = {
      id: event.id,
      title: (
        <>
          <span className="identity-activity-title">
            {securityEventLabels[event.eventType]}
          </span>
          {event.outcome !== "success" && (
            <Badge tone={event.outcome === "failure" ? "danger" : "warning"}>
              {event.outcome === "failure" ? "Failed" : "Denied"}
            </Badge>
          )}
        </>
      ),
      date: validDate ? (
        <time dateTime={event.occurredAt}>{clock.format(date)}</time>
      ) : (
        "Unknown time"
      ),
    }
    const group = groups.get(label)
    if (group) group.push(item)
    else groups.set(label, [item])
  }

  return (
    <div className="identity-activity">
      {Array.from(groups, ([label, items]) => (
        <section
          className="identity-activity-group"
          key={label}
          aria-label={label}
        >
          <h3>{label}</h3>
          <Timeline items={items} />
        </section>
      ))}
      {totalPages > 1 && (
        <div className="identity-activity-footer">
          <span role="status">
            <span className="sr-only">Events </span>
            {start + 1}–{end} of {events.length}
          </span>
          <Pagination
            page={page}
            total={totalPages}
            onPageChange={setPage}
            label="Security activity pages"
          />
        </div>
      )}
    </div>
  )
}
