import type { Difficulty } from "@rabit/aptitude-engine"
import { NextResponse } from "next/server"
import { z } from "zod"
import {
  buildPracticeSessionQuestions,
  checkSingleLearningQuestion,
  gradePracticeSubmission,
} from "@/features/aptitude/services/practice.server"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import { processLearningActivityEvent } from "@/features/learning/services/progression.server"

const startRequestSchema = z.object({
  action: z.literal("start"),
  lessonId: z.string().trim().optional(),
  difficulty: z.enum(["all", "beginner", "intermediate", "advanced"]).optional(),
  count: z.number().int().min(1).max(30).default(10),
  seed: z.number().int().min(1).max(2_147_483_647).default(2026),
  mode: z.enum(["learning", "topic-practice", "timed-assessment"]).default("learning"),
  questionIds: z.array(z.string()).max(30).optional(),
})

const checkRequestSchema = z.object({
  action: z.literal("check"),
  mode: z.enum(["learning", "topic-practice", "timed-assessment"]),
  questionId: z.string().min(1),
  response: z.union([z.string(), z.boolean()]),
  unitOverride: z.string().optional(),
  subResponses: z.record(z.string(), z.string()).optional(),
})

const submitRequestSchema = z.object({
  action: z.literal("submit"),
  mode: z.enum(["learning", "topic-practice", "timed-assessment"]),
  questionIds: z.array(z.string().min(1)).min(1).max(40),
  submissions: z.array(
    z.object({
      questionId: z.string().min(1),
      response: z.union([z.string(), z.boolean()]),
      unitOverride: z.string().optional(),
      subResponses: z.record(z.string(), z.string()).optional(),
    }),
  ),
  elapsedSeconds: z.number().min(0).max(14_400),
})

const requestSchema = z.discriminatedUnion("action", [
  startRequestSchema,
  checkRequestSchema,
  submitRequestSchema,
])

export async function POST(request: Request) {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    )
  }

  const parsed = requestSchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    )
  }

  const payload = parsed.data

  if (payload.action === "start") {
    const questions = buildPracticeSessionQuestions({
      lessonId: payload.lessonId,
      difficulty:
        payload.difficulty && payload.difficulty !== "all"
          ? (payload.difficulty as Difficulty)
          : undefined,
      count: payload.count,
      seed: payload.seed,
      mode: payload.mode,
      questionIds: payload.questionIds,
    })
    return NextResponse.json(
      { questions },
      { headers: { "Cache-Control": "no-store" } },
    )
  }

  if (payload.action === "check") {
    if (payload.mode === "timed-assessment") {
      return NextResponse.json(
        { error: "Immediate answer checking is disabled in timed assessment mode." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      )
    }
    const checked = checkSingleLearningQuestion({
      questionId: payload.questionId,
      response: payload.response,
      unitOverride: payload.unitOverride,
      subResponses: payload.subResponses,
    })
    if (!checked) {
      return NextResponse.json(
        { error: "Question not found." },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      )
    }
    return NextResponse.json(checked, { headers: { "Cache-Control": "no-store" } })
  }

  // Server-authoritative batch grading
  const summary = gradePracticeSubmission({
    questionIds: payload.questionIds,
    submissions: payload.submissions,
    elapsedSeconds: payload.elapsedSeconds,
  })

  // Record legitimate active objective / streak progress for authenticated MFA users
  const identity = await getServerIdentityContext()
  let rewardsGranted = 0
  if (
    identity.user &&
    identity.currentAssurance === "aal2" &&
    summary.attemptedCount > 0 &&
    summary.elapsedSeconds >= 60
  ) {
    try {
      const result = await processLearningActivityEvent(identity.user.id, {
        type: "study_session.completed",
        sessionId: `apt-practice:${Date.now()}`,
        activeDurationSeconds: summary.elapsedSeconds,
        isManualOverride: false,
      })
      rewardsGranted = result.length
    } catch {
      // Do not fail practice grading if progression ledger is offline
    }
  }

  return NextResponse.json(
    { summary, rewardsGranted },
    { headers: { "Cache-Control": "no-store" } },
  )
}
