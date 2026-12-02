"use client"

import {
  verifyJumpSearchInvariants,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import { Badge, Card, CardContent, CardHeader, InsetPanel, Stack, Text } from "@rabit/ui"

export function JumpSearchExplanation({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const js = state.jumpSearchState
  const invariants = js
    ? verifyJumpSearchInvariants(
        state.items.map((item) => item.value),
        js,
      )
    : []

  return (
    <Stack gap={12}>
      <Card variant="framed">
        <CardHeader>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
            <strong>How Jump Search works</strong>
            <Badge tone="information">{js?.phase ?? "ready"}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <Text variant="small">
              {state.lastExplanation ||
                "Jump Search partitions a sorted array into fixed-width blocks [start, end), compares each block endpoint against target using strict array[end - 1] < target, and scans only the single candidate block linearly."}
            </Text>
            <InsetPanel>
              <Stack gap={4}>
                <strong style={{ fontSize: "0.82rem" }}>
                  Why strict &lt; preserves duplicates
                </strong>
                <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                  If a block endpoint satisfies a[end - 1] === target, a naive &lt;= check would skip
                  that block and miss the earliest occurrence. Testing a[end - 1] &lt; target stops at
                  the first block whose endpoint reaches or exceeds target, then scans left to right.
                </Text>
              </Stack>
            </InsetPanel>
          </Stack>
        </CardContent>
      </Card>

      {invariants.length > 0 && (
        <Card variant="framed">
          <CardHeader>
            <strong>Runtime Invariants</strong>
          </CardHeader>
          <CardContent>
            <Stack gap={8}>
              {invariants.map((inv) => (
                <div
                  key={inv.code}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.5rem",
                    fontSize: "0.82rem",
                  }}
                >
                  <span>{inv.message}</span>
                  <Badge tone={inv.ok ? "success" : "warning"}>
                    {inv.ok ? "Holds" : "Check"}
                  </Badge>
                </div>
              ))}
            </Stack>
          </CardContent>
        </Card>
      )}
    </Stack>
  )
}
