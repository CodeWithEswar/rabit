import { BrandImage } from "./brand-image"

export function RabitMcpMark({
  size = 40,
  className,
}: {
  size?: number
  className?: string
}) {
  return (
    <span
      className={className}
      style={{
        display: "inline-grid",
        placeItems: "center",
        inlineSize: size,
        blockSize: size,
        borderRadius: "var(--radius-lg)",
        border: "1px solid var(--border-strong)",
        background: "var(--surface-elevated)",
        boxShadow: "var(--shadow-bevel)",
        position: "relative",
        flex: "none",
      }}
      aria-hidden="true"
    >
      <BrandImage name="logo" decorative size="sm" />
    </span>
  )
}
