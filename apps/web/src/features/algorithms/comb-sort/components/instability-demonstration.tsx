"use client"

import { Badge, Button, Card, CardContent, CardHeader, InsetPanel, Stack, Text } from "@rabit/ui"

export function CombInstabilityDemonstration({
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
            <span className="rabit-algo-kicker">Stability Counterexample · Nonadjacent Swaps</span>
            <h3 style={{ margin: "0.2rem 0 0", fontSize: "1rem", fontWeight: 650 }}>
              How [2A, 2B, 1] Becomes [1, 2B, 2A] Under Shrink Factor 1.3
            </h3>
          </div>
          <Badge tone="warning">Unstable (nonadjacent exchange)</Badge>
        </div>
      </CardHeader>

      <CardContent>
        <Stack gap={12}>
          <Text variant="small" as="p" style={{ margin: 0, color: "var(--text-secondary)" }}>
            Consider duplicate-tagged array <code>[2A(#0), 2B(#1), 1(#2)]</code> with{" "}
            <code>shrinkFactor = 1.3</code>:
          </Text>

          <InsetPanel>
            <Stack gap={8}>
              <div style={{ fontSize: "0.82rem" }}>
                <strong>1. Initial gap n = 3 &rarr; floor(3 / 1.3) = 2 (Pass 1):</strong> Comb Sort
                compares index <code>0 (2A)</code> with index <code>2 (1)</code>, skipping{" "}
                <code>2B</code> at index <code>1</code>.
              </div>
              <div style={{ fontSize: "0.82rem" }}>
                <strong>2. Nonadjacent swap (distance = 2):</strong> Since <code>2A &gt; 1</code>,{" "}
                <code>2A</code> and <code>1</code> exchange directly:{" "}
                <code>[1(#2), 2B(#1), 2A(#0)]</code>.
              </div>
              <div style={{ fontSize: "0.82rem" }}>
                <strong>3. Gap = 1 convergence pass (Pass 2):</strong> Adjacent checks{" "}
                <code>1 &gt; 2B</code> (false) and <code>2B &gt; 2A</code> (false) perform zero
                swaps — equal keys remain permanently inverted as <strong>[1, 2B, 2A]</strong>!
              </div>
            </Stack>
          </InsetPanel>

          {onLoadInstabilityDemo && (
            <div>
              <Button type="button" size="sm" variant="primary" onClick={onLoadInstabilityDemo}>
                Load [2, 2, 1] instability fixture
              </Button>
            </div>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}
