import { Card, CardContent, Stack } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import type { ReactNode } from "react"

export function LearningObjectives({
  objectives = [],
  children,
}: {
  objectives?: readonly string[]
  children?: ReactNode
}) {
  if (!objectives.length && !children) return null
  return (
    <Card variant="framed" style={{ marginBlock: "0.9rem" }} aria-label="Learning objectives">
      <CardContent style={{ padding: "0.9rem 1.05rem" }}>
        <Stack gap={8}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
            <Icon name="check" size={16} />
            <strong style={{ fontSize: "0.9rem", color: "var(--foreground)" }}>
              What you will master
            </strong>
          </div>
          {objectives.length > 0 && (
            <ul style={{ margin: 0, paddingLeft: "1.25rem", color: "var(--text-secondary)" }}>
              {objectives.map((item) => (
                <li key={item} style={{ fontSize: "0.88rem", lineHeight: 1.55 }}>
                  {item}
                </li>
              ))}
            </ul>
          )}
          {children}
        </Stack>
      </CardContent>
    </Card>
  )
}
