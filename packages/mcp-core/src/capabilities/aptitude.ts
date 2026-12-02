import {
  aptitudeCategories,
  filterTsdQuestions,
  findAptitudeLesson,
  findAptitudeTopic,
  findFormulaById,
  listPublishedAptitudeTopics,
  listPublishedLessonsForTopic,
  solveBasicMotion,
  solveBoatAndStream,
  solveCircularTrack,
  solveEarlyLateArrival,
  solveEqualDistanceAverage,
  solveLinearRace,
  solveRelativeMotion,
  solveTrainCrossing,
  stripQuestionSecrets,
  tsdFormulas,
} from "@rabit/aptitude-engine"
import { z } from "zod"
import {
  CapabilityRegistry,
  McpPolicyError,
  type CapabilityPolicy,
} from "../contracts"
import {
  requireLearningActor,
  type LearningMcpAdapter,
} from "./learning/adapter"

const aptitudePublicReadPolicy: CapabilityPolicy = {
  visibility: "public",
  scopes: ["docs:read"],
  operation: "read",
  verification: "none",
}

const aptitudeAuthReadPolicy: CapabilityPolicy = {
  visibility: "authenticated",
  scopes: ["learning:read"],
  operation: "read",
  verification: "none",
}

export function registerAptitudeCapabilities(
  registry: CapabilityRegistry,
  learningAdapter?: LearningMcpAdapter,
) {
  registry.registerTool({
    name: "list_aptitude_categories",
    title: "List aptitude categories",
    description:
      "List Aptitude learning categories (Verbal, Non-Verbal with Quantitative Aptitude subcategory, Reasoning) and published counts.",
    domain: "learning",
    policy: aptitudePublicReadPolicy,
    annotations: { readOnlyHint: true },
    inputSchema: z.strictObject({}),
    outputSchema: z.strictObject({
      categories: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          description: z.string(),
          publishedTopicCount: z.number(),
        }),
      ),
    }),
    handler: async () => ({
      categories: aptitudeCategories.map((cat) => ({
        id: cat.id,
        title: cat.title,
        description: cat.description,
        publishedTopicCount: listPublishedAptitudeTopics(cat.id).length,
      })),
    }),
  })

  registry.registerTool({
    name: "list_aptitude_topics",
    title: "List published aptitude topics",
    description:
      "List published Aptitude topics (excludes unimplemented future curriculum placeholders).",
    domain: "learning",
    policy: aptitudePublicReadPolicy,
    annotations: { readOnlyHint: true },
    inputSchema: z.strictObject({
      category: z.enum(["verbal", "non-verbal", "reasoning"]).optional(),
    }),
    outputSchema: z.strictObject({
      topics: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          description: z.string(),
          category: z.string(),
          subcategory: z.string().nullable(),
          href: z.string(),
          lessonCount: z.number(),
        }),
      ),
    }),
    handler: async (input) => ({
      topics: listPublishedAptitudeTopics(input.category).map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        category: t.category,
        subcategory: t.subcategory ?? null,
        href: t.href,
        lessonCount: t.lessonIds.length,
      })),
    }),
  })

  registry.registerTool({
    name: "get_aptitude_topic",
    title: "Get aptitude topic metadata",
    description: "Retrieve a published Aptitude topic and its ordered lessons.",
    domain: "learning",
    policy: aptitudePublicReadPolicy,
    annotations: { readOnlyHint: true },
    inputSchema: z.strictObject({
      topicId: z.string().trim().min(1).max(64),
    }),
    outputSchema: z.strictObject({
      id: z.string(),
      title: z.string(),
      description: z.string(),
      href: z.string(),
      lessons: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          order: z.number(),
          difficulty: z.string(),
          estimatedMinutes: z.number(),
          href: z.string(),
        }),
      ),
    }),
    handler: async (input) => {
      const topic = findAptitudeTopic(input.topicId)
      if (!topic || !topic.published) {
        throw new McpPolicyError(
          "NOT_FOUND",
          `Published topic "${input.topicId}" was not found.`,
        )
      }
      return {
        id: topic.id,
        title: topic.title,
        description: topic.description,
        href: topic.href,
        lessons: listPublishedLessonsForTopic(topic.id).map((l) => ({
          id: l.id,
          title: l.title,
          order: l.order,
          difficulty: l.difficulty,
          estimatedMinutes: l.estimatedMinutes,
          href: l.href,
        })),
      }
    },
  })

  registry.registerTool({
    name: "get_aptitude_lesson",
    title: "Get aptitude lesson metadata",
    description: "Retrieve objectives, canonical route, and metadata for a published Aptitude lesson.",
    domain: "learning",
    policy: aptitudePublicReadPolicy,
    annotations: { readOnlyHint: true },
    inputSchema: z.strictObject({
      lessonId: z.string().trim().min(1).max(80),
    }),
    outputSchema: z.strictObject({
      id: z.string(),
      topicId: z.string(),
      articleKey: z.string(),
      title: z.string(),
      order: z.number(),
      difficulty: z.string(),
      estimatedMinutes: z.number(),
      href: z.string(),
      objectives: z.array(z.string()),
    }),
    handler: async (input) => {
      const lesson = findAptitudeLesson(input.lessonId)
      if (!lesson || !lesson.published) {
        throw new McpPolicyError(
          "NOT_FOUND",
          `Published lesson "${input.lessonId}" was not found.`,
        )
      }
      return {
        id: lesson.id,
        topicId: lesson.topicId,
        articleKey: lesson.articleKey,
        title: lesson.title,
        order: lesson.order,
        difficulty: lesson.difficulty,
        estimatedMinutes: lesson.estimatedMinutes,
        href: lesson.href,
        objectives: [...lesson.objectives],
      }
    },
  })

  registry.registerTool({
    name: "list_aptitude_formulas",
    title: "List aptitude formulas",
    description: "Search and list verified Aptitude formulas with LaTeX and conditions.",
    domain: "learning",
    policy: aptitudePublicReadPolicy,
    annotations: { readOnlyHint: true },
    inputSchema: z.strictObject({
      topicId: z.string().trim().optional(),
      query: z.string().trim().max(80).optional(),
    }),
    outputSchema: z.strictObject({
      formulas: z.array(
        z.object({
          id: z.string(),
          topicId: z.string(),
          title: z.string(),
          latex: z.string(),
          conditionSummary: z.string(),
          difficulty: z.string(),
        }),
      ),
    }),
    handler: async (input) => {
      const q = input.query?.toLowerCase()
      const items = tsdFormulas.filter(
        (f) =>
          (!input.topicId || f.topicId === input.topicId) &&
          (!q ||
            f.title.toLowerCase().includes(q) ||
            f.conditionSummary.toLowerCase().includes(q)),
      )
      return {
        formulas: items.map((f) => ({
          id: f.id,
          topicId: f.topicId,
          title: f.title,
          latex: f.latex,
          conditionSummary: f.conditionSummary,
          difficulty: f.difficulty,
        })),
      }
    },
  })

  registry.registerTool({
    name: "get_aptitude_formula",
    title: "Get aptitude formula derivation",
    description: "Retrieve a verified Aptitude formula with variables, assumptions, and derivation steps.",
    domain: "learning",
    policy: aptitudePublicReadPolicy,
    annotations: { readOnlyHint: true },
    inputSchema: z.strictObject({
      formulaId: z.string().trim().min(1).max(64),
    }),
    outputSchema: z.strictObject({
      id: z.string(),
      title: z.string(),
      latex: z.string(),
      conditionSummary: z.string(),
      assumptions: z.array(z.string()),
      derivationSteps: z.array(
        z.object({
          title: z.string(),
          explanation: z.string(),
          latex: z.string().nullable(),
        }),
      ),
    }),
    handler: async (input) => {
      const f = findFormulaById(input.formulaId)
      if (!f) {
        throw new McpPolicyError("NOT_FOUND", `Formula "${input.formulaId}" not found.`)
      }
      return {
        id: f.id,
        title: f.title,
        latex: f.latex,
        conditionSummary: f.conditionSummary,
        assumptions: [...f.assumptions],
        derivationSteps: f.derivation.map((s) => ({
          title: s.title,
          explanation: s.explanation,
          latex: s.latex ?? null,
        })),
      }
    },
  })

  registry.registerTool({
    name: "solve_aptitude_problem",
    title: "Solve registered aptitude motion problem",
    description:
      "Deterministically solve a registered Time, Speed & Distance problem type using exact rational arithmetic (no arbitrary code execution).",
    domain: "learning",
    policy: aptitudePublicReadPolicy,
    annotations: { readOnlyHint: true },
    inputSchema: z.strictObject({
      problemType: z.enum([
        "basic-distance",
        "basic-speed",
        "basic-time",
        "equal-distance-average",
        "relative-toward",
        "train-platform",
        "boat-upstream",
        "linear-race",
        "circular-same",
        "circular-opposite",
        "early-late",
      ]),
      a: z.number().finite(),
      b: z.number().finite(),
      c: z.number().finite().optional(),
      d: z.number().finite().optional(),
    }),
    outputSchema: z.strictObject({
      status: z.string(),
      message: z.string(),
      formattedAnswer: z.string().nullable(),
      exactAnswer: z.string().nullable(),
      steps: z.array(
        z.object({
          title: z.string(),
          explanation: z.string(),
        }),
      ),
    }),
    handler: async (input) => {
      const res = (() => {
        switch (input.problemType) {
          case "basic-distance":
            return solveBasicMotion({ solveFor: "distance", speed: input.a, time: input.b })
          case "basic-speed":
            return solveBasicMotion({ solveFor: "speed", distance: input.a, time: input.b })
          case "basic-time":
            return solveBasicMotion({ solveFor: "time", distance: input.a, speed: input.b })
          case "equal-distance-average":
            return solveEqualDistanceAverage({ speedA: input.a, speedB: input.b })
          case "relative-toward":
            return solveRelativeMotion({
              scenario: "toward",
              speedA: input.a,
              speedB: input.b,
              separation: input.c ?? 100,
            })
          case "train-platform":
            return solveTrainCrossing({
              scenario: "platform",
              lengthA: input.a,
              obstacleOrLengthB: input.b,
              speedA: input.c ?? 54,
            })
          case "boat-upstream":
            return solveBoatAndStream({
              boatSpeed: input.a,
              streamSpeed: input.b,
              distance: input.c ?? 20,
              direction: "upstream",
            })
          case "linear-race":
            return solveLinearRace({
              raceLength: input.a,
              speedA: input.b,
              speedB: input.c ?? 8,
            })
          case "circular-same":
            return solveCircularTrack({
              circumference: input.a,
              speedA: input.b,
              speedB: input.c ?? 4,
              direction: "same",
            })
          case "circular-opposite":
            return solveCircularTrack({
              circumference: input.a,
              speedA: input.b,
              speedB: input.c ?? 4,
              direction: "opposite",
            })
          case "early-late":
            return solveEarlyLateArrival({
              slowSpeed: input.a,
              fastSpeed: input.b,
              lateDuration: input.c ?? 30,
              earlyDuration: input.d ?? 30,
            })
        }
      })()

      return {
        status: res.status,
        message: res.message,
        formattedAnswer: res.solution?.answer.formatted ?? null,
        exactAnswer: res.solution?.answer.value.exactString ?? null,
        steps:
          res.solution?.steps.map((s) => ({
            title: s.title,
            explanation: s.explanation,
          })) ?? [],
      }
    },
  })

  registry.registerTool({
    name: "generate_aptitude_practice",
    title: "Generate aptitude practice set",
    description:
      "Generate a bounded deterministic practice set without exposing protected answers or solution steps.",
    domain: "learning",
    policy: aptitudePublicReadPolicy,
    annotations: { readOnlyHint: true },
    inputSchema: z.strictObject({
      lessonId: z.string().trim().optional(),
      difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
      count: z.number().int().min(1).max(20).default(5),
      seed: z.number().int().min(1).max(2_147_483_647).default(2026),
    }),
    outputSchema: z.strictObject({
      questions: z.array(
        z.object({
          id: z.string(),
          lessonId: z.string(),
          difficulty: z.string(),
          type: z.string(),
          statement: z.string(),
          options: z
            .array(z.object({ id: z.string(), label: z.string() }))
            .optional(),
        }),
      ),
    }),
    handler: async (input) => {
      const qs = filterTsdQuestions({
        lessonId: input.lessonId,
        difficulty: input.difficulty,
        count: input.count,
        seed: input.seed,
      }).map((q) => stripQuestionSecrets(q, false))

      return {
        questions: qs.map((q) => ({
          id: q.id,
          lessonId: q.lessonId,
          difficulty: q.difficulty,
          type: q.type,
          statement: q.statement,
          options: q.options ? [...q.options] : undefined,
        })),
      }
    },
  })

  if (learningAdapter) {
    registry.registerTool({
      name: "get_aptitude_learning_progress",
      title: "Get authenticated aptitude learning progress",
      description:
        "Retrieve lesson completion, Quantitative Aptitude roadmap state, and active aptitude progress for the authenticated learner.",
      domain: "learning",
      policy: aptitudeAuthReadPolicy,
      annotations: { readOnlyHint: true },
      available: () => learningAdapter.isConfigured(),
      inputSchema: z.strictObject({}),
      outputSchema: z.strictObject({
        totalLevel: z.number(),
        totalXp: z.number(),
        aptitudeRoadmapsCount: z.number(),
        completedLessonsCount: z.number(),
        publishedLessonsCount: z.number(),
      }),
      handler: async (_input, ctx) => {
        const { adapter, userId } = requireLearningActor(learningAdapter, ctx)
        const summary = await adapter.getSummary(userId)
        const lessons = listPublishedLessonsForTopic("time-speed-distance")
        const completedLessonsCount = lessons.filter(
          (l) => summary.progressByArticle[l.articleKey] === "completed",
        ).length
        return {
          totalLevel: summary.progression.currentLevel,
          totalXp: summary.progression.totalXp,
          aptitudeRoadmapsCount: summary.enrollments.filter((e) =>
            e.roadmapId.startsWith("quantitative-"),
          ).length,
          completedLessonsCount,
          publishedLessonsCount: lessons.length,
        }
      },
    })
  }
}
