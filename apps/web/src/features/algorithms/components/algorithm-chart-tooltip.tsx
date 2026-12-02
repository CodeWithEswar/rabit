"use client"

export const ALGO_CHART_CURSOR = {
  fill: "color-mix(in srgb, var(--foreground) 6%, transparent)",
  radius: 8,
} as const

export const ALGO_CHART_AXIS_TICK = {
  fontSize: 11,
  fill: "var(--text-secondary)",
} as const

export interface AlgorithmChartTooltipPayloadItem {
  name?: string | number
  value?: string | number | readonly (string | number)[]
  color?: string
  dataKey?: unknown
  payload?: Record<string, unknown>
}

export interface AlgorithmChartTooltipProps {
  active?: boolean
  label?: string | number
  payload?: readonly AlgorithmChartTooltipPayloadItem[]
  formatTitle?: (
    label: string | number | undefined,
    datum: Record<string, unknown> | undefined,
  ) => { title: string; badge?: string }
  accentColor?: string
}

export function AlgorithmBarGradients({ idPrefix }: { idPrefix: string }) {
  return (
    <defs>
      <linearGradient id={`${idPrefix}-primary`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="var(--viz-state-active, #3b82f6)" stopOpacity={0.96} />
        <stop offset="100%" stopColor="var(--viz-state-active, #3b82f6)" stopOpacity={0.62} />
      </linearGradient>
      <linearGradient id={`${idPrefix}-highlight`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="var(--viz-state-key, #8b5cf6)" stopOpacity={0.98} />
        <stop offset="100%" stopColor="var(--viz-state-key, #8b5cf6)" stopOpacity={0.66} />
      </linearGradient>
      <linearGradient id={`${idPrefix}-secondary`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="var(--accent-secondary, #71717a)" stopOpacity={0.92} />
        <stop offset="100%" stopColor="var(--accent-secondary, #71717a)" stopOpacity={0.56} />
      </linearGradient>
      <linearGradient id={`${idPrefix}-muted`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="var(--border-strong, #52525b)" stopOpacity={0.55} />
        <stop offset="100%" stopColor="var(--border-strong, #52525b)" stopOpacity={0.25} />
      </linearGradient>
    </defs>
  )
}

export function AlgorithmChartTooltip({
  active,
  label,
  payload,
  formatTitle,
}: AlgorithmChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null

  const firstDatum = payload[0]?.payload
  const header = formatTitle
    ? formatTitle(label, firstDatum)
    : { title: label !== undefined ? String(label) : "" }

  return (
    <div
      style={{
        minWidth: 148,
        padding: "0.52rem 0.72rem",
        borderRadius: "var(--radius-md, 10px)",
        border: "1px solid var(--border-strong, var(--border))",
        background: "color-mix(in srgb, var(--popover, var(--surface-elevated)) 94%, transparent)",
        backdropFilter: "blur(8px)",
        boxShadow: "var(--shadow-elevated, 0 10px 28px rgba(0, 0, 0, 0.22))",
        color: "var(--foreground)",
        display: "flex",
        flexDirection: "column",
        gap: "0.38rem",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
          paddingBottom: "0.28rem",
          borderBottom: "1px solid var(--border)",
          fontSize: "0.75rem",
          fontWeight: 650,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <span>{header.title}</span>
        {header.badge ? (
          <span
            style={{
              fontSize: "0.66rem",
              fontWeight: 600,
              padding: "0.08rem 0.36rem",
              borderRadius: "999px",
              background: "var(--surface-recessed, var(--surface))",
              border: "1px solid var(--border)",
              color: "var(--text-secondary)",
            }}
          >
            {header.badge}
          </span>
        ) : null}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.24rem" }}>
        {payload.map((entry, idx) => {
          const isHighlight = Boolean(firstDatum && firstDatum.active === true)
          const dotColor =
            isHighlight && payload.length === 1
              ? "var(--viz-state-key, #8b5cf6)"
              : entry.color && !entry.color.startsWith("url(")
                ? entry.color
                : idx === 0
                  ? "var(--viz-state-active, #3b82f6)"
                  : "var(--viz-state-key, #8b5cf6)"
          const formattedVal = Array.isArray(entry.value)
            ? entry.value.join(" – ")
            : typeof entry.value === "number"
              ? entry.value.toLocaleString()
              : String(entry.value ?? "—")
          const safeKey =
            typeof entry.dataKey === "string" || typeof entry.dataKey === "number"
              ? String(entry.dataKey)
              : String(idx)
          const seriesLabel =
            entry.name !== undefined
              ? String(entry.name)
              : typeof entry.dataKey === "string" || typeof entry.dataKey === "number"
                ? String(entry.dataKey)
                : "Value"
          return (
            <div
              key={safeKey}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.75rem",
                fontSize: "0.74rem",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.38rem",
                  color: "var(--text-secondary)",
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "999px",
                    background: dotColor,
                    flexShrink: 0,
                  }}
                />
                {seriesLabel}
              </span>
              <strong style={{ color: "var(--foreground)", fontWeight: 700 }}>
                {formattedVal}
              </strong>
            </div>
          )
        })}
      </div>
    </div>
  )
}
