import type { ReactNode } from "react"

export function AptitudeMetric({
  label,
  value,
}: {
  label: string
  value: ReactNode
}) {
  return (
    <div className="rabit-apt-metric">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
