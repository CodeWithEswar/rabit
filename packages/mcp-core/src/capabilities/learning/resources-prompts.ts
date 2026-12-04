import {
  buildSkillGapAndRecommendations,
  calculateLearningStreak,
  computeLevelFromXp,
  computeSkillProgress,
  evaluateRoadmapProgress,
  findRoadmapById,
} from "@rabit/progression"
import type { LearningProgressState } from "@rabit/workspace"
import { z } from "zod"
import { McpPolicyError, type CapabilityRegistry } from "../../contracts"
import { requireLearningActor, type LearningMcpAdapter } from "./adapter"

export function registerLearningResourcesAndPrompts(
  registry: CapabilityRegistry,
  learningAdapter?: LearningMcpAdapter,
): void {
  const isAvailable = () => Boolean(learningAdapter?.isConfigured())

  const registerJsonResource = (params: {
    name: string
    uri: string
    title: string
    description: string
    load: (adapter: LearningMcpAdapter, userId: string) => Promise<unknown>
  }) => {
    registry.registerResource({
      name: params.name,
      uri: params.uri,
      title: params.title,
      description: params.description,
      mimeType: "application/json",
      domain: "learning",
      policy: {
        visibility: "authenticated",
        scopes: ["learning:read"],
        operation: "read",
      },
      available: isAvailable,
      read: async (ctx) => {
        const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
        const payload = await params.load(adapter, userId)
        return {
          text: JSON.stringify(payload, null, 2),
          mimeType: "application/json",
        }
      },
    })
  }

  registerJsonResource({
    name: "learning_progression",
    uri: "rabit://learning/progression",
    title: "Developer Progression Projection",
    description: "Current XP balance, level curve breakdown, and developer rank.",
    load: async (a, uid) => {
      const s = await a.getSummary(uid)
      return {
        progression: s.progression,
        levelBreakdown: computeLevelFromXp(s.progression.totalXp),
      }
    },
  })

  registerJsonResource({
    name: "learning_xp_history",
    uri: "rabit://learning/xp/history",
    title: "XP Ledger Transactions",
    description: "Recent append-only XP transactions.",
    load: (a, uid) => a.listXpTransactions(uid, { limit: 40, offset: 0 }),
  })

  registry.registerResourceTemplate({
    name: "learning_roadmap_by_id",
    uriTemplate: "rabit://learning/roadmaps/{roadmapId}",
    title: "Learning Roadmap Detail",
    description: "Curated roadmap definition with the user's evaluated node states.",
    mimeType: "application/json",
    domain: "learning",
    policy: {
      visibility: "authenticated",
      scopes: ["learning:read"],
      operation: "read",
    },
    available: isAvailable,
    read: async (_uri, variables, ctx) => {
      const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
      const rm = findRoadmapById(String(variables.roadmapId ?? ""))
      if (!rm) throw new McpPolicyError("NOT_FOUND", "Roadmap not found.", 404)
      const s = await adapter.getSummary(userId)
      const pMap = new Map(Object.entries(s.progressByArticle)) as Map<
        string,
        LearningProgressState
      >
      return {
        text: JSON.stringify(
          {
            roadmap: rm,
            evaluation: evaluateRoadmapProgress(rm, pMap),
          },
          null,
          2,
        ),
        mimeType: "application/json",
      }
    },
  })

  registerJsonResource({
    name: "learning_skills",
    uri: "rabit://learning/skills",
    title: "Skill Evidence Summary",
    description: "Separate topic completion and spaced revision evidence per skill.",
    load: async (a, uid) => {
      const s = await a.getSummary(uid)
      return computeSkillProgress({
        progressByArticle: new Map(Object.entries(s.progressByArticle)),
        revisions: s.revisionItems,
      })
    },
  })

  registerJsonResource({
    name: "learning_achievements",
    uri: "rabit://learning/achievements",
    title: "Achievements & Progress",
    description: "Unlocked badges and current milestone counters.",
    load: async (a, uid) => {
      const s = await a.getSummary(uid)
      return {
        unlocked: s.unlockedAchievements,
        progress: s.achievementProgress,
      }
    },
  })

  registerJsonResource({
    name: "learning_streak",
    uri: "rabit://learning/streak",
    title: "Study Streak",
    description: "Timezone-aware streak metrics and qualifying learning days.",
    load: async (a, uid) => {
      const s = await a.getSummary(uid)
      return calculateLearningStreak({
        qualifyingDateKeys: s.streak.qualifyingDates,
        timezone: s.timezone,
        restDays: s.streak.restDays,
      })
    },
  })

  registerJsonResource({
    name: "learning_objectives",
    uri: "rabit://learning/objectives",
    title: "Daily & Weekly Objectives",
    description: "Active learning objective targets and completion counts.",
    load: async (a, uid) => {
      const s = await a.getSummary(uid)
      return s.objectives
    },
  })

  registerJsonResource({
    name: "learning_revision_due",
    uri: "rabit://learning/revision/due",
    title: "Due Spaced Revisions",
    description: "Spaced revision topics currently due for recall.",
    load: async (a, uid) => {
      const s = await a.getSummary(uid)
      const now = Date.now()
      return s.revisionItems.filter((i) => Date.parse(i.dueAt) <= now)
    },
  })

  registerJsonResource({
    name: "learning_recommendations",
    uri: "rabit://learning/recommendations",
    title: "Learning Recommendations",
    description: "Transparent rule-based next topic recommendations and skill gaps.",
    load: async (a, uid) => {
      const s = await a.getSummary(uid)
      return buildSkillGapAndRecommendations({
        progressByArticle: new Map(Object.entries(s.progressByArticle)),
        enrolledRoadmapIds: s.enrollments
          .filter((e) => e.status === "active")
          .map((e) => e.roadmapId),
        preferredSubjects: s.preferredSubjects,
        revisions: s.revisionItems,
      })
    },
  })

  // 8 Phase 19 Prompts referencing registered tools
  const promptConfigs = [
    {
      name: "plan_my_learning",
      title: "Plan My Learning",
      description: "Assemble a study sequence from active roadmaps, due revisions, and targets.",
      promptText:
        "Use get_learning_plan, list_roadmaps, and get_learning_recommendations to create an actionable study sequence tailored to my active targets without inventing unavailable topics.",
    },
    {
      name: "recommend_next_topic",
      title: "Recommend Next Topic",
      description: "Pick the highest-priority prerequisite-ready topic with explicit rationale.",
      promptText:
        "Call get_next_topic and get_due_revisions, then present the highest-priority next study step and explain its prerequisite rationale.",
    },
    {
      name: "analyze_skill_gaps",
      title: "Analyze Skill Gaps",
      description: "Inspect missing prerequisite foundations and skill evidence separately.",
      promptText:
        "Call get_skill_progress and get_skill_gaps. Present completed topics separately from revision evidence and list concrete prerequisite blockers.",
    },
    {
      name: "review_my_progress",
      title: "Review My Progress",
      description: "Summarize XP, level, rank, streak, achievements, and objectives honestly.",
      promptText:
        "Call get_progression_summary, get_learning_progression, and get_learning_streak to produce an objective summary of current learning progress.",
    },
    {
      name: "prepare_revision_session",
      title: "Prepare Revision Session",
      description: "Run an interactive recall review session for due topics without fabricating ratings.",
      promptText:
        "Call get_due_revisions to list topics due right now. Guide the user through active recall one topic at a time and wait for explicit user confirmation before calling submit_revision_feedback.",
    },
    {
      name: "explain_roadmap_prerequisites",
      title: "Explain Roadmap Prerequisites",
      description: "Explain why a roadmap node is locked or what it unlocks next.",
      argsSchema: z.object({
        roadmapId: z.string().trim().min(1).optional(),
        nodeId: z.string().trim().min(1).optional(),
      }),
      promptText:
        "Use get_roadmap_prerequisites for the requested roadmapId and nodeId and explain the prerequisite dependencies clearly.",
    },
    {
      name: "build_weekly_learning_plan",
      title: "Build Weekly Learning Plan",
      description: "Align weekly objectives, study minutes target, and rest days into a weekly cadence.",
      promptText:
        "Use get_weekly_objectives, get_learning_plan, and get_learning_streak to propose a realistic weekly schedule honoring configured rest days.",
    },
    {
      name: "review_roadmap_milestones",
      title: "Review Roadmap Milestones",
      description: "Inspect completed vs pending milestones and topic prerequisites across roadmaps.",
      promptText:
        "Call list_roadmaps and get_roadmap_milestones for enrolled roadmaps to highlight the closest upcoming milestone and remaining topics.",
    },
  ]

  for (const p of promptConfigs) {
    registry.registerPrompt({
      name: p.name,
      title: p.title,
      description: p.description,
      domain: "learning",
      policy: {
        visibility: "authenticated",
        scopes: ["learning:read"],
        operation: "read",
      },
      argsSchema: p.argsSchema ?? z.object({}),
      available: isAvailable,
      build: async (args, ctx) => {
        requireLearningActor(learningAdapter, ctx)
        const extra =
          args && typeof args === "object" && Object.keys(args).length > 0
            ? `\n\nContext arguments: ${JSON.stringify(args)}`
            : ""
        return {
          description: p.description,
          messages: [
            {
              role: "user",
              content: {
                type: "text",
                text: `Using the connected Rabit MCP server: ${p.promptText}${extra}`,
              },
            },
          ],
        }
      },
    })
  }
}
