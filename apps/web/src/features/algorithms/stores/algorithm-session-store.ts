"use client"

import type {
  PlaybackSpeed,
  RendererFamily,
  SupportedLanguage,
} from "@rabit/algorithm-engine"
import { create } from "zustand"
import {
  getSupportedVisualizationOptions,
  VISUALIZATION_OPTIONS_REGISTRY,
  type VisualizationOptionId,
} from "../config/visualization-options"

export type WorkspaceViewMode =
  "balanced" | "visualization" | "code" | "inspector"

export type MobileWorkspaceTab =
  "visual" | "groups" | "sweeps" | "gaps" | "code" | "inspect" | "learn"

const PREF_STORAGE_KEY = "rabit.algorithm-builder.prefs.v1"

export type VisualizationOptionMap = Partial<
  Record<VisualizationOptionId, boolean>
>

interface PersistedPreferences {
  speed: PlaybackSpeed
  preferredRenderer: RendererFamily
  preferredRendererByAlgorithm: Record<string, RendererFamily>
  selectedLanguage: SupportedLanguage
  viewMode: WorkspaceViewMode
  pauseAtCheckpoints: boolean
  sharedVisualizationPrefs: VisualizationOptionMap
  algorithmVisualizationPrefs: Record<string, VisualizationOptionMap>
}

const DEFAULT_PREFERENCES: PersistedPreferences = {
  speed: 1,
  preferredRenderer: "array-bars",
  preferredRendererByAlgorithm: {},
  selectedLanguage: "typescript",
  viewMode: "balanced",
  pauseAtCheckpoints: false,
  sharedVisualizationPrefs: {},
  algorithmVisualizationPrefs: {},
}

function readStoredPreferences(): PersistedPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES
  try {
    const raw = window.localStorage.getItem(PREF_STORAGE_KEY)
    if (!raw) return DEFAULT_PREFERENCES
    const parsed = JSON.parse(raw) as Partial<PersistedPreferences>
    return {
      speed: parsed.speed ?? DEFAULT_PREFERENCES.speed,
      preferredRenderer:
        parsed.preferredRenderer ?? DEFAULT_PREFERENCES.preferredRenderer,
      preferredRendererByAlgorithm: parsed.preferredRendererByAlgorithm ?? {},
      selectedLanguage:
        parsed.selectedLanguage ?? DEFAULT_PREFERENCES.selectedLanguage,
      viewMode: parsed.viewMode ?? DEFAULT_PREFERENCES.viewMode,
      pauseAtCheckpoints: Boolean(parsed.pauseAtCheckpoints),
      sharedVisualizationPrefs: parsed.sharedVisualizationPrefs ?? {},
      algorithmVisualizationPrefs: parsed.algorithmVisualizationPrefs ?? {},
    }
  } catch {
    return DEFAULT_PREFERENCES
  }
}

function extractPersistedPreferences(
  state: PersistedPreferences,
): PersistedPreferences {
  return {
    speed: state.speed,
    preferredRenderer: state.preferredRenderer,
    preferredRendererByAlgorithm: state.preferredRendererByAlgorithm,
    selectedLanguage: state.selectedLanguage,
    viewMode: state.viewMode,
    pauseAtCheckpoints: state.pauseAtCheckpoints,
    sharedVisualizationPrefs: state.sharedVisualizationPrefs,
    algorithmVisualizationPrefs: state.algorithmVisualizationPrefs,
  }
}

