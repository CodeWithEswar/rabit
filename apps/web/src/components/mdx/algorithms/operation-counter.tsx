"use client"

import type { MetricCounts } from "@rabit/algorithm-engine"
import { InsetPanel, ResponsiveGrid, Text } from "@rabit/ui"

export function OperationCounter({
  metrics,
  showShifts = false,
  showAuxiliary = false,
  isSearch = false,
}: {
  metrics: MetricCounts
  showShifts?: boolean
  showAuxiliary?: boolean
  isSearch?: boolean
}) {
  if (isSearch) {
    if (metrics.endpointProbes > 0 || metrics.jumpSize > 0) {
      return (
        <ResponsiveGrid minimum={115} gap={8}>
          <InsetPanel>
            <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
              Block probes
            </Text>
            <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.endpointProbes}</div>
          </InsetPanel>
          <InsetPanel>
            <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
              Scan probes
            </Text>
            <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.scanProbes}</div>
          </InsetPanel>
          <InsetPanel>
            <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
              Jump size
            </Text>
            <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.jumpSize}</div>
          </InsetPanel>
          <InsetPanel>
            <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
              Value comparisons
            </Text>
            <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.comparisons}</div>
          </InsetPanel>
        </ResponsiveGrid>
      )
    }
    if (metrics.probes > 0 || metrics.eliminatedElements > 0 || metrics.boundaryUpdates > 0) {
      return (
        <ResponsiveGrid minimum={115} gap={8}>
          <InsetPanel>
            <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
              Probes
            </Text>
            <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.probes}</div>
          </InsetPanel>
          <InsetPanel>
            <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
              Value comparisons
            </Text>
            <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.comparisons}</div>
          </InsetPanel>
          <InsetPanel>
            <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
              Eliminated
            </Text>
            <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.eliminatedElements}</div>
          </InsetPanel>
          <InsetPanel>
            <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
              Bound moves
            </Text>
            <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.boundaryUpdates}</div>
          </InsetPanel>
        </ResponsiveGrid>
      )
    }
    return (
      <ResponsiveGrid minimum={115} gap={8}>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Comparisons
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.comparisons}</div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Visited elements
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.visitedElements}</div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Matches found
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.matchesFound}</div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Early exit
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.earlyExit ? "Yes" : "No"}
          </div>
        </InsetPanel>
      </ResponsiveGrid>
    )
  }

  return (
    <ResponsiveGrid minimum={115} gap={8}>
      <InsetPanel>
        <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
          Comparisons
        </Text>
        <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.comparisons}</div>
      </InsetPanel>
      {showShifts ? (
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Shifts
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.shifts}</div>
        </InsetPanel>
      ) : (
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Swaps
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.swaps}</div>
        </InsetPanel>
      )}
      <InsetPanel>
        <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
          Array writes
        </Text>
        <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.writes}</div>
      </InsetPanel>
      {showAuxiliary && (
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Aux units / writes
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {Math.max(metrics.auxiliaryStorageUnits, metrics.auxiliaryWrites)}
          </div>
        </InsetPanel>
      )}
    </ResponsiveGrid>
  )
}
