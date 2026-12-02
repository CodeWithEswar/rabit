"use client"

import { HelpTooltip, Text } from "@rabit/ui"
import type { ReactNode } from "react"

export function AlgorithmCardHeader({
  title,
  as = "strong",
  meta,
  badge,
  helpTitle,
  helpDescription,
  helpLabel,
  helpContent,
}: {
  title: ReactNode
  as?: "strong" | "h2" | "h3"
  meta?: ReactNode
  badge?: ReactNode
  helpTitle?: ReactNode
  helpDescription: ReactNode
  helpLabel?: string
  helpContent?: ReactNode
}) {
  return (
    <div className="rabit-card-head-row">
      <div className="rabit-card-head-main">
        {as === "h2" ? (
          <Text variant="section" as="h2" style={{ margin: 0 }}>
            {title}
          </Text>
        ) : as === "h3" ? (
          <Text variant="subsection" as="h3" style={{ margin: 0 }}>
            {title}
          </Text>
        ) : (
          <strong className="rabit-card-head-title">{title}</strong>
        )}
        {(meta || badge) && (
          <div className="rabit-card-head-sub">
            {badge}
            {meta && <span className="rabit-card-head-meta">{meta}</span>}
          </div>
        )}
      </div>
      <HelpTooltip
        title={helpTitle ?? title}
        description={helpDescription}
        label={helpLabel}
        side="bottom"
        align="end"
        className="rabit-bs-help-btn"
      >
        {helpContent}
      </HelpTooltip>
    </div>
  )
}
