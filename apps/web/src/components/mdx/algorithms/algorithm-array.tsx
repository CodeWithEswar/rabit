import { Badge, Card, CardContent, Stack, Text } from "@rabit/ui"

export interface StaticArrayItem {
  value: number | string | null
  tag?: string
  state?: "default" | "active" | "comparing" | "sorted" | "hole" | "pivot" | "buffer"
  pointer?: string
}

const STATE_STYLES: Readonly<Record<string, { border: string; background: string }>> = {
  default: { border: "var(--border)", background: "var(--surface)" },
  active: { border: "var(--viz-state-active, #3b82f6)", background: "color-mix(in srgb, #3b82f6 12%, var(--surface))" },
  comparing: { border: "var(--viz-state-comparing, #eab308)", background: "color-mix(in srgb, #eab308 14%, var(--surface))" },
  sorted: { border: "var(--viz-state-sorted, #10b981)", background: "color-mix(in srgb, #10b981 12%, var(--surface))" },
  hole: { border: "var(--viz-state-comparing, #f59e0b)", background: "transparent" },
  pivot: { border: "var(--accent, #8b5cf6)", background: "color-mix(in srgb, #8b5cf6 14%, var(--surface))" },
  buffer: { border: "var(--border-strong)", background: "var(--surface-recessed)" },
}

export function AlgorithmArray({
  caption,
  items,
}: {
  caption?: string
  items: readonly StaticArrayItem[]
}) {
  return (
    <Card variant="framed" style={{ marginBlock: "0.9rem" }}>
      <CardContent style={{ padding: "0.85rem 1rem" }}>
        <Stack gap={12}>
          {caption && (
            <Text variant="caption" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
              {caption}
            </Text>
          )}
          <div
            className="scroll-region"
            style={{ paddingBottom: "0.25rem" }}
          >
            <div
              style={{
                display: "inline-flex",
                flexWrap: "nowrap",
                gap: "0.55rem",
                minWidth: "max-content",
              }}
              role="list"
              aria-label={caption ?? "Array state diagram"}
            >
              {items.map((item, idx) => {
                const tone = STATE_STYLES[item.state ?? "default"] ?? STATE_STYLES.default!
                return (
                  <div
                    key={`${idx}-${item.tag ?? item.value}`}
                    role="listitem"
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "0.25rem",
                      minWidth: 50,
                      flexShrink: 0,
                    }}
                  >
                    <span style={{ fontSize: "0.68rem", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>
                      [{idx}]
                    </span>
                    <div
                      style={{
                        minWidth: 48,
                        padding: "0.45rem 0.6rem",
                        borderRadius: 8,
                        border: `1.5px ${item.state === "hole" ? "dashed" : "solid"} ${tone.border}`,
                        background: tone.background,
                        textAlign: "center",
                        fontWeight: 700,
                        fontSize: "0.92rem",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {item.value === null ? "∅" : item.value}
                      {item.tag && (
                        <sub style={{ fontSize: "0.68rem", marginLeft: 2, opacity: 0.85 }}>
                          {item.tag}
                        </sub>
                      )}
                    </div>
                    {item.pointer && (
                      <Badge tone="information" style={{ whiteSpace: "nowrap" }}>
                        {item.pointer}
                      </Badge>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}
