import {
  studySessionTypes,
  studyTaskPriorities,
  studyTaskStatuses,
} from "@rabit/workspace"
import { z } from "zod"
import { McpPolicyError, type CapabilityRegistry } from "../../contracts"
import {
  requireWorkspaceActor,
  type WorkspaceMcpAdapter,
} from "./adapter"

export function registerStudyManagementTools(
  registry: CapabilityRegistry,
  workspaceAdapter?: WorkspaceMcpAdapter,
): void {
  const isAvailable = () => Boolean(workspaceAdapter?.isConfigured())

  // 34. list_study_sessions
  registry.registerTool({
    name: "list_study_sessions",
    title: "List Study Sessions",
    description:
      "Retrieve active and completed study sessions logged by the authenticated user.",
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
      limit: z.number().int().min(1).max(100).default(25),
    }),
    outputSchema: z.object({ sessions: z.array(z.unknown()) }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const sessions = await adapter.listStudySessions(userId, input.limit)
      return { sessions }
    },
  })

  // 35. start_study_session
  registry.registerTool({
    name: "start_study_session",
    title: "Start Study Session",
    description:
      "Start a server-backed stopwatch, countdown, or Pomodoro focus session.",
    domain: "learning",
    policy: {
      visibility: "authenticated",
      scopes: ["learning:write"],
      operation: "write",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      sessionType: z.enum(studySessionTypes).default("countdown"),
      presetMinutes: z.number().int().min(1).max(180).nullable().optional(),
      breakMinutes: z.number().int().min(1).max(60).nullable().optional(),
      subjectKey: z.string().trim().max(80).nullable().optional(),
      articleKey: z.string().trim().max(200).nullable().optional(),
      noteId: z.string().uuid().nullable().optional(),
    }),
    outputSchema: z.object({ session: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const session = await adapter.startStudySession(userId, input)
      return { session }
    },
  })

  // 36. pause_study_session
  registry.registerTool({
    name: "pause_study_session",
    title: "Pause Study Session",
    description: "Pause the user's active study session without losing elapsed time.",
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
    inputSchema: z.object({ sessionId: z.string().uuid() }),
    outputSchema: z.object({ session: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const session = await adapter.transitionStudySession(userId, {
        sessionId: input.sessionId,
        action: "pause",
      })
      if (!session) {
        throw new McpPolicyError("NOT_FOUND", "Study session not found.", 404)
      }
      return { session }
    },
  })

  // 37. resume_study_session
  registry.registerTool({
    name: "resume_study_session",
    title: "Resume Study Session",
    description: "Resume a paused study session.",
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
    inputSchema: z.object({ sessionId: z.string().uuid() }),
    outputSchema: z.object({ session: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const session = await adapter.transitionStudySession(userId, {
        sessionId: input.sessionId,
        action: "resume",
      })
      if (!session) {
        throw new McpPolicyError("NOT_FOUND", "Study session not found.", 404)
      }
      return { session }
    },
  })

  // 38. complete_study_session
  registry.registerTool({
    name: "complete_study_session",
    title: "Complete Study Session",
    description:
      "Finalize an active or paused study session and optionally store a study reflection.",
    domain: "learning",
    policy: {
      visibility: "authenticated",
      scopes: ["learning:write"],
      operation: "write",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      sessionId: z.string().uuid(),
      reflection: z.string().trim().max(2000).optional(),
    }),
    outputSchema: z.object({ session: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const session = await adapter.transitionStudySession(userId, {
        sessionId: input.sessionId,
        action: "complete",
        reflection: input.reflection,
      })
      if (!session) {
        throw new McpPolicyError("NOT_FOUND", "Study session not found.", 404)
      }
      return { session }
    },
  })

  // 39. list_study_tasks
  registry.registerTool({
    name: "list_study_tasks",
    title: "List Planned Study Tasks",
    description: "List scheduled study tasks filtered by status.",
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
      status: z.enum(studyTaskStatuses).optional(),
    }),
    outputSchema: z.object({ tasks: z.array(z.unknown()) }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const tasks = await adapter.listStudyTasks(userId, input.status)
      return { tasks }
    },
  })

  // 40. create_study_task
  registry.registerTool({
    name: "create_study_task",
    title: "Create Planned Study Task",
    description: "Add a scheduled study task to the user's personal study planner.",
    domain: "learning",
    policy: {
      visibility: "authenticated",
      scopes: ["learning:write"],
      operation: "write",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      title: z.string().trim().min(1).max(180),
      description: z.string().trim().max(800).optional(),
      subjectKey: z.string().trim().max(80).nullable().optional(),
      articleKey: z.string().trim().max(200).nullable().optional(),
      noteId: z.string().uuid().nullable().optional(),
      plannedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      estimatedMinutes: z.number().int().min(5).max(480).default(30),
      priority: z.enum(studyTaskPriorities).default("medium"),
    }),
    outputSchema: z.object({ task: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const task = await adapter.createStudyTask(userId, input)
      return { task }
    },
  })
}
