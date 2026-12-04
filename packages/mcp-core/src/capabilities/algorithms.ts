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
            ])
            .optional(),
          strategy: z.enum(["separate-chaining", "linear-probing"]).optional(),
          capacity: z.number().int().min(0).max(256).optional(),
          insertion_index: z.number().int().min(0).max(128).optional(),
          insertion_value: z.number().int().min(-999_999).max(999_999).optional(),
          deletion_index: z.number().int().min(0).max(127).optional(),
          occurrence: z.enum(["first", "all"]).optional(),
          shrink_policy: z.enum(["disabled", "quarter-full"]).optional(),
          storage_mode: z.enum(["fixed", "dynamic"]).optional(),
          implementation: z.enum(["iterative", "recursive"]).optional(),
          direction: z.enum(["forward", "reverse"]).optional(),
          stride: z.number().int().min(1).max(128).optional(),
          operation: z
            .enum([
              "visit",
              "sum",
              "count",
              "min",
              "max",
              "average",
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
