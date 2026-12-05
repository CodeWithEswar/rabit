import {
  applyUniversalEvent,
  createDefaultAlgorithmRegistry,
  generateExecutionTrace,
  getAlgorithmPaths,
  type AlgorithmRegistry,
} from "@rabit/algorithm-engine"
import { z } from "zod"
import {
  CapabilityRegistry,
  McpPolicyError,
  type CapabilityPolicy,
} from "../contracts"

const algorithmReadPolicy: CapabilityPolicy = {
  visibility: "authenticated",
  scopes: ["learning:read"],
  operation: "read",
  verification: "none",
}

/**
 * Registers future-ready MCP tools backed strictly by production algorithm
 * implementations (`listProduction().length > 0`). Development fixtures are
 * never exposed as production learning algorithms.
 */
export function registerAlgorithmCapabilities(
  capabilityRegistry: CapabilityRegistry,
  algorithmRegistry: AlgorithmRegistry = createDefaultAlgorithmRegistry({
    includeDevFixtures: false,
  }),
) {
  const hasProductionAlgorithms = () =>
    algorithmRegistry.listProduction().length > 0

  capabilityRegistry.registerTool({
    name: "list_algorithms",
    title: "List published algorithms",
    description:
      "List published production algorithms and metadata categories (excludes development fixtures).",
    domain: "learning",
    policy: algorithmReadPolicy,
    annotations: { readOnlyHint: true },
    available: hasProductionAlgorithms,
    inputSchema: z.strictObject({
      category: z.string().optional(),
    }),
    outputSchema: z.strictObject({
      algorithms: z.array(
        z.object({
          id: z.string(),
          version: z.number(),
          name: z.string(),
          category: z.string(),
          difficulty: z.string(),
          rendererId: z.string(),
          documentationPath: z.string(),
          visualizationPath: z.string(),
        }),
      ),
    }),
    handler: async (input) => {
      const items = input.category
        ? algorithmRegistry
            .listProduction()
            .filter((entry) => entry.category === input.category)
        : algorithmRegistry.listProduction()

      return {
        algorithms: items.map((entry) => {
          const paths = getAlgorithmPaths(entry.id, entry.category)
          return {
            id: entry.id,
            version: entry.version,
            name: entry.name,
            category: entry.category,
            difficulty: entry.difficulty,
            rendererId: entry.rendererId,
            documentationPath: paths.documentationPath,
            visualizationPath: paths.visualizationPath,
          }
        }),
      }
    },
  })

  capabilityRegistry.registerTool({
    name: "get_algorithm",
    title: "Get algorithm metadata",
    description: "Retrieve definition metadata and capabilities for a published algorithm.",
    domain: "learning",
    policy: algorithmReadPolicy,
    annotations: { readOnlyHint: true },
    available: hasProductionAlgorithms,
    inputSchema: z.strictObject({
      algorithmId: z.string().min(1),
    }),
    outputSchema: z.strictObject({
      id: z.string(),
      version: z.number(),
      name: z.string(),
      category: z.string(),
      description: z.string(),
      difficulty: z.string(),
      rendererId: z.string(),
      documentationPath: z.string(),
      visualizationPath: z.string(),
      capabilities: z.record(z.string(), z.boolean()),
    }),
    handler: async (input) => {
      const algo = algorithmRegistry.getProduction(input.algorithmId)
      if (!algo) {
        throw new McpPolicyError(
          "NOT_FOUND",
          `Published algorithm "${input.algorithmId}" was not found.`,
          404,
        )
      }
      const paths = getAlgorithmPaths(algo.id, algo.category)
      return {
        id: algo.id,
        version: algo.version,
        name: algo.name,
        category: algo.category,
        description: algo.description,
        difficulty: algo.difficulty,
        rendererId: algo.rendererId,
        documentationPath: paths.documentationPath,
        visualizationPath: paths.visualizationPath,
        capabilities: { ...algo.capabilities },
      }
    },
  })

  capabilityRegistry.registerTool({
    name: "get_algorithm_complexity",
    title: "Get algorithm complexity",
    description: "Retrieve verified time/space complexity and properties for a published algorithm.",
    domain: "learning",
    policy: algorithmReadPolicy,
    annotations: { readOnlyHint: true },
    available: hasProductionAlgorithms,
    inputSchema: z.strictObject({
      algorithmId: z.string().min(1),
    }),
    outputSchema: z.strictObject({
      algorithmId: z.string(),
      complexity: z.record(z.string(), z.unknown()),
    }),
    handler: async (input) => {
      const algo = algorithmRegistry.getProduction(input.algorithmId)
      if (!algo) {
        throw new McpPolicyError(
          "NOT_FOUND",
          `Published algorithm "${input.algorithmId}" was not found.`,
          404,
        )
      }
      return {
        algorithmId: algo.id,
        complexity: { ...algo.complexity },
      }
    },
  })

  capabilityRegistry.registerTool({
    name: "get_algorithm_source",
    title: "Get synchronized source code",
    description: "Retrieve canonical or reference source code definitions for a published algorithm.",
    domain: "learning",
    policy: algorithmReadPolicy,
    annotations: { readOnlyHint: true },
    available: hasProductionAlgorithms,
    inputSchema: z.strictObject({
      algorithmId: z.string().min(1),
      language: z.string().optional(),
    }),
    outputSchema: z.strictObject({
      algorithmId: z.string(),
      sources: z.array(
        z.object({
          language: z.string(),
          version: z.number(),
          executionSupport: z.string(),
          source: z.string(),
        }),
      ),
    }),
    handler: async (input) => {
      const algo = algorithmRegistry.getProduction(input.algorithmId)
      if (!algo) {
        throw new McpPolicyError(
          "NOT_FOUND",
          `Published algorithm "${input.algorithmId}" was not found.`,
          404,
        )
      }
      const filtered = input.language
        ? algo.sourceCode.filter((s) => s.language === input.language)
        : algo.sourceCode
      return {
        algorithmId: algo.id,
        sources: filtered.map((s) => ({
          language: s.language,
          version: s.version,
          executionSupport: s.executionSupport,
          source: s.source,
        })),
      }
    },
  })

  capabilityRegistry.registerTool({
    name: "get_algorithm_execution_trace",
    title: "Get bounded execution trace",
    description:
      "Execute a published registered algorithm deterministically on validated input and return a bounded event trace.",
    domain: "learning",
    policy: algorithmReadPolicy,
    annotations: { readOnlyHint: true },
    available: hasProductionAlgorithms,
    inputSchema: z.strictObject({
      algorithmId: z.string().min(1),
      variant: z.string().optional(),
      seed: z.number().int().optional(),
      options: z
        .object({
          partition_scheme: z.string().optional(),
          pivot_strategy: z.string().optional(),
          heap_mode: z.string().optional(),
          gap_strategy: z.string().optional(),
          gaps: z.array(z.number().int()).optional(),
          shrink_factor: z.number().optional(),
          jump_strategy: z.enum(["automatic", "custom"]).optional(),
          jump_size: z.number().int().optional(),
          target: z.number().optional(),
          mode: z
            .enum([
              "standard",
              "first",
              "last",
              "all",
              "lower-bound",
              "upper-bound",
              "any-match",
              "first-occurrence",
              "separate-chaining",
              "linear-probing",
              "construction",
              "range-query",
              "multiple-queries",
              "range-average",
              "frequency-prefix",
              "subarray-sum",
              "matrix-prefix",
              "suffix-average",
              "frequency-suffix",
              "prefix-suffix",
              "equilibrium-index",
              "equal-partition",
              "minimum-partition-difference",
              "product-except-self",
              "reconstruction",
              "single-update",
              "multiple-updates",
              "direct-comparison",
              "boundary-cancellation",
              "range-coverage",
              "maximum-overlap",
              "matrix-construction",
              "matrix-update",
              "matrix-reconstruction",
              "opposite-direction",
              "same-direction",
              "pair-sum",
              "triplet-sum",
              "array-reversal",
              "palindrome",
              "remove-duplicates",
              "remove-element",
              "move-zeroes",
              "merge-sorted",
              "sorted-intersection",
              "sorted-squares",
              "container-water",
              "trapping-rain-water",
              "cycle-detection",
              "maximum-fixed-sum",
              "minimum-fixed-sum",
              "maximum-average",
              "first-negative",
              "distinct-count",
              "maximum-consecutive-ones",
              "longest-unique-substring",
              "at-most-k-distinct",
              "exactly-k-distinct",
              "minimum-subarray-sum",
              "permutation-in-string",
              "find-anagrams",
              "minimum-window-substring",
              "character-replacement",
              "sliding-maximum",
              "sliding-minimum",
              "maximum-subarray",
              "minimum-subarray",
              "maximum-circular-subarray",
              "sort-three-values",
              "partition-around-pivot",
              "head",
              "tail",
              "index",
              "before-node",
              "after-node",
              "before-value",
              "after-value",
              "sorted",
              "selected-node",
              "first-value",
              "all-values",
              "iterative-singly",
              "recursive-singly",
              "iterative-doubly",
              "circular-singly",
              "circular-doubly",
              "sublist",
            ])
            .optional(),
          dnf_variant: z
            .enum(["canonical", "counting-overwrite", "stable-buckets"])
            .optional(),
          pivot: z.number().int().optional(),
          subarray_policy: z.enum(["nonempty", "allow-empty"]).optional(),
          kadane_variant: z
            .enum([
              "space-optimized",
              "dp-table",
              "prefix-minimum",
              "divide-and-conquer",
              "quadratic-brute-force",
              "cubic-brute-force",
            ])
            .optional(),
          array_b: z.array(z.number().int()).max(128).optional(),
          text_input: z.string().max(256).optional(),
          pattern_input: z.string().max(256).optional(),
          window_size: z.number().int().min(1).max(128).optional(),
          target_sum: z.number().int().min(1).max(1_000_000_000).optional(),
          distinct_limit: z.number().int().min(0).max(256).optional(),
          budget_k: z.number().int().min(0).max(256).optional(),
          normalize_case: z.boolean().optional(),
          null_display_as_zero: z.boolean().optional(),
          palindrome_normalize: z.boolean().optional(),
          sort_and_search: z.boolean().optional(),
          find_all_matches: z.boolean().optional(),
          unique_triplets: z.boolean().optional(),
          remove_target_value: z.number().int().optional(),
          merge_direction: z.enum(["forward", "backward"]).optional(),
          intersection_mode: z.enum(["unique", "multiset"]).optional(),
          next_indices: z.array(z.number().int()).max(64).optional(),
          cycle_start_index: z.number().int().min(0).optional(),
          representation: z
            .enum(["inclusive", "exclusive", "padded-inclusive", "standard", "padded"])
            .optional(),
          endpoint_convention: z.enum(["inclusive", "half-open"]).optional(),
          updates: z
            .array(
              z.object({
                id: z.string().optional(),
                left: z.number().int(),
                right: z.number().int(),
                delta: z.number().int(),
                enabled: z.boolean().optional(),
              }),
            )
            .max(128)
            .optional(),
          rectangles: z
            .array(
              z.object({
                id: z.string().optional(),
                r1: z.number().int(),
                c1: z.number().int(),
                r2: z.number().int(),
                c2: z.number().int(),
                delta: z.number().int(),
                enabled: z.boolean().optional(),
              }),
            )
            .max(128)
            .optional(),
          deferred_reconstruction: z.boolean().optional(),
          reconstruct_at_end: z.boolean().optional(),
          equilibrium_strategy: z.enum(["optimized", "precomputed"]).optional(),
          equilibrium_target: z.enum(["all", "first"]).optional(),
          product_strategy: z.enum(["optimized", "two-buffer"]).optional(),
          split_boundary: z.number().int().min(0).optional(),
          query: z
            .object({
              id: z.string().optional(),
              left: z.number().int().min(0),
              right: z.number().int().min(0),
            })
            .optional(),
          queries: z
            .array(
              z.object({
                id: z.string().optional(),
                left: z.number().int().min(0),
                right: z.number().int().min(0),
              }),
            )
            .max(128)
            .optional(),
          frequency_target: z.number().int().optional(),
          target_k: z.number().int().optional(),
          subarray_strategy: z
            .enum(["optimized-map", "quadratic-prefix"])
            .optional(),
          matrix: z.array(z.array(z.number().int())).optional(),
          rectangle: z
            .object({
              id: z.string().optional(),
              top: z.number().int().min(0),
              left: z.number().int().min(0),
              bottom: z.number().int().min(0),
              right: z.number().int().min(0),
            })
            .optional(),
          strategy: z
            .enum([
              "separate-chaining",
              "linear-probing",
              "iterative",
              "recursive",
              "out-of-place",
              "repeated-shift",
              "auxiliary-buffer",
              "reversal",
              "juggling",
              "fast-slow",
              "two-pass",
              "floyd",
              "visited-map",
              "copy",
              "one-pass",
              "pointer-switching",
              "length-alignment",
              "hash-set",
            ])
            .optional(),
          capacity: z.number().int().min(0).max(256).optional(),
          insertion_index: z.number().int().min(0).max(128).optional(),
          insertion_value: z.number().int().min(-999_999).max(999_999).optional(),
          deletion_index: z.number().int().min(0).max(127).optional(),
          occurrence: z.enum(["first", "all"]).optional(),
          shrink_policy: z.enum(["disabled", "quarter-full"]).optional(),
          storage_mode: z.enum(["fixed", "dynamic"]).optional(),
          range_start: z.number().int().min(0).max(127).optional(),
          range_end: z.number().int().min(0).max(127).optional(),
          distance: z.number().int().min(-1_000_000_000).max(1_000_000_000).optional(),
          implementation: z.enum(["iterative", "recursive"]).optional(),
          direction: z.enum(["forward", "backward", "reverse", "left", "right"]).optional(),
          stride: z.number().int().min(1).max(128).optional(),
          kind: z
            .enum(["singly", "doubly", "circular-singly", "circular-doubly"])
            .optional(),
          visit_limit: z.number().int().min(1).max(128).optional(),
          insert_value: z.number().int().min(-999_999).max(999_999).optional(),
          insert_index: z.number().int().min(0).max(128).optional(),
          delete_index: z.number().int().min(0).max(127).optional(),
          selected_node_id: z.string().nullable().optional(),
          use_closest_endpoint: z.boolean().optional(),
          sublist_start: z.number().int().min(0).max(127).optional(),
          sublist_end: z.number().int().min(0).max(128).optional(),
          policy: z.enum(["first", "second"]).optional(),
          analysis_mode: z
            .enum(["detect-only", "detect-and-entry", "complete"])
            .optional(),
          cycle_enabled: z.boolean().optional(),
          cycle_entry_index: z.number().int().min(0).max(127).nullable().optional(),
          confirm_linearize_circular: z.boolean().optional(),
          requested_n: z.number().int().min(0).max(128).optional(),
          values_a: z.array(z.number().int()).max(128).optional(),
          values_b: z.array(z.number().int()).max(128).optional(),
          prefix_a: z.array(z.number().int()).max(128).optional(),
          prefix_b: z.array(z.number().int()).max(128).optional(),
          shared_suffix: z.array(z.number().int()).max(128).optional(),
          operation: z
            .enum([
              "visit",
              "bounded",
              "sum",
              "count",
              "min",
              "max",
              "average",
              "frequency",
              "first-occurrence",
              "count-matching",
            ])
            .optional(),
          base: z.union([z.number().int(), z.string()]).optional(),
          bucket_count: z.number().int().optional(),
          local_sorter: z.string().optional(),
          construction: z.string().optional(),
          sift_down: z.string().optional(),
          variant: z.string().optional(),
          order: z.string().optional(),
          seed: z.number().int().optional(),
        })
        .optional(),
      input: z.unknown(),
      maxReturnedEvents: z.number().int().min(1).max(500).default(150),
    }),
    outputSchema: z.strictObject({
      algorithmId: z.string(),
      totalEvents: z.number(),
      truncated: z.boolean(),
      finalMetrics: z.record(z.string(), z.number()),
      events: z.array(
        z.object({
          stepIndex: z.number(),
          type: z.string(),
          summary: z.string(),
        }),
      ),
    }),
    handler: async (input) => {
      const algo = algorithmRegistry.getProduction(input.algorithmId)
      if (!algo) {
        throw new McpPolicyError(
          "NOT_FOUND",
          `Published algorithm "${input.algorithmId}" was not found.`,
          404,
        )
      }
      const baseVariant =
        input.options?.base !== undefined
          ? `base-${input.options.base}`
          : undefined
      const bucketVariant =
        input.options?.bucket_count !== undefined
          ? `buckets-${input.options.bucket_count}`
          : undefined
      const normalizedInput =
        typeof input.input === "object" &&
        input.input !== null &&
        !Array.isArray(input.input)
          ? {
              ...(input.input as Record<string, unknown>),
              ...(input.options?.bucket_count !== undefined
                ? { bucketCount: input.options.bucket_count }
                : {}),
              ...(input.options?.gaps !== undefined
                ? { gaps: input.options.gaps }
                : {}),
              ...(input.options?.shrink_factor !== undefined
                ? { shrinkFactor: input.options.shrink_factor }
                : {}),
              ...(input.options?.jump_strategy !== undefined
                ? { strategy: input.options.jump_strategy }
                : {}),
              ...(input.options?.jump_size !== undefined
                ? { customJumpSize: input.options.jump_size }
                : {}),
              ...(input.options?.target !== undefined
                ? { target: input.options.target }
                : {}),
              ...(input.options?.mode !== undefined
                ? { mode: input.options.mode }
                : {}),
              ...(input.options?.strategy !== undefined &&
              algo.id === "hash-based-search"
                ? { mode: input.options.strategy }
                : {}),
              ...(input.options?.capacity !== undefined
                ? { capacity: input.options.capacity }
                : {}),
              ...(input.options?.implementation !== undefined
                ? { implementation: input.options.implementation }
                : {}),
              ...(input.options?.direction !== undefined
                ? { direction: input.options.direction }
                : {}),
              ...(input.options?.stride !== undefined
                ? { stride: input.options.stride }
                : {}),
              ...(input.options?.operation !== undefined
                ? { operation: input.options.operation }
                : {}),
              ...(input.options?.insertion_index !== undefined
                ? { insertionIndex: input.options.insertion_index }
                : {}),
              ...(input.options?.insertion_value !== undefined
                ? { insertionValue: input.options.insertion_value }
                : {}),
              ...(input.options?.shrink_policy !== undefined
                ? { shrinkPolicy: input.options.shrink_policy }
                : {}),
              ...(algo.id === "array-deletion" &&
              (input.options?.deletion_index !== undefined ||
                input.options?.target !== undefined ||
                input.options?.occurrence !== undefined)
                ? {
                    operation:
                      input.options?.deletion_index !== undefined
                        ? {
                            kind: "index",
                            index: input.options.deletion_index,
                          }
                        : {
                            kind: "value",
                            value: input.options?.target ?? 0,
                            occurrence: input.options?.occurrence ?? "first",
                          },
                  }
                : {}),
              ...(input.options?.storage_mode !== undefined
                ? { storageMode: input.options.storage_mode }
                : {}),
              ...(algo.id === "array-reversal" &&
              input.options?.strategy !== undefined
                ? { strategy: input.options.strategy }
                : {}),
              ...(algo.id === "array-rotation" &&
              input.options?.strategy !== undefined
                ? { strategy: input.options.strategy }
                : {}),
              ...(algo.id === "array-rotation" &&
              input.options?.distance !== undefined
                ? { distance: input.options.distance }
                : {}),
              ...(algo.id === "array-reversal" &&
              input.options?.range_start !== undefined &&
              input.options?.range_end !== undefined
                ? {
                    rangeMode: {
                      kind: "partial",
                      start: input.options.range_start,
                      end: input.options.range_end,
                    },
                  }
                : algo.id === "array-reversal"
                  ? { rangeMode: { kind: "full" } }
                  : {}),
              ...(algo.id === "prefix-sum"
                ? {
                    ...(input.options?.representation !== undefined
                      ? { representation: input.options.representation }
                      : {}),
                    ...(input.options?.query !== undefined
                      ? {
                          query: {
                            id: input.options.query.id ?? "q-mcp",
                            left: input.options.query.left,
                            right: input.options.query.right,
                          },
                        }
                      : {}),
                    ...(input.options?.queries !== undefined
                      ? {
                          queries: input.options.queries.map((q, idx) => ({
                            id: q.id ?? `q-mcp-${idx + 1}`,
                            left: q.left,
                            right: q.right,
                          })),
                        }
                      : {}),
                    ...(input.options?.frequency_target !== undefined
                      ? { frequencyTarget: input.options.frequency_target }
                      : {}),
                    ...(input.options?.target_k !== undefined
                      ? { targetK: input.options.target_k }
                      : {}),
                    ...(input.options?.subarray_strategy !== undefined
                      ? { subarrayStrategy: input.options.subarray_strategy }
                      : {}),
                    ...(input.options?.matrix !== undefined
                      ? { matrix: input.options.matrix }
                      : {}),
                    ...(input.options?.rectangle !== undefined
                      ? {
                          rectangle: {
                            id: input.options.rectangle.id ?? "rect-mcp",
                            top: input.options.rectangle.top,
                            left: input.options.rectangle.left,
                            bottom: input.options.rectangle.bottom,
                            right: input.options.rectangle.right,
                          },
                        }
                      : {}),
                  }
                : algo.id === "suffix-sum"
                  ? {
                      ...(input.options?.representation !== undefined
                        ? { representation: input.options.representation }
                        : {}),
                      ...(input.options?.query !== undefined
                        ? {
                            query: {
                              id: input.options.query.id ?? "sq-mcp",
                              left: input.options.query.left,
                              right: input.options.query.right,
                            },
                          }
                        : {}),
                      ...(input.options?.queries !== undefined
                        ? {
                            queries: input.options.queries.map((q, idx) => ({
                              id: q.id ?? `sq-mcp-${idx + 1}`,
                              left: q.left,
                              right: q.right,
                            })),
                          }
                        : {}),
                      ...(input.options?.frequency_target !== undefined
                        ? { frequencyTarget: input.options.frequency_target }
                        : {}),
                      ...(input.options?.equilibrium_strategy !== undefined
                        ? { equilibriumStrategy: input.options.equilibrium_strategy }
                        : {}),
                      ...(input.options?.equilibrium_target !== undefined
                        ? { equilibriumTarget: input.options.equilibrium_target }
                        : {}),
                      ...(input.options?.product_strategy !== undefined
                        ? { productStrategy: input.options.product_strategy }
                        : {}),
                      ...(input.options?.split_boundary !== undefined
                        ? { splitBoundary: input.options.split_boundary }
                        : {}),
                    }
                  : algo.id === "difference-array"
                    ? {
                        ...(input.options?.representation !== undefined
                          ? { representation: input.options.representation }
                          : {}),
                        ...(input.options?.endpoint_convention !== undefined
                          ? { endpointConvention: input.options.endpoint_convention }
                          : {}),
                        ...(input.options?.updates !== undefined
                          ? {
                              updates: input.options.updates.map((u, idx) => ({
                                id: u.id ?? `du-mcp-${idx + 1}`,
                                left: u.left,
                                right: u.right,
                                delta: u.delta,
                                enabled: u.enabled,
                              })),
                            }
                          : {}),
                        ...(input.options?.matrix !== undefined
                          ? { matrix: input.options.matrix }
                          : {}),
                        ...(input.options?.rectangles !== undefined
                          ? {
                              rectangles: input.options.rectangles.map((r, idx) => ({
                                id: r.id ?? `rect-mcp-${idx + 1}`,
                                r1: r.r1,
                                c1: r.c1,
                                r2: r.r2,
                                c2: r.c2,
                                delta: r.delta,
                                enabled: r.enabled,
                              })),
                            }
                          : {}),
                        ...(input.options?.deferred_reconstruction !== undefined
                          ? {
                              deferredReconstruction:
                                input.options.deferred_reconstruction,
                            }
                          : {}),
                        ...(input.options?.reconstruct_at_end !== undefined
                          ? { reconstructAtEnd: input.options.reconstruct_at_end }
                          : {}),
                      }
                    : algo.id === "two-pointers"
                      ? {
                          ...(input.options?.mode !== undefined
                            ? { mode: input.options.mode }
                            : {}),
                          ...(input.options?.array_b !== undefined
                            ? { arrayB: input.options.array_b }
                            : {}),
                          ...(input.options?.text_input !== undefined
                            ? { textInput: input.options.text_input }
                            : {}),
                          ...(input.options?.palindrome_normalize !== undefined
                            ? { palindromeNormalize: input.options.palindrome_normalize }
                            : {}),
                          ...(input.options?.sort_and_search !== undefined
                            ? { sortAndSearch: input.options.sort_and_search }
                            : {}),
                          ...(input.options?.find_all_matches !== undefined
                            ? { findAllMatches: input.options.find_all_matches }
                            : {}),
                          ...(input.options?.unique_triplets !== undefined
                            ? { uniqueTriplets: input.options.unique_triplets }
                            : {}),
                          ...(input.options?.remove_target_value !== undefined
                            ? { removeTargetValue: input.options.remove_target_value }
                            : {}),
                          ...(input.options?.merge_direction !== undefined
                            ? { mergeDirection: input.options.merge_direction }
                            : {}),
                          ...(input.options?.intersection_mode !== undefined
                            ? { intersectionMode: input.options.intersection_mode }
                            : {}),
                          ...(input.options?.next_indices !== undefined
                            ? { nextIndices: input.options.next_indices }
                            : {}),
                          ...(input.options?.cycle_start_index !== undefined
                            ? { cycleStartIndex: input.options.cycle_start_index }
                            : {}),
                        }
                    : algo.id === "sliding-window"
                      ? {
                          ...(input.options?.mode !== undefined
                            ? { mode: input.options.mode }
                            : {}),
                          ...(input.options?.text_input !== undefined
                            ? { textInput: input.options.text_input }
                            : {}),
                          ...(input.options?.pattern_input !== undefined
                            ? { patternInput: input.options.pattern_input }
                            : {}),
                          ...(input.options?.window_size !== undefined
                            ? { windowSize: input.options.window_size }
                            : {}),
                          ...(input.options?.target_sum !== undefined
                            ? { targetSum: input.options.target_sum }
                            : {}),
                          ...(input.options?.distinct_limit !== undefined
                            ? { distinctLimit: input.options.distinct_limit }
                            : {}),
                          ...(input.options?.budget_k !== undefined
                            ? { budgetK: input.options.budget_k }
                            : {}),
                          ...(input.options?.normalize_case !== undefined
                            ? { normalizeCase: input.options.normalize_case }
                            : {}),
                          ...(input.options?.null_display_as_zero !== undefined
                            ? { nullDisplayAsZero: input.options.null_display_as_zero }
                            : {}),
                        }
                    : algo.id === "dutch-national-flag"
                      ? {
                          ...(input.options?.mode !== undefined
                            ? { mode: input.options.mode }
                            : {}),
                          ...(input.options?.dnf_variant !== undefined
                            ? { variant: input.options.dnf_variant }
                            : {}),
                          ...(input.options?.pivot !== undefined
                            ? { pivot: input.options.pivot }
                            : {}),
                        }
                    : algo.id === "kadane"
                      ? {
                          ...(input.options?.mode !== undefined
                            ? { mode: input.options.mode }
                            : {}),
                          ...(input.options?.kadane_variant !== undefined
                            ? { variant: input.options.kadane_variant }
                            : {}),
                          ...(input.options?.subarray_policy !== undefined
                            ? { subarrayPolicy: input.options.subarray_policy }
                            : {}),
                        }
                    : algo.id === "linked-list-traversal"
                      ? {
                          ...(input.options?.kind !== undefined
                            ? { kind: input.options.kind }
                            : {}),
                          ...(input.options?.direction !== undefined
                            ? { direction: input.options.direction }
                            : {}),
                          ...(input.options?.operation !== undefined
                            ? { operation: input.options.operation }
                            : {}),
                          ...(input.options?.visit_limit !== undefined
                            ? { visitLimit: input.options.visit_limit }
                            : {}),
                          ...(input.options?.target !== undefined
                            ? { target: input.options.target }
                            : {}),
                        }
                    : algo.id === "linked-list-insertion"
                      ? {
                          ...(input.options?.kind !== undefined
                            ? { kind: input.options.kind }
                            : {}),
                          ...(input.options?.mode !== undefined
                            ? { mode: input.options.mode }
                            : {}),
                          ...(input.options?.insert_value !== undefined
                            ? { insertValue: input.options.insert_value }
                            : {}),
                          ...(input.options?.insert_index !== undefined
                            ? { insertIndex: input.options.insert_index }
                            : {}),
                          ...(input.options?.selected_node_id !== undefined
                            ? { selectedNodeId: input.options.selected_node_id }
                            : {}),
                          ...(input.options?.target !== undefined
                            ? { target: input.options.target }
                            : {}),
                          ...(input.options?.use_closest_endpoint !== undefined
                            ? { useClosestEndpoint: input.options.use_closest_endpoint }
                            : {}),
                        }
                    : algo.id === "linked-list-deletion"
                      ? {
                          ...(input.options?.kind !== undefined
                            ? { kind: input.options.kind }
                            : {}),
                          ...(input.options?.mode !== undefined
                            ? { mode: input.options.mode }
                            : {}),
                          ...(input.options?.delete_index !== undefined
                            ? { deleteIndex: input.options.delete_index }
                            : {}),
                          ...(input.options?.selected_node_id !== undefined
                            ? { selectedNodeId: input.options.selected_node_id }
                            : {}),
                          ...(input.options?.target !== undefined
                            ? { target: input.options.target }
                            : {}),
                        }
                    : algo.id === "linked-list-reversal"
                      ? {
                          ...(input.options?.kind !== undefined
                            ? { kind: input.options.kind }
                            : {}),
                          ...(input.options?.mode !== undefined
                            ? { mode: input.options.mode }
                            : {}),
                          ...(input.options?.sublist_start !== undefined
                            ? { sublistStart: input.options.sublist_start }
                            : {}),
                          ...(input.options?.sublist_end !== undefined
                            ? { sublistEnd: input.options.sublist_end }
                            : {}),
                        }
                    : algo.id === "find-middle-node"
                      ? {
                          ...(input.options?.kind !== undefined
                            ? { kind: input.options.kind }
                            : {}),
                          ...(input.options?.strategy !== undefined
                            ? { strategy: input.options.strategy }
                            : {}),
                          ...(input.options?.policy !== undefined
                            ? { policy: input.options.policy }
                            : {}),
                          ...(input.options?.cycle_enabled !== undefined
                            ? { cycleEnabled: input.options.cycle_enabled }
                            : {}),
                        }
                    : algo.id === "cycle-detection"
                      ? {
                          ...(input.options?.kind !== undefined
                            ? { kind: input.options.kind }
                            : {}),
                          ...(input.options?.strategy !== undefined
                            ? { strategy: input.options.strategy }
                            : {}),
                          ...(input.options?.analysis_mode !== undefined
                            ? { analysisMode: input.options.analysis_mode }
                            : {}),
                          ...(input.options?.cycle_enabled !== undefined
                            ? { cycleEnabled: input.options.cycle_enabled }
                            : {}),
                          ...(input.options?.cycle_entry_index !== undefined
                            ? { cycleEntryIndex: input.options.cycle_entry_index }
                            : {}),
                        }
                    : algo.id === "cycle-removal"
                      ? {
                          ...(input.options?.kind !== undefined
                            ? { kind: input.options.kind }
                            : {}),
                          ...(input.options?.cycle_enabled !== undefined
                            ? { cycleEnabled: input.options.cycle_enabled }
                            : {}),
                          ...(input.options?.cycle_entry_index !== undefined
                            ? { cycleEntryIndex: input.options.cycle_entry_index }
                            : {}),
                          ...(input.options?.confirm_linearize_circular !== undefined
                            ? {
                                confirmLinearizeCircular:
                                  input.options.confirm_linearize_circular,
                              }
                            : {}),
                        }
                    : algo.id === "merge-sorted-linked-lists"
                      ? {
                          ...(input.options?.kind !== undefined
                            ? { kind: input.options.kind }
                            : {}),
                          ...(input.options?.strategy !== undefined
                            ? { strategy: input.options.strategy }
                            : {}),
                          ...(input.options?.values_a !== undefined
                            ? { valuesA: input.options.values_a }
                            : {}),
                          ...(input.options?.values_b !== undefined
                            ? { valuesB: input.options.values_b }
                            : {}),
                        }
                    : algo.id === "remove-nth-node-from-end"
                      ? {
                          ...(input.options?.kind !== undefined
                            ? { kind: input.options.kind }
                            : {}),
                          ...(input.options?.strategy !== undefined
                            ? { strategy: input.options.strategy }
                            : {}),
                          ...(input.options?.requested_n !== undefined
                            ? { requestedN: input.options.requested_n }
                            : {}),
                        }
                    : algo.id === "intersection-of-linked-lists"
                      ? {
                          ...(input.options?.kind !== undefined
                            ? { kind: input.options.kind }
                            : {}),
                          ...(input.options?.strategy !== undefined
                            ? { strategy: input.options.strategy }
                            : {}),
                          ...(input.options?.prefix_a !== undefined
                            ? { prefixA: input.options.prefix_a }
                            : {}),
                          ...(input.options?.prefix_b !== undefined
                            ? { prefixB: input.options.prefix_b }
                            : {}),
                          ...(input.options?.shared_suffix !== undefined
                            ? { sharedSuffix: input.options.shared_suffix }
                            : {}),
                        }
                    : {}),
            }
          : input.input
      const outcome = generateExecutionTrace(algo, normalizedInput, {
        variant:
          input.variant ??
          bucketVariant ??
          baseVariant ??
          input.options?.storage_mode ??
          input.options?.operation ??
          input.options?.strategy ??
          input.options?.mode ??
          input.options?.gap_strategy ??
          input.options?.heap_mode ??
          input.options?.pivot_strategy ??
          input.options?.variant,
        seed: input.seed ?? input.options?.seed,
        limits: { maxTraceEvents: 10_000 },
      })
      if (!outcome.ok) {
        throw new McpPolicyError("VALIDATION_ERROR", outcome.message, 422)
      }
      const sliced = outcome.trace.events.slice(0, input.maxReturnedEvents)
      return {
        algorithmId: algo.id,
        totalEvents: outcome.trace.events.length,
        truncated: outcome.trace.events.length > sliced.length,
        finalMetrics: { ...outcome.trace.finalMetrics },
        events: sliced.map((evt) => ({
          stepIndex: evt.stepIndex,
          type: evt.type,
          summary: evt.explanation.summary,
        })),
      }
    },
  })

  capabilityRegistry.registerTool({
    name: "compare_algorithms",
    title: "Compare published algorithms",
    description:
      "Run two published algorithms side by side on identical validated input and compare deterministic operation counts.",
    domain: "learning",
    policy: algorithmReadPolicy,
    annotations: { readOnlyHint: true },
    available: () => algorithmRegistry.listProduction().length >= 2,
    inputSchema: z.strictObject({
      leftAlgorithmId: z.string().min(1),
      rightAlgorithmId: z.string().min(1),
      input: z.unknown(),
    }),
    outputSchema: z.strictObject({
      comparisons: z.array(
        z.object({
          algorithmId: z.string(),
          totalEvents: z.number(),
          metrics: z.record(z.string(), z.number()),
          finalItems: z.array(z.number()),
        }),
      ),
    }),
    handler: async (input) => {
      const pair = [input.leftAlgorithmId, input.rightAlgorithmId]
      const results = pair.map((id) => {
        const algo = algorithmRegistry.getProduction(id)
        if (!algo) {
          throw new McpPolicyError(
            "NOT_FOUND",
            `Published algorithm "${id}" was not found.`,
            404,
          )
        }
        const out = generateExecutionTrace(algo, input.input, {
          limits: { maxTraceEvents: 10_000 },
        })
        if (!out.ok) {
          throw new McpPolicyError("VALIDATION_ERROR", out.message, 422)
        }
        const finalState =
          out.trace.events.reduce(
            (st, evt) => applyUniversalEvent(st, evt),
            out.trace.initialState,
          ) ?? out.trace.finalState
        return {
          algorithmId: algo.id,
          totalEvents: out.trace.events.length,
          metrics: { ...finalState.metrics },
          finalItems: finalState.items.map((item) => item.value),
        }
      })
      return { comparisons: results }
    },
  })
}
