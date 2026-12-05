"use client"

import {
  generateExecutionTrace,
  type MetricCounts,
} from "@rabit/algorithm-engine"
import { InsetPanel, ResponsiveGrid, Text } from "@rabit/ui"
import {
  buildAlgorithmInputForDoc,
  resolveValidatedAlgorithm,
} from "./helpers"

export function OperationCounter({
  metrics: providedMetrics,
  showShifts = false,
  showAuxiliary = false,
  isSearch = false,
  algorithmId,
  preset,
}: {
  metrics?: MetricCounts
  showShifts?: boolean
  showAuxiliary?: boolean
  isSearch?: boolean
  algorithmId?: string
  preset?: string
}) {
  let metrics = providedMetrics
  if (!metrics && algorithmId) {
    const def = resolveValidatedAlgorithm({ algorithmId, preset })
    const input = buildAlgorithmInputForDoc(def, preset)
    const out = generateExecutionTrace(def, input, {
      seed: 1337,
      limits: { maxTraceEvents: 6000 },
    })
    metrics = out.ok ? out.trace.finalMetrics : def.createInitialState(input, 1337).metrics
  }
  if (!metrics) return null

  if (
    algorithmId === "linked-list-traversal" ||
    algorithmId === "linked-list-insertion" ||
    algorithmId === "linked-list-deletion" ||
    algorithmId === "linked-list-reversal"
  ) {
    const thirdLabel =
      algorithmId === "linked-list-deletion"
        ? "Releases"
        : algorithmId === "linked-list-reversal"
          ? "Recursive calls"
          : algorithmId === "linked-list-insertion"
            ? "Allocations"
            : "Current reads"
    const thirdValue =
      algorithmId === "linked-list-deletion"
        ? metrics.nodeReleases
        : algorithmId === "linked-list-reversal"
          ? metrics.recursiveCalls
          : algorithmId === "linked-list-insertion"
            ? metrics.nodeAllocations
            : metrics.pointerMovements
    return (
      <ResponsiveGrid minimum={115} gap={8}>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Visited nodes
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.visitedElements}</div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Link reads
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.referenceReads}</div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Link writes
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.referenceWrites}</div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            {thirdLabel}
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{thirdValue}</div>
        </InsetPanel>
      </ResponsiveGrid>
    )
  }

  if (algorithmId === "dutch-national-flag") {
    return (
      <ResponsiveGrid minimum={115} gap={8}>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Reads / Writes
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.reads} / {metrics.writes}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Phys Swaps / Skips
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.physicalSwaps} / {metrics.skippedSelfSwaps}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Comparisons / Iter
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.comparisons} / {metrics.iterations}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Pointer Moves
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.pointerMovements}
          </div>
        </InsetPanel>
      </ResponsiveGrid>
    )
  }
  if (algorithmId === "kadane") {
    return (
      <ResponsiveGrid minimum={115} gap={8}>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Reads / Additions
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.reads} / {metrics.additions}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Transition / Best Cmp
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.transitionComparisons} / {metrics.globalBestComparisons}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Restarts / Extends
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.restartDecisions} / {metrics.extensionDecisions}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Best Updates
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.bestUpdates}
          </div>
        </InsetPanel>
      </ResponsiveGrid>
    )
  }
  if (algorithmId === "sliding-window") {
    return (
      <ResponsiveGrid minimum={115} gap={8}>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Reads / Writes
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.reads} / {metrics.outputWrites}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Adds / Subs
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.additions} / {metrics.subtractions}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Queue / Comparisons
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.queueOperations} / {metrics.comparisons}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Best Updates
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.bestUpdates}
          </div>
        </InsetPanel>
      </ResponsiveGrid>
    )
  }
  if (algorithmId === "two-pointers") {
    return (
      <ResponsiveGrid minimum={115} gap={8}>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Reads / Writes
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.reads} / {metrics.writes}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Comparisons / Swaps
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.comparisons} / {metrics.swaps}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Pointer Moves
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.pointerMovements}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Eliminated / Skips
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.eliminatedElements} / {metrics.duplicateSkips}
          </div>
        </InsetPanel>
      </ResponsiveGrid>
    )
  }
  if (algorithmId === "difference-array") {
    return (
      <ResponsiveGrid minimum={115} gap={8}>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Input / Diff Reads
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.inputReads} / {metrics.differenceReads}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Adds / Subs
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.additions} / {metrics.subtractions}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Diff / Boundary Writes
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.differenceWrites} / {metrics.boundaryWrites}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Output Writes
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.outputWrites}
          </div>
        </InsetPanel>
      </ResponsiveGrid>
    )
  }

  if (algorithmId === "suffix-sum") {
    return (
      <ResponsiveGrid minimum={115} gap={8}>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Input / Suffix Reads
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.inputReads} / {metrics.suffixReads}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Adds / Subs
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.additions} / {metrics.subtractions}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Suffix Writes / Sentinels
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.suffixWrites} / {metrics.sentinelWrites}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Mults / Queries
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.multiplications} / {metrics.rangeQueriesCompleted}
          </div>
        </InsetPanel>
      </ResponsiveGrid>
    )
  }

  if (algorithmId === "prefix-sum") {
    return (
      <ResponsiveGrid minimum={115} gap={8}>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Input / Prefix Reads
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.inputReads} / {metrics.prefixReads}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Additions / Subtractions
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.additions} / {metrics.subtractions}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Prefix Writes / Sentinels
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.prefixWrites} / {metrics.sentinelWrites}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Queries / Matches
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.rangeQueriesCompleted} / {metrics.matchesCounted}
          </div>
        </InsetPanel>
      </ResponsiveGrid>
    )
  }

  if (algorithmId === "array-rotation") {
    return (
      <ResponsiveGrid minimum={115} gap={8}>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Reads / Writes
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.reads} / {metrics.writes}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Swaps / Shifts
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.swaps} / {metrics.shifts}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Cycles / GCD Ops
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.completedCycles} / {metrics.gcdRemainderOperations}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Temp / Aux Writes
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.tempAssignments} / {metrics.auxiliaryWrites}
          </div>
        </InsetPanel>
      </ResponsiveGrid>
    )
  }

  if (algorithmId === "array-reversal") {
    return (
      <ResponsiveGrid minimum={115} gap={8}>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Swaps
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.swaps}</div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Reads / Writes
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.reads} / {metrics.writes}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Temp / Aux Writes
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.tempAssignments} / {metrics.auxiliaryWrites}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Finalized / Calls
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.finalizedElements} / {metrics.recursiveCalls}
          </div>
        </InsetPanel>
      </ResponsiveGrid>
    )
  }

  if (algorithmId === "array-deletion") {
    return (
      <ResponsiveGrid minimum={115} gap={8}>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Shifts / Comps
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.shifts} / {metrics.comparisons}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Reads / Writes
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.reads} / {metrics.writes}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Slot clears
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.slotClears}</div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Removed / Allocs
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.removedElements} / {metrics.allocationCount}
          </div>
        </InsetPanel>
      </ResponsiveGrid>
    )
  }

  if (algorithmId === "array-insertion") {
    return (
      <ResponsiveGrid minimum={115} gap={8}>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Shifts
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.shifts}</div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Element reads
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.reads}</div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Element writes
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.writes}</div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Relocations / Allocs
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.relocationCopies} / {metrics.allocationCount}
          </div>
        </InsetPanel>
      </ResponsiveGrid>
    )
  }

  if (algorithmId === "array-traversal") {
    return (
      <ResponsiveGrid minimum={115} gap={8}>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Array reads
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.reads}</div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Visited elements
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.visitedElements}</div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Accumulator ops
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
            {metrics.accumulatorAdditions + metrics.comparisons}
          </div>
        </InsetPanel>
        <InsetPanel>
          <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
            Array writes
          </Text>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.writes}</div>
        </InsetPanel>
      </ResponsiveGrid>
    )
  }

  if (isSearch) {
    if (
      algorithmId === "hash-based-search" ||
      metrics.hashEvaluations > 0 ||
      metrics.bucketInspections > 0 ||
      metrics.tableCapacity > 0
    ) {
      return (
        <ResponsiveGrid minimum={115} gap={8}>
          <InsetPanel>
            <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
              Hash h(k) evals
            </Text>
            <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.hashEvaluations}</div>
          </InsetPanel>
          <InsetPanel>
            <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
              Bucket probes
            </Text>
            <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.bucketInspections}</div>
          </InsetPanel>
          <InsetPanel>
            <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
              Collisions
            </Text>
            <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.collisionProbes}</div>
          </InsetPanel>
          <InsetPanel>
            <Text variant="caption" as="span" style={{ color: "var(--text-secondary)" }}>
              Table size m
            </Text>
            <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{metrics.tableCapacity}</div>
          </InsetPanel>
        </ResponsiveGrid>
      )
    }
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
