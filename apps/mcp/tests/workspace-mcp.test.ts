import {
  CapabilityRegistry,
  createDiscoveryWorkspaceAdapter,
  evaluateCapabilityPolicy,
  registerWorkspaceCapabilities,
  type McpRequestContext,
  type WorkspaceMcpAdapter,
} from "@rabit/mcp-core"
import type {
  NoteRecord,
  StudySessionRecord,
} from "@rabit/workspace"
import { describe, expect, it } from "vitest"

function makeCtx(
  scopes: string[],
  userId = "11111111-1111-4111-8111-111111111111",
): McpRequestContext {
  return {
    requestId: "req-ws-1",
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

describe("Phase 18 Workspace MCP Tools, Resources & Prompts", () => {
  it("registers all 40 workspace/learning tools, 10 resources, and 10 prompts", () => {
    const registry = new CapabilityRegistry()
    registerWorkspaceCapabilities(registry, createDiscoveryWorkspaceAdapter())

    const tools = registry.getTools(true)
    const resources = registry.getResources(true)
    const templates = registry.getResourceTemplates(true)
    const prompts = registry.getPrompts(true)

    expect(tools).toHaveLength(40)
    expect(resources.length + templates.length).toBe(10)
    expect(prompts).toHaveLength(10)

    expect(tools.map((t) => t.name)).toEqual(
      expect.arrayContaining([
        "list_notebooks",
        "create_note",
        "update_note",
        "restore_note_revision",
        "list_bookmarks",
        "create_highlight",
        "get_learning_progress",
        "start_study_session",
        "create_study_task",
      ]),
    )
  })

  it("enforces scope checks, optimistic conflict detection, and approval proposals", async () => {
    const baseNote: NoteRecord = {
      id: "22222222-2222-4222-8222-222222222222",
      userId: "11111111-1111-4111-8111-111111111111",
      notebookId: null,
      folderId: null,
      title: "Binary Search",
      bodyMarkdown: "# Binary Search\n\nHalf-interval search.",
      tags: ["algorithms"],
      revision: 3,
      isFavorite: false,
      archivedAt: null,
      deletedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    let createdProposal = false
    const mockAdapter: WorkspaceMcpAdapter = {
      ...createDiscoveryWorkspaceAdapter(),
      getNote: async (uid, id) =>
        uid === baseNote.userId && id === baseNote.id ? baseNote : null,
      saveNote: async (_uid, input) => {
        if (input.expectedRevision !== baseNote.revision) {
          return { note: null, conflict: true }
        }
        return {
          note: {
            ...baseNote,
            title: input.title,
            bodyMarkdown: input.bodyMarkdown,
            revision: 4,
          },
          conflict: false,
        }
      },
      createMutationProposal: async (input) => {
        createdProposal = true
        return {
          id: "33333333-3333-4333-8333-333333333333",
          userId: input.userId,
          grantId: input.grantId,
          clientId: input.clientId,
          clientName: input.clientName,
          operation: input.operation,
          resourceType: input.resourceType,
          resourceId: input.resourceId,
          expectedRevision: input.expectedRevision ?? null,
          summary: input.summary,
          payload: input.payload,
          status: "pending",
          createdAt: new Date().toISOString(),
          expiresAt: new Date().toISOString(),
          resolvedAt: null,
        }
      },
      startStudySession: async (uid, input): Promise<StudySessionRecord> => ({
        id: "44444444-4444-4444-8444-444444444444",
        userId: uid,
        subjectKey: input.subjectKey ?? null,
        articleKey: input.articleKey ?? null,
        noteId: input.noteId ?? null,
        sessionType: input.sessionType,
        presetMinutes: input.presetMinutes ?? 25,
        breakMinutes: input.breakMinutes ?? null,
        status: "active",
        startedAt: new Date().toISOString(),
        endedAt: null,
        lastResumedAt: new Date().toISOString(),
        activeDurationSeconds: 0,
        isManualOverride: false,
        reflection: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }),
    }

    const registry = new CapabilityRegistry()
    registerWorkspaceCapabilities(registry, mockAdapter)

    const createNoteTool = registry.findTool("create_note")!
    expect(() =>
      evaluateCapabilityPolicy(
        makeCtx(["workspace:read"]).principal,
        createNoteTool.policy,
      ),
    ).toThrow(/Missing required scope/)

    const updateTool = registry.findTool("update_note")!
    await expect(
      updateTool.handler(
        {
          noteId: baseNote.id,
          expectedRevision: 1,
          title: "Stale edit",
          bodyMarkdown: "Old edit",
        },
        { request: makeCtx(["workspace:write"]) },
      ),
    ).rejects.toThrow(/revision conflict/)

    const restoreTool = registry.findTool("restore_note_revision")!
    const proposalRes = (await restoreTool.handler(
      {
        noteId: baseNote.id,
        revisionId: "55555555-5555-4555-8555-555555555555",
      },
      { request: makeCtx(["workspace:write"]) },
    )) as { proposal: { status: string } }
    expect(createdProposal).toBe(true)
    expect(proposalRes.proposal.status).toBe("pending")

    const startTimer = registry.findTool("start_study_session")!
    const started = (await startTimer.handler(
      { sessionType: "countdown", presetMinutes: 25 },
      { request: makeCtx(["learning:write"]) },
    )) as { session: { status: string } }
    expect(started.session.status).toBe("active")
  })
})
