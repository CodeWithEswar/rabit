"use client"

import { Badge, Button, Card, CardContent, CardHeader, InsetPanel, Stack, Text } from "@rabit/ui"

export function StabilityDemonstrationPanel({
  onLoadInstabilityDemo,
}: {
  onLoadInstabilityDemo?: () => void
}) {
  return (
    <Card variant="framed">
      <CardHeader>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <div>
            <span className="rabit-algo-kicker">Stability Counterexample · Equal Key Inversion</span>
            <h3 style={{ margin: "0.2rem 0 0", fontSize: "1rem", fontWeight: 650 }}>
              Why Long-Distance Gap Shifts Break Relative Order
            </h3>
          </div>
          <Badge tone="warning">Unstable (even with strict &gt;)</Badge>
        </div>
      </CardHeader>

      <CardContent>
        <Stack gap={12}>
          <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
            Consider tagged input <code>[2A(#0), 2B(#1), 1(#2), 3(#3)]</code> with Shell halving
            gaps <code>[2, 1]</code>:
          </Text>

          <InsetPanel>
            <Stack gap={8}>
              <div style={{ fontSize: "0.82rem" }}>
                <strong>1. Initial tagged array:</strong>{" "}
                <code>[2A(#0), 2B(#1), 1(#2), 3(#3)]</code> (2A precedes 2B)
              </div>
              <div style={{ fontSize: "0.82rem" }}>
                <strong>2. During gap h = 2:</strong> Remainder group{" "}
                <code>G0 = [idx 0, idx 2] = [2A, 1]</code> ignores <code>2B</code> at{" "}
                <code>idx 1</code> (which belongs to <code>G1</code>). Extracting <code>1</code>{" "}
                shifts <code>2A</code> stride +2 directly to index <code>2</code>:{" "}
                <code>[1(#2), 2B(#1), 2A(#0), 3(#3)]</code>.
              </div>
              <div style={{ fontSize: "0.82rem" }}>
                <strong>3. After final gap h = 1:</strong>{" "}
                <code>[1(#2), 2B(#1), 2A(#0), 3(#3)]</code> — strict <code>&gt;</code> never
                re-orders equal keys <code>2B</code> and <code>2A</code>, leaving <strong>#1 before #0</strong>!
              </div>
            </Stack>
          </InsetPanel>

          {onLoadInstabilityDemo && (
            <div>
              <Button type="button" size="sm" variant="primary" onClick={onLoadInstabilityDemo}>
                Load instability fixture [2, 2, 1, 3]
              </Button>
            </div>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}
