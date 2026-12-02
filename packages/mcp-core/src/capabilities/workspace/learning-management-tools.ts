import {
  buildContinueLearningQueue,
  computeSubjectProgressSummaries,
  type EligibleArticleSummary,
} from "@rabit/workspace"
import { z } from "zod"
import type { DocumentationService } from "../../content-index"
import type { CapabilityRegistry } from "../../contracts"
import {
  requireWorkspaceActor,
  type WorkspaceMcpAdapter,
} from "./adapter"

function resolveEligibleCatalog(
  docsService?: DocumentationService,
): EligibleArticleSummary[] {
  if (!docsService) return []
  const matches = docsService.searchDetailed({ query: "", limit: 100 })
  return matches.articles.map((m, idx) => ({
    articleKey: m.article.id ?? m.article.articleId,
    subjectKey: m.article.subject,
    subjectTitle: m.article.subjectTitle,
    title: m.article.title,
    href: `/docs/${m.article.slug}`,
    order: idx,
  }))
}

export function registerLearningManagementTools(
  registry: CapabilityRegistry,
  workspaceAdapter?: WorkspaceMcpAdapter,
  docsService?: DocumentationService,
): void {
  const isAvailable = () => Boolean(workspaceAdapter?.isConfigured())

  // 27. get_learning_progress
  registry.registerTool({
    name: "get_learning_progress",
    title: "Get Learning Progress",
    description:
      "Retrieve per-subject completion progress and article completion statuses.",
    domain: "learning",
    policy: {
      visibility: "authenticated",
      scopes: ["learning:read"],
      operation: "read",
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.looseObject({}),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const progressRecords = await adapter.listLearningProgress(userId)
      const eligibleArticles = resolveEligibleCatalog(docsService)
      const subjectProgress = computeSubjectProgressSummaries(
        eligibleArticles,
        progressRecords,
      )
      return { progressRecords, subjectProgress }
    },
  })

  // 28. mark_article_in_progress
  registry.registerTool({
    name: "mark_article_in_progress",
    title: "Mark Article In Progress",
    description:
      "Record explicit in_progress state for a documentation article.",
    domain: "learning",
    policy: {
      visibility: "authenticated",
      scopes: ["learning:write"],
      operation: "write",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      articleKey: z.string().trim().min(1).max(200),
      subjectKey: z.string().trim().max(80).nullable().optional(),
    }),
    outputSchema: z.object({ progress: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const progress = await adapter.upsertLearningProgress(userId, {
        articleKey: input.articleKey,
        subjectKey: input.subjectKey,
        status: "in_progress",
      })
      return { progress }
    },
  })

  // 29. mark_article_completed
  registry.registerTool({
    name: "mark_article_completed",
    title: "Mark Article Completed",
    description:
      "Explicitly mark a documentation article topic as completed.",
    domain: "learning",
    policy: {
      visibility: "authenticated",
      scopes: ["learning:write"],
      operation: "write",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      articleKey: z.string().trim().min(1).max(200),
      subjectKey: z.string().trim().max(80).nullable().optional(),
    }),
    outputSchema: z.object({ progress: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const progress = await adapter.upsertLearningProgress(userId, {
        articleKey: input.articleKey,
        subjectKey: input.subjectKey,
        status: "completed",
      })
      return { progress }
    },
  })

  // 30. get_reading_history
  registry.registerTool({
    name: "get_reading_history",
    title: "Get Reading History",
    description:
      "Retrieve recently visited documentation articles and last-viewed headings.",
    domain: "learning",
    policy: {
      visibility: "authenticated",
      scopes: ["learning:read"],
      operation: "read",
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      limit: z.number().int().min(1).max(100).default(20),
    }),
    outputSchema: z.object({ history: z.array(z.unknown()) }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const history = await adapter.listReadingHistory(userId, input.limit)
      return { history }
    },
  })

  // 31. get_continue_learning
  registry.registerTool({
    name: "get_continue_learning",
    title: "Get Continue Learning Queue",
    description:
      "Build prioritized resume queue from active tasks, in-progress topics, and reading history.",
    domain: "learning",
    policy: {
      visibility: "authenticated",
      scopes: ["learning:read"],
      operation: "read",
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      limit: z.number().int().min(1).max(20).default(6),
    }),
    outputSchema: z.object({ items: z.array(z.unknown()) }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const [progressRecords, readingHistory, tasks, preferredSubjects] =
        await Promise.all([
          adapter.listLearningProgress(userId),
          adapter.listReadingHistory(userId, 30),
          adapter.listStudyTasks(userId, "pending"),
          adapter.getPreferredSubjects(userId),
        ])
      const items = buildContinueLearningQueue({
        eligibleArticles: resolveEligibleCatalog(docsService),
        progressRecords,
        readingHistory,
        pendingTasks: tasks,
        preferredSubjects,
        limit: input.limit,
      })
      return { items }
    },
  })

  // 32. get_learning_activity
  registry.registerTool({
    name: "get_learning_activity",
    title: "Get Learning Activity Summary",
    description:
      "Read recorded daily study duration and completed learning event totals.",
    domain: "learning",
    policy: {
      visibility: "authenticated",
      scopes: ["learning:read"],
      operation: "read",
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      range: z.enum(["12w", "6m", "12m"]).default("12w"),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      return adapter.getLearningActivity(userId, input.range)
    },
  })

  // 33. get_subject_recommendations
  registry.registerTool({
    name: "get_subject_recommendations",
    title: "Get Subject Study Recommendations",
    description:
      "List next incomplete published topics in preferred or active subjects.",
    domain: "learning",
    policy: {
      visibility: "authenticated",
      scopes: ["learning:read"],
      operation: "read",
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      subjectKey: z.string().max(80).optional(),
      limit: z.number().int().min(1).max(20).default(8),
    }),
    outputSchema: z.object({ recommendations: z.array(z.unknown()) }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const [progress, preferredSubjects] = await Promise.all([
        adapter.listLearningProgress(userId),
        adapter.getPreferredSubjects(userId),
      ])
      const completed = new Set(
        progress
          .filter((p) => p.status === "completed")
          .map((p) => p.articleKey),
      )
      const eligible = resolveEligibleCatalog(docsService)
      const recommendations = eligible
        .filter((a) => !completed.has(a.articleKey))
        .filter((a) => !input.subjectKey || a.subjectKey === input.subjectKey)
        .sort((a, b) => {
          const ap = preferredSubjects.includes(a.subjectKey) ? 0 : 1
          const bp = preferredSubjects.includes(b.subjectKey) ? 0 : 1
          return ap - bp || a.order - b.order
        })
        .slice(0, input.limit)
      return { recommendations }
    },
  })
}