function persistPreferences(prefs: PersistedPreferences) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(PREF_STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export function resolveVisualizationOptionValue(
  algorithmId: string,
  optionId: VisualizationOptionId,
  state: Pick<
    PersistedPreferences,
    | "pauseAtCheckpoints"
    | "sharedVisualizationPrefs"
    | "algorithmVisualizationPrefs"
  >,
): boolean {
  const def = VISUALIZATION_OPTIONS_REGISTRY[optionId]
  const algoValue = state.algorithmVisualizationPrefs[algorithmId]?.[optionId]
  if (algoValue !== undefined) return algoValue
  if (def.scope === "shared") {
    const sharedValue = state.sharedVisualizationPrefs[optionId]
    if (sharedValue !== undefined) return sharedValue
    if (optionId === "pauseAtCheckpoints") return state.pauseAtCheckpoints
  }
  return def.defaultValue
}

interface AlgorithmSessionStore extends PersistedPreferences {
  hydrated: boolean
  hydrateFromStorage: () => void
  setSpeed: (speed: PlaybackSpeed) => void
  setPreferredRenderer: (renderer: RendererFamily, algorithmId?: string) => void
  setSelectedLanguage: (language: SupportedLanguage) => void
  setViewMode: (mode: WorkspaceViewMode) => void
  setPauseAtCheckpoints: (enabled: boolean) => void
  setVisualizationOption: (
    algorithmId: string,
    optionId: VisualizationOptionId,
    enabled: boolean,
  ) => void
  resetVisualizationOptions: (
    algorithmId: string,
    includePlaybackOptions?: boolean,
  ) => void
}

export const useAlgorithmSessionStore = create<AlgorithmSessionStore>(
  (set, get) => ({
    ...DEFAULT_PREFERENCES,
    hydrated: false,
    hydrateFromStorage: () => {
      if (get().hydrated) return
      const stored = readStoredPreferences()
      set({ ...stored, hydrated: true })
    },
    setSpeed: (speed) => {
      set({ speed })
      persistPreferences(extractPersistedPreferences({ ...get(), speed }))
    },
    setPreferredRenderer: (preferredRenderer, algorithmId) => {
      const preferredRendererByAlgorithm = algorithmId
        ? {
            ...get().preferredRendererByAlgorithm,
            [algorithmId]: preferredRenderer,
          }
        : get().preferredRendererByAlgorithm
      set({ preferredRenderer, preferredRendererByAlgorithm })
      persistPreferences(
        extractPersistedPreferences({
          ...get(),
          preferredRenderer,
          preferredRendererByAlgorithm,
        }),
      )
    },
    setSelectedLanguage: (selectedLanguage) => {
      set({ selectedLanguage })
      persistPreferences(
        extractPersistedPreferences({ ...get(), selectedLanguage }),
      )
    },
    setViewMode: (viewMode) => {
      set({ viewMode })
      persistPreferences(extractPersistedPreferences({ ...get(), viewMode }))
    },
    setPauseAtCheckpoints: (pauseAtCheckpoints) => {
      const sharedVisualizationPrefs: VisualizationOptionMap = {
        ...get().sharedVisualizationPrefs,
        pauseAtCheckpoints,
      }
      set({ pauseAtCheckpoints, sharedVisualizationPrefs })
      persistPreferences(
        extractPersistedPreferences({
          ...get(),
          pauseAtCheckpoints,
          sharedVisualizationPrefs,
        }),
      )
    },
    setVisualizationOption: (algorithmId, optionId, enabled) => {
      const def = VISUALIZATION_OPTIONS_REGISTRY[optionId]
      const current = get()

      if (def.scope === "algorithm") {
        const nextAlgoPrefs = {
          ...current.algorithmVisualizationPrefs,
          [algorithmId]: {
            ...current.algorithmVisualizationPrefs[algorithmId],
            [optionId]: enabled,
          },
        }
        set({ algorithmVisualizationPrefs: nextAlgoPrefs })
        persistPreferences(
          extractPersistedPreferences({
            ...current,
            algorithmVisualizationPrefs: nextAlgoPrefs,
          }),
        )
        return
      }

      const nextShared: VisualizationOptionMap = {
        ...current.sharedVisualizationPrefs,
        [optionId]: enabled,
      }
      const nextAlgoMap: VisualizationOptionMap = {
        ...(current.algorithmVisualizationPrefs[algorithmId] ?? {}),
      }
      delete nextAlgoMap[optionId]
      const nextAlgoPrefs = {
        ...current.algorithmVisualizationPrefs,
        [algorithmId]: nextAlgoMap,
      }
      const nextPause =
        optionId === "pauseAtCheckpoints" ? enabled : current.pauseAtCheckpoints

      set({
        pauseAtCheckpoints: nextPause,
        sharedVisualizationPrefs: nextShared,
        algorithmVisualizationPrefs: nextAlgoPrefs,
      })
      persistPreferences(
        extractPersistedPreferences({
          ...current,
          pauseAtCheckpoints: nextPause,
          sharedVisualizationPrefs: nextShared,
          algorithmVisualizationPrefs: nextAlgoPrefs,
        }),
      )
    },
    resetVisualizationOptions: (algorithmId, includePlaybackOptions = true) => {
      const current = get()
      const options = getSupportedVisualizationOptions({
        algorithmId,
        includePlaybackOptions,
      })
      const nextAlgoMap: VisualizationOptionMap = {}

      for (const opt of options) {
        if (opt.scope === "shared") {
          const sharedVal =
            opt.id === "pauseAtCheckpoints"
              ? (current.sharedVisualizationPrefs[opt.id] ??
                current.pauseAtCheckpoints)
              : current.sharedVisualizationPrefs[opt.id]
          if (sharedVal !== undefined && sharedVal !== opt.defaultValue) {
            // Preserve other visualizations' shared preferences by pinning this visualization's reset value locally.
            nextAlgoMap[opt.id] = opt.defaultValue
          }
        }
      }

      const nextAlgoPrefs = {
        ...current.algorithmVisualizationPrefs,
        [algorithmId]: nextAlgoMap,
      }
      set({ algorithmVisualizationPrefs: nextAlgoPrefs })
      persistPreferences(
        extractPersistedPreferences({
          ...current,
          algorithmVisualizationPrefs: nextAlgoPrefs,
        }),
      )
    },
  }),
)

export function useVisualizationOption(
  algorithmId: string,
  optionId: VisualizationOptionId,
): boolean {
  return useAlgorithmSessionStore((state) =>
    resolveVisualizationOptionValue(algorithmId, optionId, state),
  )
}

export function useResolvedVisualizationOptions(
  algorithmId: string,
  includePlaybackOptions = false,
): Record<VisualizationOptionId, boolean> {
  const pauseAtCheckpoints = useAlgorithmSessionStore(
    (s) => s.pauseAtCheckpoints,
  )
  const sharedVisualizationPrefs = useAlgorithmSessionStore(
    (s) => s.sharedVisualizationPrefs,
  )
  const algorithmVisualizationPrefs = useAlgorithmSessionStore(
    (s) => s.algorithmVisualizationPrefs[algorithmId],
  )

  const stateSlice = {
    pauseAtCheckpoints,
    sharedVisualizationPrefs,
    algorithmVisualizationPrefs: algorithmVisualizationPrefs
      ? { [algorithmId]: algorithmVisualizationPrefs }
      : {},
  }

  const options = getSupportedVisualizationOptions({
    algorithmId,
    includePlaybackOptions,
  })
  const result: Record<VisualizationOptionId, boolean> = {
    showBlocks: VISUALIZATION_OPTIONS_REGISTRY.showBlocks.defaultValue,
    showJumpPaths: VISUALIZATION_OPTIONS_REGISTRY.showJumpPaths.defaultValue,
    showDistributionGraph:
      VISUALIZATION_OPTIONS_REGISTRY.showDistributionGraph.defaultValue,
    showEstimationLines:
      VISUALIZATION_OPTIONS_REGISTRY.showEstimationLines.defaultValue,
    showExpansionPaths:
      VISUALIZATION_OPTIONS_REGISTRY.showExpansionPaths.defaultValue,
    showDoublingSequence:
      VISUALIZATION_OPTIONS_REGISTRY.showDoublingSequence.defaultValue,
    showCandidateInterval:
      VISUALIZATION_OPTIONS_REGISTRY.showCandidateInterval.defaultValue,
    showBinaryPointers:
      VISUALIZATION_OPTIONS_REGISTRY.showBinaryPointers.defaultValue,
    showFibonacciSequence:
      VISUALIZATION_OPTIONS_REGISTRY.showFibonacciSequence.defaultValue,
    showFibonacciPartition:
      VISUALIZATION_OPTIONS_REGISTRY.showFibonacciPartition.defaultValue,
    showOffsetPointer:
      VISUALIZATION_OPTIONS_REGISTRY.showOffsetPointer.defaultValue,
    showProbeCalculation:
      VISUALIZATION_OPTIONS_REGISTRY.showProbeCalculation.defaultValue,
    showConceptualWindow:
      VISUALIZATION_OPTIONS_REGISTRY.showConceptualWindow.defaultValue,
    showPartitionHistory:
      VISUALIZATION_OPTIONS_REGISTRY.showPartitionHistory.defaultValue,
    showFirstMidpoint:
      VISUALIZATION_OPTIONS_REGISTRY.showFirstMidpoint.defaultValue,
    showSecondMidpoint:
      VISUALIZATION_OPTIONS_REGISTRY.showSecondMidpoint.defaultValue,
    showLowHighPointers:
      VISUALIZATION_OPTIONS_REGISTRY.showLowHighPointers.defaultValue,
    showPartitionBoundaries:
      VISUALIZATION_OPTIONS_REGISTRY.showPartitionBoundaries.defaultValue,
    showPartitionLabels:
      VISUALIZATION_OPTIONS_REGISTRY.showPartitionLabels.defaultValue,
    showComparisonPaths:
      VISUALIZATION_OPTIONS_REGISTRY.showComparisonPaths.defaultValue,
    showPhaseIndicator:
      VISUALIZATION_OPTIONS_REGISTRY.showPhaseIndicator.defaultValue,
    showBuckets: VISUALIZATION_OPTIONS_REGISTRY.showBuckets.defaultValue,
    showHashFormula:
      VISUALIZATION_OPTIONS_REGISTRY.showHashFormula.defaultValue,
    showLoadFactor: VISUALIZATION_OPTIONS_REGISTRY.showLoadFactor.defaultValue,
    showCollisionPath:
      VISUALIZATION_OPTIONS_REGISTRY.showCollisionPath.defaultValue,
    showEliminated: VISUALIZATION_OPTIONS_REGISTRY.showEliminated.defaultValue,
    showIndices: VISUALIZATION_OPTIONS_REGISTRY.showIndices.defaultValue,
    showValues: VISUALIZATION_OPTIONS_REGISTRY.showValues.defaultValue,
    showTraversalPath:
      VISUALIZATION_OPTIONS_REGISTRY.showTraversalPath.defaultValue,
    showVisitedElements:
      VISUALIZATION_OPTIONS_REGISTRY.showVisitedElements.defaultValue,
    showSkippedElements:
      VISUALIZATION_OPTIONS_REGISTRY.showSkippedElements.defaultValue,
    showSimulatedAddresses:
      VISUALIZATION_OPTIONS_REGISTRY.showSimulatedAddresses.defaultValue,
    showEmptySlots: VISUALIZATION_OPTIONS_REGISTRY.showEmptySlots.defaultValue,
    showShiftPaths: VISUALIZATION_OPTIONS_REGISTRY.showShiftPaths.defaultValue,
    showLogicalBoundary:
      VISUALIZATION_OPTIONS_REGISTRY.showLogicalBoundary.defaultValue,
    showCapacityBoundary:
      VISUALIZATION_OPTIONS_REGISTRY.showCapacityBoundary.defaultValue,
    showRemovedElements:
      VISUALIZATION_OPTIONS_REGISTRY.showRemovedElements.defaultValue,
    showReadWritePointers:
      VISUALIZATION_OPTIONS_REGISTRY.showReadWritePointers.defaultValue,
    showRetainedPrefix:
      VISUALIZATION_OPTIONS_REGISTRY.showRetainedPrefix.defaultValue,
    showLeftRightPointers:
      VISUALIZATION_OPTIONS_REGISTRY.showLeftRightPointers.defaultValue,
    showFinalizedPairs:
      VISUALIZATION_OPTIONS_REGISTRY.showFinalizedPairs.defaultValue,
    showTempRegister:
      VISUALIZATION_OPTIONS_REGISTRY.showTempRegister.defaultValue,
    showSwapArcs:
      VISUALIZATION_OPTIONS_REGISTRY.showSwapArcs.defaultValue,
    showCallStack:
      VISUALIZATION_OPTIONS_REGISTRY.showCallStack.defaultValue,
    showRelocationDetails:
      VISUALIZATION_OPTIONS_REGISTRY.showRelocationDetails.defaultValue,
    showElementIds:
      VISUALIZATION_OPTIONS_REGISTRY.showElementIds.defaultValue,
    showDirection:
      VISUALIZATION_OPTIONS_REGISTRY.showDirection.defaultValue,
    showCyclePaths:
      VISUALIZATION_OPTIONS_REGISTRY.showCyclePaths.defaultValue,
    showMovementArrows:
      VISUALIZATION_OPTIONS_REGISTRY.showMovementArrows.defaultValue,
    showWraparoundPaths:
      VISUALIZATION_OPTIONS_REGISTRY.showWraparoundPaths.defaultValue,
    showReversalSegments:
      VISUALIZATION_OPTIONS_REGISTRY.showReversalSegments.defaultValue,
    showGcdInspector:
      VISUALIZATION_OPTIONS_REGISTRY.showGcdInspector.defaultValue,
    showOutputBuffer:
      VISUALIZATION_OPTIONS_REGISTRY.showOutputBuffer.defaultValue,
    showFinalizedElements:
      VISUALIZATION_OPTIONS_REGISTRY.showFinalizedElements.defaultValue,
    showCumulativeBars:
      VISUALIZATION_OPTIONS_REGISTRY.showCumulativeBars.defaultValue,
    showSelectedRange:
      VISUALIZATION_OPTIONS_REGISTRY.showSelectedRange.defaultValue,
    showCancelledPrefix:
      VISUALIZATION_OPTIONS_REGISTRY.showCancelledPrefix.defaultValue,
    showCancelledSuffix:
      VISUALIZATION_OPTIONS_REGISTRY.showCancelledSuffix.defaultValue,
    showPrefixComparison:
      VISUALIZATION_OPTIONS_REGISTRY.showPrefixComparison.defaultValue,
    showPivot: VISUALIZATION_OPTIONS_REGISTRY.showPivot.defaultValue,
    showPartitionBoundary:
      VISUALIZATION_OPTIONS_REGISTRY.showPartitionBoundary.defaultValue,
    showProductAccumulators:
      VISUALIZATION_OPTIONS_REGISTRY.showProductAccumulators.defaultValue,
    showFormulas:
      VISUALIZATION_OPTIONS_REGISTRY.showFormulas.defaultValue,
    showSentinelEntries:
      VISUALIZATION_OPTIONS_REGISTRY.showSentinelEntries.defaultValue,
    showMatrixCoordinates:
      VISUALIZATION_OPTIONS_REGISTRY.showMatrixCoordinates.defaultValue,
    showOverlapRegions:
      VISUALIZATION_OPTIONS_REGISTRY.showOverlapRegions.defaultValue,
    showFrequencyMap:
      VISUALIZATION_OPTIONS_REGISTRY.showFrequencyMap.defaultValue,
    showOperationMetrics:
      VISUALIZATION_OPTIONS_REGISTRY.showOperationMetrics.defaultValue,
    showBoundaryMarkers:
      VISUALIZATION_OPTIONS_REGISTRY.showBoundaryMarkers.defaultValue,
    showStaleIndicator:
      VISUALIZATION_OPTIONS_REGISTRY.showStaleIndicator.defaultValue,
    showCandidateGrid:
      VISUALIZATION_OPTIONS_REGISTRY.showCandidateGrid.defaultValue,
    showInvariant:
      VISUALIZATION_OPTIONS_REGISTRY.showInvariant.defaultValue,
    showBestWindow:
      VISUALIZATION_OPTIONS_REGISTRY.showBestWindow.defaultValue,
    showIncomingOutgoing:
      VISUALIZATION_OPTIONS_REGISTRY.showIncomingOutgoing.defaultValue,
    showDequeView:
      VISUALIZATION_OPTIONS_REGISTRY.showDequeView.defaultValue,
    showZeroBaseline:
      VISUALIZATION_OPTIONS_REGISTRY.showZeroBaseline.defaultValue,
    showCurrentRange:
      VISUALIZATION_OPTIONS_REGISTRY.showCurrentRange.defaultValue,
    showDpTable: VISUALIZATION_OPTIONS_REGISTRY.showDpTable.defaultValue,
    showStartTable: VISUALIZATION_OPTIONS_REGISTRY.showStartTable.defaultValue,
    showCurrentBestChart:
      VISUALIZATION_OPTIONS_REGISTRY.showCurrentBestChart.defaultValue,
    showCircularRing:
      VISUALIZATION_OPTIONS_REGISTRY.showCircularRing.defaultValue,
    showUnknownProgress:
      VISUALIZATION_OPTIONS_REGISTRY.showUnknownProgress.defaultValue,
    showSelfSwapSkips:
      VISUALIZATION_OPTIONS_REGISTRY.showSelfSwapSkips.defaultValue,
    showClassificationDecision:
      VISUALIZATION_OPTIONS_REGISTRY.showClassificationDecision.defaultValue,
    showNodeIds: VISUALIZATION_OPTIONS_REGISTRY.showNodeIds.defaultValue,
    showNextReferences:
      VISUALIZATION_OPTIONS_REGISTRY.showNextReferences.defaultValue,
    showPrevReferences:
      VISUALIZATION_OPTIONS_REGISTRY.showPrevReferences.defaultValue,
    showHeadPointer:
      VISUALIZATION_OPTIONS_REGISTRY.showHeadPointer.defaultValue,
    showTailPointer:
      VISUALIZATION_OPTIONS_REGISTRY.showTailPointer.defaultValue,
    showCurrentPointer:
      VISUALIZATION_OPTIONS_REGISTRY.showCurrentPointer.defaultValue,
    showVisitedNodes:
      VISUALIZATION_OPTIONS_REGISTRY.showVisitedNodes.defaultValue,
    showNullTerminators:
      VISUALIZATION_OPTIONS_REGISTRY.showNullTerminators.defaultValue,
    showTraversalOrder:
      VISUALIZATION_OPTIONS_REGISTRY.showTraversalOrder.defaultValue,
    showMemoryLayout:
      VISUALIZATION_OPTIONS_REGISTRY.showMemoryLayout.defaultValue,
    showLegend: VISUALIZATION_OPTIONS_REGISTRY.showLegend.defaultValue,
    showTemporaryPointers:
      VISUALIZATION_OPTIONS_REGISTRY.showTemporaryPointers.defaultValue,
    showAllocationLane:
      VISUALIZATION_OPTIONS_REGISTRY.showAllocationLane.defaultValue,
    showDetachedNodes:
      VISUALIZATION_OPTIONS_REGISTRY.showDetachedNodes.defaultValue,
    showReleasedHistory:
      VISUALIZATION_OPTIONS_REGISTRY.showReleasedHistory.defaultValue,
    showRecursionStack:
      VISUALIZATION_OPTIONS_REGISTRY.showRecursionStack.defaultValue,
    showSlowPointer:
      VISUALIZATION_OPTIONS_REGISTRY.showSlowPointer.defaultValue,
    showFastPointer:
      VISUALIZATION_OPTIONS_REGISTRY.showFastPointer.defaultValue,
    showPointerTrails:
      VISUALIZATION_OPTIONS_REGISTRY.showPointerTrails.defaultValue,
    showCycleEntry:
      VISUALIZATION_OPTIONS_REGISTRY.showCycleEntry.defaultValue,
    showMeetingNode:
      VISUALIZATION_OPTIONS_REGISTRY.showMeetingNode.defaultValue,
    showCycleClosingEdge:
      VISUALIZATION_OPTIONS_REGISTRY.showCycleClosingEdge.defaultValue,
    showMathematicalPanel:
      VISUALIZATION_OPTIONS_REGISTRY.showMathematicalPanel.defaultValue,
    showVisitedMapInspector:
      VISUALIZATION_OPTIONS_REGISTRY.showVisitedMapInspector.defaultValue,
    showListProvenance:
      VISUALIZATION_OPTIONS_REGISTRY.showListProvenance.defaultValue,
    showFixedGapRuler:
      VISUALIZATION_OPTIONS_REGISTRY.showFixedGapRuler.defaultValue,
    showVisitedSetInspector:
      VISUALIZATION_OPTIONS_REGISTRY.showVisitedSetInspector.defaultValue,
    showHeadSwitchHighlight:
      VISUALIZATION_OPTIONS_REGISTRY.showHeadSwitchHighlight.defaultValue,
    showComparison: VISUALIZATION_OPTIONS_REGISTRY.showComparison.defaultValue,
    autoScroll: VISUALIZATION_OPTIONS_REGISTRY.autoScroll.defaultValue,
    pauseAtCheckpoints:
      VISUALIZATION_OPTIONS_REGISTRY.pauseAtCheckpoints.defaultValue,
  }
  for (const opt of options) {
    result[opt.id] = resolveVisualizationOptionValue(
      algorithmId,
      opt.id,
      stateSlice,
    )
  }
  return result
}
