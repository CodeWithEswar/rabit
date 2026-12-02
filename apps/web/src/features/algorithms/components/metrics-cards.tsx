"use client"

import {
  METRIC_DEFINITIONS,
  type MetricCounts,
  type MetricKey,
} from "@rabit/algorithm-engine"

export function MetricsCards({
  metricKeys,
  metrics,
}: {
  metricKeys: readonly MetricKey[]
  metrics: Readonly<MetricCounts>
}) {
  return (
    <section aria-label="Execution metrics">
      <div className="rabit-algo-metrics-grid">
        {metricKeys.map((key) => {
          const meta = METRIC_DEFINITIONS[key]
          const value = metrics[key] ?? 0
          return (
            <div
              key={key}
              className="rabit-algo-metric-card"
              title={meta.description}
            >
              <span className="rabit-algo-kicker">{meta.label}</span>
              <span
                className="rabit-algo-metric-val"
                data-testid={`metric-${key}`}
              >
                {value.toLocaleString()}
              </span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
