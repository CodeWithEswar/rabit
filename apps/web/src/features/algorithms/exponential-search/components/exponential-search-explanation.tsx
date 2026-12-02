"use client"

import {
  verifyExponentialSearchInvariants,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import { Badge, InsetPanel, Stack, Text } from "@rabit/ui"

export function ExponentialSearchExplanation({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const exp = state.exponentialSearchState
  const checks = exp
    ? verifyExponentialSearchInvariants(
        state.items.map((item) => item.value),
        exp,
      )
    : []

  return (
    <Stack gap={12}>
      <InsetPanel>
        <Stack gap={8}>
          <Text variant="small">
            <strong>How Exponential Search works</strong>
          </Text>
          <Text variant="small" style={{ color: "var(--text-secondary)" }}>
            Stage 1 checks index <code>0</code> and doubles an expansion index{" "}
            <code>1 -&gt; 2 -&gt; 4 -&gt; 8 -&gt; ...</code> while{" "}
            <code>a[bound] &lt; target</code>. Stage 2 delegates the tight
            interval <code>[floor(bound / 2) + 1, min(bound, n - 1)]</code>{" "}
            directly to bounded Binary Search without copying slices.
          </Text>
        </Stack>
      </InsetPanel>

      {checks.length > 0 && (
        <InsetPanel>
          <Stack gap={8}>
            <Text variant="small">
              <strong>Live invariant verification</strong>
            </Text>
            <Stack gap={8}>
              {checks.map((chk) => (
                <div key={chk.code} className="rabit-invariant-check">
                  <Badge tone={chk.ok ? "success" : "danger"}>
                    {chk.ok ? "PASS" : "FAIL"}
                  </Badge>
                  <span>{chk.message}</span>
                </div>
              ))}
            </Stack>
          </Stack>
        </InsetPanel>
      )}
    </Stack>
  )
}
