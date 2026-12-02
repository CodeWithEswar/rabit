"use client"

import {
  verifyInterpolationSearchInvariants,
  type UniversalVisualizationState,
} from "@rabit/algorithm-engine"
import { Badge, InsetPanel, Stack, Text } from "@rabit/ui"

export function InterpolationSearchExplanation({
  state,
}: {
  state: UniversalVisualizationState
}) {
  const interp = state.interpolationSearchState
  const checks = interp
    ? verifyInterpolationSearchInvariants(
        state.items.map((item) => item.value),
        interp,
      )
    : []

  return (
    <Stack gap={12}>
      <InsetPanel>
        <Stack gap={8}>
          <Text variant="small">
            <strong>How Interpolation Search works</strong>
          </Text>
          <Text variant="small" style={{ color: "var(--text-secondary)" }}>
            Instead of inspecting the fixed index midpoint like Binary Search,
            Interpolation Search fits a linear secant line through{" "}
            <code>(low, a[low])</code> and <code>(high, a[high])</code> to
            estimate where <code>target</code> should sit proportional to its
            numeric value.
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
