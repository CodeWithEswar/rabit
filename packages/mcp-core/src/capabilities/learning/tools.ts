import {
  buildSkillGapAndRecommendations,
  calculateLearningStreak,
  computeLevelFromXp,
  computeSkillProgress,
  curatedRoadmaps,
  evaluateAchievements,
  evaluateRoadmapProgress,
  findRankByKey,
  findRoadmapById,
  achievementDefinitions,
  recallRatings,
  resolveNextRank,
  resolveRankForLevel,
  roadmapActionSchema,
  skillDefinitions,
  type AchievementProgressSnapshot,
} from "@rabit/progression"
import type { LearningProgressState } from "@rabit/workspace"
import { z } from "zod"
import { McpPolicyError, type CapabilityRegistry } from "../../contracts"
import { requireLearningActor, type LearningMcpAdapter } from "./adapter"

function toProgressMap(
  record: Record<string, LearningProgressState>,
): Map<string, LearningProgressState> {
  return new Map(Object.entries(record))
}

export function registerLearningCapabilitiesTools(
  registry: CapabilityRegistry,
  learningAdapter?: LearningMcpAdapter,
): void {
  const isAvailable = () => Boolean(learningAdapter?.isConfigured())

  // ---- Roadmaps (10 tools) ----
  registry.registerTool({
    name: "list_roadmaps",
    title: "List Learning Roadmaps",
    description:
      "List published Rabit learning roadmaps backed by Knowledge Library articles.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.object({ roadmaps: z.array(z.unknown()) }),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      const pMap = toProgressMap(summary.progressByArticle)
      const enrollMap = new Map(summary.enrollments.map((e) => [e.roadmapId, e]))
      return {
        roadmaps: curatedRoadmaps.map((rm) => {
          const ev = evaluateRoadmapProgress(rm, pMap)
          return {
            id: rm.id,
            version: rm.version,
            title: rm.title,
            description: rm.description,
            subject: rm.subject,
            difficulty: rm.difficulty,
            estimatedHours: rm.estimatedHours,
            requiredCount: ev.requiredCount,
            completedRequiredCount: ev.completedRequiredCount,
            completionPercentage: ev.completionPercentage,
            milestonesCount: rm.milestones.length,
            enrollment: enrollMap.get(rm.id) ?? null,
          }
        }),
      }
    },
  })

  registry.registerTool({
    name: "get_roadmap",
    title: "Get Roadmap Definition",
    description: "Retrieve phases, nodes, edges, and milestones for a roadmap.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({ roadmapId: z.string().trim().min(1) }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const rm = findRoadmapById(input.roadmapId)
      if (!rm) throw new McpPolicyError("NOT_FOUND", "Roadmap not found.", 404)
      const summary = await adapter.getSummary(userId)
      const ev = evaluateRoadmapProgress(rm, toProgressMap(summary.progressByArticle))
      return {
        roadmap: rm,
        evaluated: ev,
        enrollment: summary.enrollments.find((e) => e.roadmapId === rm.id) ?? null,
      }
    },
  })

  registry.registerTool({
    name: "get_roadmap_progress",
    title: "Get Roadmap Progress",
    description: "Evaluate completed vs remaining required topics on a roadmap.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({ roadmapId: z.string().trim().min(1) }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const rm = findRoadmapById(input.roadmapId)
      if (!rm) throw new McpPolicyError("NOT_FOUND", "Roadmap not found.", 404)
      const summary = await adapter.getSummary(userId)
      const ev = evaluateRoadmapProgress(rm, toProgressMap(summary.progressByArticle))
      return {
        roadmapId: rm.id,
        title: rm.title,
        requiredCount: ev.requiredCount,
        completedRequiredCount: ev.completedRequiredCount,
        optionalCount: ev.optionalCount,
        completedOptionalCount: ev.completedOptionalCount,
        completionPercentage: ev.completionPercentage,
        completedMilestoneKeys: ev.completedMilestoneKeys,
        isCompleted: ev.isCompleted,
        enrollment: summary.enrollments.find((e) => e.roadmapId === rm.id) ?? null,
      }
    },
  })

  registry.registerTool({
    name: "get_roadmap_node",
    title: "Get Roadmap Node",
    description: "Inspect a single topic node within a learning roadmap.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({ roadmapId: z.string().trim().min(1), nodeId: z.string().trim().min(1) }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const rm = findRoadmapById(input.roadmapId)
      if (!rm) throw new McpPolicyError("NOT_FOUND", "Roadmap not found.", 404)
      const summary = await adapter.getSummary(userId)
      const ev = evaluateRoadmapProgress(rm, toProgressMap(summary.progressByArticle))
      const node = ev.nodes.find((n) => n.id === input.nodeId)
      if (!node) throw new McpPolicyError("NOT_FOUND", "Roadmap node not found.", 404)
      return { node }
    },
  })

  registry.registerTool({
    name: "get_roadmap_prerequisites",
    title: "Get Roadmap Prerequisites",
    description: "Inspect required and optional prerequisite nodes for a topic.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({ roadmapId: z.string().trim().min(1), nodeId: z.string().trim().min(1) }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const rm = findRoadmapById(input.roadmapId)
      if (!rm) throw new McpPolicyError("NOT_FOUND", "Roadmap not found.", 404)
      const summary = await adapter.getSummary(userId)
      const ev = evaluateRoadmapProgress(rm, toProgressMap(summary.progressByArticle))
      const node = ev.nodes.find((n) => n.id === input.nodeId)
      if (!node) throw new McpPolicyError("NOT_FOUND", "Roadmap node not found.", 404)
      return {
        nodeId: node.id,
        title: node.title,
        state: node.state,
        requiredPrerequisites: ev.nodes.filter((n) =>
          node.requiredPredecessorIds.includes(n.id),
        ),
        optionalPrerequisites: ev.nodes.filter((n) =>
          node.optionalPredecessorIds.includes(n.id),
        ),
        unmetRequiredTitles: node.unmetRequiredTitles,
      }
    },
  })

  registry.registerTool({
    name: "get_roadmap_milestones",
    title: "Get Roadmap Milestones",
    description: "List milestones, required topic sets, and completion state.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({ roadmapId: z.string().trim().min(1) }),
    outputSchema: z.object({ milestones: z.array(z.unknown()) }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const rm = findRoadmapById(input.roadmapId)
      if (!rm) throw new McpPolicyError("NOT_FOUND", "Roadmap not found.", 404)
      const summary = await adapter.getSummary(userId)
      const ev = evaluateRoadmapProgress(rm, toProgressMap(summary.progressByArticle))
      return {
        milestones: rm.milestones.map((m) => ({
          ...m,
          completed: ev.completedMilestoneKeys.includes(m.key),
        })),
      }
    },
  })

  for (const [name, action, title, desc] of [
    ["enroll_roadmap", "enroll", "Enroll in Roadmap", "Enroll in or activate a Rabit learning roadmap."],
    ["pause_roadmap", "pause", "Pause Roadmap", "Pause an active roadmap enrollment without losing topic progress."],
    ["resume_roadmap", "resume", "Resume Roadmap", "Resume a paused roadmap enrollment."],
  ] as const) {
    registry.registerTool({
      name,
      title,
      description: desc,
      domain: "learning",
      policy: { visibility: "authenticated", scopes: ["learning:write"], operation: "write" },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      available: isAvailable,
      inputSchema: z.object({
        roadmapId: roadmapActionSchema.shape.roadmapId,
        targetDate: roadmapActionSchema.shape.targetDate,
      }),
      outputSchema: z.object({ enrollment: z.unknown() }),
      handler: async (input, ctx) => {
        const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
        if (!findRoadmapById(input.roadmapId)) {
          throw new McpPolicyError("NOT_FOUND", "Roadmap not found.", 404)
        }
        const enrollment = await adapter.mutateRoadmapEnrollment(userId, {
          roadmapId: input.roadmapId,
          action,
          targetDate: input.targetDate,
        })
        return { enrollment }
      },
    })
  }

  registry.registerTool({
    name: "get_next_topic",
    title: "Get Next Recommended Topic",
    description: "Resolve prerequisite-ready next topics for the user's active roadmap.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({ roadmapId: z.string().trim().optional() }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      const enrolled = input.roadmapId
        ? [input.roadmapId]
        : summary.enrollments.filter((e) => e.status === "active").map((e) => e.roadmapId)
      const report = buildSkillGapAndRecommendations({
        progressByArticle: toProgressMap(summary.progressByArticle),
        enrolledRoadmapIds: enrolled,
        preferredSubjects: summary.preferredSubjects,
        revisions: summary.revisionItems,
      })
      return { nextTopic: report.recommendations[0] ?? null, candidates: report.recommendations }
    },
  })

  // ---- Progression (7 read-only tools — zero XP mutation tools exposed) ----
  registry.registerTool({
    name: "get_learning_progression",
    title: "Get Learning Progression",
    description: "Retrieve authoritative total XP, current level, within-level XP, and developer rank.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.looseObject({}),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      const breakdown = computeLevelFromXp(summary.progression.totalXp)
      const rank = findRankByKey(summary.progression.currentRankKey) ?? resolveRankForLevel(breakdown.level)
      const nextRank = resolveNextRank(rank.key)
      return {
        progression: summary.progression,
        levelBreakdown: breakdown,
        rank,
        nextRank,
      }
    },
  })

  registry.registerTool({
    name: "get_xp_history",
    title: "Get XP Ledger History",
    description: "Retrieve paginated entries from the append-only XP ledger.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({
      limit: z.number().int().min(1).max(100).default(25),
      offset: z.number().int().min(0).default(0),
      ruleKey: z.string().trim().optional(),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      return adapter.listXpTransactions(userId, input)
    },
  })

  registry.registerTool({
    name: "get_current_level",
    title: "Get Current Level & Rank",
    description: "Return exact level curve breakdown and developer rank.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.looseObject({}),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      const breakdown = computeLevelFromXp(summary.progression.totalXp)
      const rank = resolveRankForLevel(breakdown.level)
      return { ...breakdown, rank }
    },
  })

  registry.registerTool({
    name: "get_achievements",
    title: "Get Achievements",
    description: "List active achievements with unlock status and non-secret criteria.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.object({ achievements: z.array(z.unknown()) }),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      const unlockedMap = new Map(summary.unlockedAchievements.map((u) => [u.achievementKey, u]))
      const progMap = new Map(summary.achievementProgress.map((p) => [p.achievementKey, p.currentValue]))
      return {
        achievements: achievementDefinitions
          .filter((d) => d.isActive)
          .map((def) => {
            const u = unlockedMap.get(def.key)
            const hidden = def.isSecret && !u
            return {
              key: def.key,
              name: hidden ? "Secret achievement" : def.name,
              description: hidden ? "Unlock to reveal criteria." : def.description,
              category: def.category,
              rarity: def.rarity,
              unlocked: Boolean(u),
              unlockedAt: u?.unlockedAt ?? null,
              currentValue: u ? def.targetValue : (progMap.get(def.key) ?? 0),
              targetValue: def.targetValue,
            }
          }),
      }
    },
  })

  registry.registerTool({
    name: "get_achievement_progress",
    title: "Get Achievement Progress",
    description: "Inspect numeric progress toward active achievement milestones.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.object({ progress: z.array(z.unknown()) }),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      const dummySnapshot: AchievementProgressSnapshot = {
        completedTopicsCount: 0,
        notesCount: 0,
        completedStudySessions900s: 0,
        longestStreakDays: summary.streak.longestStreak,
        completedRoadmapsCount: 0,
        completedRevisionsCount: summary.revisionReviews.length,
        currentLevel: summary.progression.currentLevel,
        algorithmTopicsCompleted: 0,
        dataStructureTopicsCompleted: 0,
        completedObjectivesCount: 0,
      }
      void evaluateAchievements(dummySnapshot)
      return { progress: summary.achievementProgress }
    },
  })

  registry.registerTool({
    name: "get_learning_streak",
    title: "Get Learning Streak",
    description: "Retrieve qualifying learning day streak metrics and planned rest days.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.looseObject({}),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      return {
        ...calculateLearningStreak({
          qualifyingDateKeys: summary.streak.qualifyingDates,
          timezone: summary.timezone,
          restDays: summary.streak.restDays,
        }),
      }
    },
  })

  registry.registerTool({
    name: "get_progression_summary",
    title: "Get Full Progression Summary",
    description: "Combined snapshot of level, rank, streak, roadmaps, objectives, and due revisions.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.looseObject({}),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      return {
        levelBreakdown: computeLevelFromXp(summary.progression.totalXp),
        rank: findRankByKey(summary.progression.currentRankKey),
        streak: summary.streak,
        unlockedAchievementsCount: summary.unlockedAchievements.length,
        activeObjectivesCount: summary.objectives.filter(
          (o) => o.status === "available" || o.status === "in_progress",
        ).length,
        dueRevisionsCount: summary.revisionItems.filter(
          (r) => Date.parse(r.dueAt) <= Date.now(),
        ).length,
      }
    },
  })

  // ---- Skills & Recommendations (5 tools) ----
  registry.registerTool({
    name: "list_skills",
    title: "List Skill Taxonomy",
    description: "List stable Rabit CS skill definitions and linked article keys.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.object({ skills: z.array(z.unknown()) }),
    handler: async (_input, ctx) => {
      requireLearningActor(learningAdapter, ctx)
      return { skills: [...skillDefinitions] }
    },
  })

  registry.registerTool({
    name: "get_skill_progress",
    title: "Get Skill Evidence",
    description: "Inspect content completion and revision evidence per skill independently.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.object({ skills: z.array(z.unknown()), disclaimer: z.string() }),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      return {
        skills: computeSkillProgress({
          progressByArticle: toProgressMap(summary.progressByArticle),
          revisions: summary.revisionItems,
        }),
        disclaimer:
          "Shows completed guide topics and self-reported revision history separately; objective assessment evidence arrives in Phase 21.",
      }
    },
  })

  registry.registerTool({
    name: "get_skill_gaps",
    title: "Analyze Rule-Based Skill Gaps",
    description: "Identify missing foundational prerequisites and incomplete required roadmap topics.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.looseObject({}),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      return {
        ...buildSkillGapAndRecommendations({
          progressByArticle: toProgressMap(summary.progressByArticle),
          enrolledRoadmapIds: summary.enrollments
            .filter((e) => e.status === "active")
            .map((e) => e.roadmapId),
          preferredSubjects: summary.preferredSubjects,
          revisions: summary.revisionItems,
        }),
      }
    },
  })

  registry.registerTool({
    name: "get_learning_recommendations",
    title: "Get Learning Recommendations",
    description: "Return deterministic recommendations with transparent rule-based explanations.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.object({ recommendations: z.array(z.unknown()) }),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      const gap = buildSkillGapAndRecommendations({
        progressByArticle: toProgressMap(summary.progressByArticle),
        enrolledRoadmapIds: summary.enrollments
          .filter((e) => e.status === "active")
          .map((e) => e.roadmapId),
        preferredSubjects: summary.preferredSubjects,
        revisions: summary.revisionItems,
      })
      return { recommendations: gap.recommendations }
    },
  })

  registry.registerTool({
    name: "get_learning_plan",
    title: "Get Personal Learning Plan",
    description: "Combine active roadmaps, study targets, daily objectives, and due revisions.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.looseObject({}),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      return {
        dailyStudyMinutes: summary.dailyStudyMinutes,
        preferredSubjects: summary.preferredSubjects,
        enrollments: summary.enrollments,
        objectives: summary.objectives,
        dueRevisions: summary.revisionItems.filter(
          (r) => Date.parse(r.dueAt) <= Date.now(),
        ),
      }
    },
  })

  // ---- Objectives (5 tools — no direct completion tool) ----
  registry.registerTool({
    name: "get_daily_objectives",
    title: "Get Daily Objectives",
    description: "List current local-day optional learning objectives.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.object({ objectives: z.array(z.unknown()) }),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      return {
        objectives: summary.objectives.filter(
          (o) => o.period === "daily" && o.status !== "expired",
        ),
      }
    },
  })

  registry.registerTool({
    name: "get_weekly_objectives",
    title: "Get Weekly Objectives",
    description: "List current ISO-week optional learning objectives.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.object({ objectives: z.array(z.unknown()) }),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      return {
        objectives: summary.objectives.filter(
          (o) => o.period === "weekly" && o.status !== "expired",
        ),
      }
    },
  })

  registry.registerTool({
    name: "get_objective_progress",
    title: "Get Objective Progress",
    description: "Inspect progress counts across all active daily and weekly objectives.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.object({ objectives: z.array(z.unknown()) }),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      return { objectives: summary.objectives }
    },
  })

  registry.registerTool({
    name: "dismiss_objective",
    title: "Dismiss Objective",
    description: "Opt out of an active daily or weekly objective cleanly.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:write"], operation: "write" },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({ objectiveId: z.string().uuid() }),
    outputSchema: z.object({ dismissed: z.boolean() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const dismissed = await adapter.dismissObjective(userId, input.objectiveId)
      return { dismissed }
    },
  })

  registry.registerTool({
    name: "update_learning_targets",
    title: "Update Learning Targets",
    description: "Configure daily study minutes target or planned rest days (up to 2/week).",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:write"], operation: "write" },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({
      dailyStudyMinutes: z.union([z.literal(0), z.literal(15), z.literal(30), z.literal(60)]).optional(),
      restDays: z.array(z.number().int().min(0).max(6)).max(2).optional(),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      return adapter.updateLearningTargets(userId, input)
    },
  })

  // ---- Spaced Revision (6 tools) ----
  registry.registerTool({
    name: "get_due_revisions",
    title: "Get Due Revisions",
    description: "Retrieve topics currently due or overdue for spaced recall.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.object({ dueItems: z.array(z.unknown()) }),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      const now = Date.now()
      return {
        dueItems: summary.revisionItems.filter((i) => Date.parse(i.dueAt) <= now),
      }
    },
  })

  registry.registerTool({
    name: "get_revision_schedule",
    title: "Get Revision Schedule",
    description: "List all scheduled spaced revision items sorted by due timestamp.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.object({ items: z.array(z.unknown()) }),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      return { items: summary.revisionItems }
    },
  })

  registry.registerTool({
    name: "get_revision_history",
    title: "Get Revision Review History",
    description: "Retrieve recent spaced revision submissions and interval changes.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.object({ reviews: z.array(z.unknown()) }),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      return { reviews: summary.revisionReviews }
    },
  })

  registry.registerTool({
    name: "get_revision_item",
    title: "Get Revision Item",
    description: "Inspect scheduling interval, repetitions, and last rating for a single revision item.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:read"], operation: "read" },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({ revisionItemId: z.string().uuid() }),
    outputSchema: z.object({ item: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const summary = await adapter.getSummary(userId)
      const item = summary.revisionItems.find((r) => r.id === input.revisionItemId)
      if (!item) throw new McpPolicyError("NOT_FOUND", "Revision item not found.", 404)
      return { item }
    },
  })

  registry.registerTool({
    name: "create_revision_item",
    title: "Schedule Topic for Revision",
    description: "Add an eligible Knowledge Library topic to the user's spaced revision schedule.",
    domain: "learning",
    policy: { visibility: "authenticated", scopes: ["learning:write"], operation: "write" },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({
      articleKey: z.string().trim().min(1).max(200),
      subjectKey: z.string().trim().max(80).nullable().optional(),
    }),
    outputSchema: z.object({ item: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const item = await adapter.createRevisionItem(userId, input)
      return { item }
    },
  })

  registry.registerTool({
    name: "submit_revision_feedback",
    title: "Submit Revision Recall Feedback",
    description:
      "Record explicit user-confirmed self-reported recall feedback (Again/Hard/Good/Easy) on a due revision item.",
    domain: "learning",
    policy: {
      visibility: "authenticated",
      scopes: ["learning:write"],
      operation: "write",
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    available: isAvailable,
    inputSchema: z.object({
      revisionItemId: z.string().uuid(),
      rating: z.enum(recallRatings),
      notes: z.string().trim().max(800).optional(),
      userConfirmedRecall: z.literal(true),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      return adapter.submitRevisionFeedback(userId, input)
    },
  })
}
