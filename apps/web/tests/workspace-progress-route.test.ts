import { beforeEach, describe, expect, it, vi } from "vitest"
import { PUT } from "@/app/api/workspace/progress/route"

const mocks = vi.hoisted(() => ({
  after: vi.fn<(callback: () => Promise<void>) => void>(),
  read: vi.fn(),
  save: vi.fn(),
  emit: vi.fn(),
  reward: vi.fn(),
}))

vi.mock("server-only", () => ({}))
vi.mock("next/server", () => ({ after: mocks.after }))
vi.mock("@/features/learning/services/progression.server", () => ({
  processLearningActivityEvent: mocks.reward,
}))
vi.mock("@/features/workspace/services/workspace.server", () => ({
  requireWorkspaceApiAuth: async () => ({ ok: true, userId: "user-1" }),
  resolveArticleMetaMap: () => ({}),
  mapProgressRow: (row: unknown) => row,
  noStoreJson: (body: unknown, status = 200) => Response.json(body, { status }),
  emitWorkspaceDomainEvent: mocks.emit,
}))
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    from: () => ({
      select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: mocks.read }) }) }),
      upsert: () => ({ select: () => ({ single: mocks.save }) }),
    }),
  }),
}))

function completeTopic() {
  return PUT(
    new Request("http://localhost/api/workspace/progress", {
      method: "PUT",
      body: JSON.stringify({
        articleKey: "docs.getting-started.reading",
        subjectKey: "getting-started",
        status: "completed",
      }),
    }),
  )
}

describe("Workspace progress save", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.read.mockResolvedValue({ data: null, error: null })
    mocks.save.mockResolvedValue({ data: { status: "completed" }, error: null })
  })

  it("responds with the saved status before processing activity rewards", async () => {
    const response = await completeTopic()

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ progress: { status: "completed" } })
    expect(mocks.emit).not.toHaveBeenCalled()
    expect(mocks.reward).not.toHaveBeenCalled()
    expect(mocks.after).toHaveBeenCalledTimes(1)

    await mocks.after.mock.calls[0]![0]()

    expect(mocks.emit).toHaveBeenCalledWith("user-1", "article.completed", {
      articleKey: "docs.getting-started.reading",
      subjectKey: "getting-started",
    })
    expect(mocks.reward).toHaveBeenCalledWith("user-1", expect.objectContaining({
      type: "article.completed",
      articleKey: "docs.getting-started.reading",
    }))
  })

  it("does not schedule a second reward when completion is already saved", async () => {
    mocks.read.mockResolvedValue({ data: { status: "completed" }, error: null })

    expect((await completeTopic()).status).toBe(200)
    expect(mocks.after).not.toHaveBeenCalled()
  })

  it("does not schedule rewards when the save fails", async () => {
    mocks.save.mockResolvedValue({ data: null, error: { message: "Save failed" } })

    expect((await completeTopic()).status).toBe(500)
    expect(mocks.after).not.toHaveBeenCalled()
  })
})
