import {
  CapabilityRegistry,
  createDiscoveryLearningAdapter,
  evaluateCapabilityPolicy,
  registerLearningCapabilities,
  type LearningMcpAdapter,
  type McpRequestContext,
  type ToolHandlerContext,
} from "@rabit/mcp-core"
import { describe, expect, it } from "vitest"

function makeCtx(
  scopes: string[],
  userId = "11111111-1111-4111-8111-111111111111",
): McpRequestContext {
  return {
    requestId: "req-learn-1",
    transport: "http",
    startedAt: Date.now(),
    signal: new AbortController().signal,
    principal: {
      authenticated: true,
      userId,
      clientId: "test-mcp-client",
      scopes,
      grantId: "grant-1",
    },
  }
}

function makeToolCtx(
  scopes: string[],
  userId = "11111111-1111-4111-8111-111111111111",
): ToolHandlerContext {
  return {
    request: makeCtx(scopes, userId),
  }
}

describe("Phase 19 Learning Progression MCP Capabilities", () => {
  it("registers all 33 learning progression tools, 9 resources/templates, and 8 prompts without any direct grant_xp/set_level tools", () => {
    const registry = new CapabilityRegistry()
    registerLearningCapabilities(registry, createDiscoveryLearningAdapter())

    const tools = registry.getTools(true)
    const resources = registry.getResources(true)
    const templates = registry.getResourceTemplates(true)
    const prompts = registry.getPrompts(true)

    expect(tools).toHaveLength(33)
    expect(resources.length + templates.length).toBe(9)
    expect(prompts).toHaveLength(8)

    const toolNames = tools.map((t) => t.name)
    expect(toolNames).not.toContain("grant_xp")
    expect(toolNames).not.toContain("set_level")
    expect(toolNames).not.toContain("unlock_achievement")

    expect(toolNames).toEqual(
      expect.arrayContaining([
        "list_roadmaps",
        "get_roadmap",
        "enroll_roadmap",
        "get_learning_progression",
        "get_xp_history",
        "get_achievements",
        "get_skill_gaps",
        "get_daily_objectives",
        "get_due_revisions",
        "submit_revision_feedback",
      ]),
    )
  })

  it("enforces learning:read / learning:write scopes and requires userConfirmedRecall on revision feedback", async () => {
    const registry = new CapabilityRegistry()
    const mockAdapter: LearningMcpAdapter = {
      ...createDiscoveryLearningAdapter(),
      isConfigured: () => true,
      submitRevisionFeedback: async (_uid, input) => ({
        review: {
          id: "rev-1",
          userId: "11111111-1111-4111-8111-111111111111",
          revisionItemId: input.revisionItemId,
          occurrenceKey: "2026-12-01T00:00:00.000Z",
          rating: input.rating,
          notes: input.notes ?? "",
          previousIntervalDays: 1,
          nextIntervalDays: 3,
          reviewedAt: new Date().toISOString(),
        },
        item: {
          id: input.revisionItemId,
          userId: "11111111-1111-4111-8111-111111111111",
          articleKey: "docs.getting-started.reading",
          subjectKey: "getting-started",
          intervalDays: 3,
          easeStep: 1,
          repetitions: 1,
          lastRating: input.rating,
          dueAt: new Date(Date.now() + 3 * 86400_000).toISOString(),
          lastReviewedAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        xpAwarded: 25,
      }),
    }

    registerLearningCapabilities(registry, mockAdapter)
    const submitTool = registry.getTools(true).find((t) => t.name === "submit_revision_feedback")!

    // Insufficient scope rejected
    expect(() =>
      evaluateCapabilityPolicy(makeCtx(["learning:read"]).principal, submitTool.policy),
    ).toThrow()

    // Explicit recall confirmation required
    expect(
      submitTool.inputSchema.safeParse({
        revisionItemId: "22222222-2222-4222-8222-222222222222",
        rating: "good",
        userConfirmedRecall: false,
      }).success,
    ).toBe(false)

    const ok = await submitTool.handler(
      {
        revisionItemId: "22222222-2222-4222-8222-222222222222",
        rating: "good",
        notes: "Recalled cleanly",
        userConfirmedRecall: true,
      },
      makeToolCtx(["learning:write"]),
    )
    expect((ok as { xpAwarded: number }).xpAwarded).toBe(25)
  })
})
