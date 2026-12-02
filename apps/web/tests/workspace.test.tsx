// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { buildLearningHeatmap } from "@rabit/workspace"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  CollectionDetailView,
  CollectionsListView,
} from "@/features/workspace/components/collections-view"
import { DocsPrimaryActions } from "@/components/docs/actions"
import { DocsArticleWorkspaceBar } from "@/features/workspace/components/docs-article-integration"
import { LearningHeatmap } from "@/features/workspace/components/learning-heatmap"
import { PlannerView } from "@/features/workspace/components/planner-view"
import { StudyTimerView } from "@/features/workspace/components/study-timer-view"
import { WorkspaceQuickCreateDialog } from "@/features/workspace/components/workspace-quick-create-dialog"
import { workspaceKeys } from "@/features/workspace/lib/use-workspace-realtime"
import {
  clearWorkspaceDraftsForSignOut,
  readLocalNoteDraft,
  writeLocalNoteDraft,
} from "@/features/workspace/lib/workspace-drafts"

vi.mock("next/navigation", () => ({
  usePathname: () => "/workspace",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))

vi.mock(
  "@/features/workspace/lib/use-workspace-realtime",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@/features/workspace/lib/use-workspace-realtime")
      >()
    return {
      ...actual,
      useWorkspaceRealtime: vi.fn(),
    }
  },
)

describe("Phase 18 Personal Learning Workspace Web Tests", () => {
  beforeEach(() => {
    cleanup()
    window.localStorage.clear()
  })

  it("renders LearningHeatmap cleanly with timezone label and range buttons", () => {
    const heatmap = buildLearningHeatmap({
      range: "12w",
      timezone: "Asia/Kolkata",
      activities: [
        {
          occurredAt: new Date().toISOString(),
          studyMinutes: 35,
          eventCount: 2,
        },
      ],
    })

    render(<LearningHeatmap heatmap={heatmap} onChangeRange={vi.fn()} />)
    expect(screen.getByText(/35m recorded study/i)).toBeTruthy()
    expect(screen.getByText(/Asia\/Kolkata/)).toBeTruthy()
    expect(screen.getByRole("button", { name: "Last 12 weeks" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Last 6 months" })).toBeTruthy()
    expect(screen.getByTitle("Monday")).toBeTruthy()
    expect(screen.getByTitle("Wednesday")).toBeTruthy()
    expect(screen.getByTitle("Friday")).toBeTruthy()
  })

  it("scopes local note drafts per user/note and clears them on sign-out", () => {
    writeLocalNoteDraft({
      userId: "user-a",
      noteId: "note-1",
      baseRevision: 1,
      title: "Draft title",
      bodyMarkdown: "Unsaved body",
      tags: ["algo"],
      updatedAt: Date.now(),
    })

    expect(readLocalNoteDraft("user-b", "note-1")).toBeNull()
    expect(readLocalNoteDraft("user-a", "note-1")?.title).toBe("Draft title")

    clearWorkspaceDraftsForSignOut()
    expect(readLocalNoteDraft("user-a", "note-1")).toBeNull()
  })

  it("renders Focus Studio cleanly with quick duration presets and empty log state", () => {
    const queryClient = new QueryClient()
    render(
      <QueryClientProvider client={queryClient}>
        <StudyTimerView
          initialActiveSession={null}
          initialSessions={[]}
          notebooks={[]}
          articleTitles={{}}
          readOnlyFixture
        />
      </QueryClientProvider>,
    )

    expect(
      screen.getByRole("heading", { name: /Start a focus session/i }),
    ).toBeTruthy()
    expect(screen.getByTestId("study-timer-readout").textContent).toBe("25:00")
    fireEvent.click(screen.getByRole("button", { name: "45m" }))
    expect(screen.getByTestId("study-timer-readout").textContent).toBe("45:00")
    expect(screen.getByText(/No completed sessions yet/i)).toBeTruthy()
  })

  it("displays spinning loadericon state on action buttons while request is pending", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => new Promise(() => {}))
    const queryClient = new QueryClient()
    render(
      <QueryClientProvider client={queryClient}>
        <StudyTimerView
          initialActiveSession={null}
          initialSessions={[]}
          notebooks={[]}
          articleTitles={{}}
        />
      </QueryClientProvider>,
    )

    const startBtn = screen.getByRole("button", { name: /Start timer/i })
    fireEvent.click(startBtn)
    expect(startBtn.getAttribute("aria-busy")).toBe("true")
    expect(document.querySelector(".ui-loader-icon")).toBeTruthy()
    expect(screen.getByText("Starting…")).toBeTruthy()
    fetchSpy.mockRestore()
  })

  it("opens Quick Create Dialog with emoji & color selector and switches between note/notebook/collection/task modes", () => {
    const onOpenChange = vi.fn()
    const onChangeMode = vi.fn()
    render(
      <WorkspaceQuickCreateDialog
        open
        mode="notebook"
        notebooks={[]}
        readOnlyFixture
        onOpenChange={onOpenChange}
        onChangeMode={onChangeMode}
      />,
    )

    expect(
      screen.getByRole("heading", { name: /Create notebook/i }),
    ).toBeTruthy()
    const brainEmoji = screen.getByRole("radio", { name: /Concepts/i })
    fireEvent.click(brainEmoji)
    expect(brainEmoji.getAttribute("aria-checked")).toBe("true")

    const blueSwatch = screen.getByRole("radio", { name: "Blue" })
    fireEvent.click(blueSwatch)
    expect(blueSwatch.getAttribute("aria-checked")).toBe("true")
    expect(
      screen.getByRole("button", { name: "Browse all emojis" }),
    ).toBeTruthy()
    expect(screen.getByRole("button", { name: "Create" })).toBeTruthy()
  })

  it("shows spinning LoaderIcon loading state when submitting Quick Create Dialog", () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => new Promise(() => {}))

    render(
      <WorkspaceQuickCreateDialog
        open
        mode="collection"
        notebooks={[]}
        onOpenChange={vi.fn()}
        onChangeMode={vi.fn()}
      />,
    )

    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Graph Theory" },
    })
    const submitBtn = screen.getByRole("button", { name: "Create" })
    fireEvent.click(submitBtn)
    expect(submitBtn.getAttribute("aria-busy")).toBe("true")
    expect(document.querySelector(".ui-loader-icon")).toBeTruthy()
    expect(screen.getByText("Creating…")).toBeTruthy()
    fetchSpy.mockRestore()
  })

  it("renders design system DatePickerField and Calendar for task date selection", () => {
    render(
      <WorkspaceQuickCreateDialog
        open
        mode="task"
        notebooks={[]}
        readOnlyFixture
        onOpenChange={vi.fn()}
        onChangeMode={vi.fn()}
      />,
    )

    const dateTrigger = screen.getByRole("button", { name: /Planned date/i })
    fireEvent.click(dateTrigger)
    expect(screen.getByRole("button", { name: "Today" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Previous month" })).toBeTruthy()
  })

  it("supports search, filter, grid/row switch, Create Dialog, and Trash AlertDialog on Collections and CollectionDetail", () => {
    const now = new Date().toISOString()
    const cols = [
      {
        id: "col-1",
        userId: "u1",
        name: "Sorting Interview Prep",
        description: "Core sorting questions",
        iconKey: "collections" as const,
        colorKey: "emerald" as const,
        isPinned: true,
        isFavorite: false,
        revision: 1,
        archivedAt: null,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
        itemCount: 1,
      },
      {
        id: "col-2",
        userId: "u1",
        name: "Graphs & Trees",
        description: "Traversal prep",
        iconKey: "graph" as const,
        colorKey: "blue" as const,
        isPinned: false,
        isFavorite: false,
        revision: 1,
        archivedAt: null,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
        itemCount: 0,
      },
    ]

    render(
      <CollectionsListView
        initialCollections={cols}
        notebooks={[]}
        readOnlyFixture
      />,
    )

    fireEvent.change(screen.getByLabelText("Search collections"), {
      target: { value: "Graphs" },
    })
    expect(
      screen.queryByRole("button", { name: "Delete Sorting Interview Prep" }),
    ).toBeNull()
    expect(screen.queryByText("Core sorting questions")).toBeNull()
    expect(screen.getByText("Graphs & Trees")).toBeTruthy()

    fireEvent.change(screen.getByLabelText("Search collections"), {
      target: { value: "" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Row view" }))
    expect(
      screen
        .getByRole("button", { name: "Row view" })
        .getAttribute("aria-pressed"),
    ).toBe("true")

    // Open New collection dialog & create preview
    fireEvent.click(
      screen.getAllByRole("button", { name: /New collection/i })[0]!,
    )
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Dynamic Programming" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Create" }))
    expect(screen.getByText(/Dynamic Programming/)).toBeTruthy()

    // Open Trash AlertDialog confirmation before deleting
    fireEvent.click(
      screen.getByRole("button", { name: "Delete Graphs & Trees" }),
    )
    expect(screen.getByRole("alertdialog")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Delete" }))
    expect(screen.queryByText("Graphs & Trees")).toBeNull()

    cleanup()

    render(
      <CollectionDetailView
        initialCollection={cols[0]!}
        initialItems={[]}
        notebooks={[]}
        candidateItems={[
          {
            itemType: "article",
            itemKey: "cs.algorithms.searching.binary-search",
            title: "Binary Search",
            subtitle: "Algorithms",
            href: "/docs/algorithms/searching/binary-search",
          },
        ]}
        readOnlyFixture
      />,
    )

    fireEvent.click(screen.getByRole("button", { name: /Add items/i }))
    fireEvent.click(screen.getByRole("button", { name: "Add" }))
    expect(screen.getByRole("button", { name: "Added" })).toBeTruthy()
    expect(screen.getAllByText("Binary Search").length).toBe(2)
  })

  it("supports search, priority filter, grid/row switch, New Task Dialog, and Trash AlertDialog on Study Planner", () => {
    const now = new Date().toISOString()
    render(
      <PlannerView
        initialTasks={[
          {
            id: "task-1",
            userId: "u1",
            title: "Trace Selection Sort",
            description: "Swap invariant notes",
            subjectKey: null,
            articleKey: null,
            noteId: null,
            plannedDate: "2026-12-01",
            scheduledAt: null,
            estimatedMinutes: 30,
            priority: "medium",
            status: "pending",
            completedAt: null,
            createdAt: now,
            updatedAt: now,
          },
        ]}
        notebooks={[]}
        todayDateKey="2026-12-01"
        readOnlyFixture
      />,
    )

    fireEvent.click(screen.getByRole("button", { name: "Grid view" }))
    expect(
      screen
        .getByRole("button", { name: "Grid view" })
        .getAttribute("aria-pressed"),
    ).toBe("true")

    fireEvent.click(screen.getAllByRole("button", { name: /New task/i })[0]!)
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Review Heapify Complexity" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Add task" }))
    expect(screen.getByText("Review Heapify Complexity")).toBeTruthy()

    fireEvent.click(
      screen.getByRole("button", { name: "Delete Trace Selection Sort" }),
    )
    expect(screen.getByRole("alertdialog")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Delete task" }))
    expect(screen.queryByText("Trace Selection Sort")).toBeNull()
  })

  it("shows completion during a slow save, survives a refetch, and restores progress if saving fails", async () => {
    let resolveBookmark!: (res: unknown) => void
    const progressResponses: ((res: unknown) => void)[] = []
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.includes("/api/workspace/article")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            authenticated: true,
            mfaVerified: true,
            bookmark: null,
            highlights: [],
            progress: { status: "in_progress" },
            history: { headingKey: "focus-modes" },
            pauseReadingHistory: false,
          }),
        })
      }
      if (url.includes("/api/workspace/bookmarks") && init?.method === "POST") {
        return new Promise((resolve) => {
          resolveBookmark = resolve
        })
      }
      if (url.includes("/api/workspace/progress") && init?.method === "PUT") {
        return new Promise((resolve) => {
          progressResponses.push(resolve)
        })
      }
      return Promise.resolve({ ok: true, json: async () => ({}) })
    })
    vi.stubGlobal("fetch", fetchMock)
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    try {
      render(
        <QueryClientProvider client={queryClient}>
          <div>
            <DocsPrimaryActions title="Reading Technical Docs Effectively" />
            <DocsArticleWorkspaceBar
              articleKey="docs.getting-started.reading"
              articleHref="/docs/getting-started/reading"
              subjectKey="getting-started"
              title="Reading Technical Docs Effectively"
            />
          </div>
        </QueryClientProvider>,
      )

      expect(screen.getByRole("button", { name: "Copy link" })).toBeTruthy()
      expect(
        screen.getByRole("button", { name: "More article actions" }),
      ).toBeTruthy()

      const studyMenuBtn = await screen.findByRole("button", {
        name: "More study actions",
      })
      expect(studyMenuBtn).toBeTruthy()
      expect(screen.getByRole("group", { name: "Study actions" })).toBeTruthy()
      expect(screen.getByRole("button", { name: "Add note" })).toBeTruthy()

      const bookmarkBtn = screen.getByRole("button", { name: "Bookmark" })
      fireEvent.click(bookmarkBtn)
      expect(
        await screen.findByRole("button", { name: "Bookmarked" }),
      ).toBeTruthy()

      resolveBookmark({
        ok: true,
        json: async () => ({
          bookmark: {
            id: "bm-1",
            userId: "u-1",
            targetType: "article",
            targetKey: "docs.getting-started.reading",
            title: "Reading Technical Docs Effectively",
            subtitle: "getting-started",
            subjectKey: "getting-started",
            href: "/docs/getting-started/reading",
            tags: [],
            createdAt: "2026-01-01T00:00:00Z",
          },
        }),
      })

      const checkbox = screen.getByRole("checkbox", { name: "Mark topic completed" })
      expect(checkbox.getAttribute("aria-checked")).toBe("false")
      fireEvent.click(checkbox)
      const completed = await screen.findByRole("checkbox", { name: "Completed" })
      expect(completed.getAttribute("aria-checked")).toBe("true")
      expect(completed.getAttribute("aria-busy")).toBe("true")
      await waitFor(() => expect(progressResponses).toHaveLength(1))

      const queryKey = workspaceKeys.article("docs.getting-started.reading")
      await act(() => queryClient.invalidateQueries({ queryKey }))
      expect(screen.getByRole("checkbox", { name: "Completed" })).toBeTruthy()
      fireEvent.click(completed)
      expect(progressResponses).toHaveLength(1)

      progressResponses[0]!({ ok: false })
      const retry = await screen.findByRole("checkbox", { name: "Mark topic completed" })
      expect(retry.getAttribute("aria-checked")).toBe("false")

      fireEvent.click(retry)
      await waitFor(() => expect(progressResponses).toHaveLength(2))
      progressResponses[1]!({
        ok: true,
        json: async () => ({
          progress: {
            userId: "u-1",
            articleKey: "docs.getting-started.reading",
            subjectKey: "getting-started",
            status: "completed",
            startedAt: "2026-01-01T00:00:00Z",
            completedAt: "2026-01-01T00:05:00Z",
            lastReviewedAt: "2026-01-01T00:05:00Z",
            updatedAt: "2026-01-01T00:05:00Z",
          },
        }),
      })
      await waitFor(() => {
        expect(screen.getByRole("checkbox", { name: "Completed" }).getAttribute("aria-busy")).toBe("false")
      })
      expect(queryClient.getQueryData(queryKey)).toMatchObject({ progress: { status: "completed" } })
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it("renders locked DocsArticleWorkspaceBar with Rabit sign-in prompt and CTA", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          authenticated: false,
          mfaVerified: false,
          bookmark: null,
          highlights: [],
          progress: null,
          history: null,
          pauseReadingHistory: false,
        }),
      })),
    )
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    try {
      const { container } = render(
        <QueryClientProvider client={queryClient}>
          <DocsArticleWorkspaceBar
            articleKey="docs.getting-started.reading"
            articleHref="/docs/getting-started/reading"
            subjectKey="getting-started"
            title="Reading Technical Docs Effectively"
          />
        </QueryClientProvider>,
      )

      const signInBtn = await screen.findByRole("button", { name: "Sign in" })
      expect(signInBtn).toBeTruthy()
      expect(screen.getByText("Personal study workspace")).toBeTruthy()
      expect(
        container.querySelector(
          '[data-state="locked"] [data-rabit-asset="login"]',
        ),
      ).toBeTruthy()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it("opens selection highlight popover on valid selection and auto-closes when selection clears", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          authenticated: true,
          mfaVerified: true,
          bookmark: null,
          highlights: [],
          progress: { status: "not_started" },
          history: null,
          pauseReadingHistory: false,
        }),
      })),
    )
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    try {
      const { container } = render(
        <QueryClientProvider client={queryClient}>
          <div>
            <DocsArticleWorkspaceBar
              articleKey="docs.getting-started.reading"
              articleHref="/docs/getting-started/reading"
              subjectKey="getting-started"
              title="Reading Technical Docs Effectively"
            />
            <article className="docs-prose">
              <p>Start from the documentation index.</p>
            </article>
          </div>
        </QueryClientProvider>,
      )

      await screen.findByRole("button", { name: "Bookmark" })

      const prose = container.querySelector(".docs-prose")!
      const textNode = prose.querySelector("p")!.firstChild!
      let collapsed = false
      const mockRange = {
        commonAncestorContainer: textNode,
        startContainer: textNode,
        startOffset: 0,
        getBoundingClientRect: () =>
          ({
            top: 120,
            bottom: 140,
            left: 80,
            right: 260,
            width: 180,
            height: 20,
          }) as DOMRect,
      }

      vi.spyOn(window, "getSelection").mockImplementation(
        () =>
          ({
            get isCollapsed() {
              return collapsed
            },
            rangeCount: collapsed ? 0 : 1,
            toString: () =>
              collapsed ? "" : "Start from the documentation index.",
            getRangeAt: () => mockRange as unknown as Range,
            removeAllRanges: vi.fn(),
          }) as unknown as Selection,
      )

      fireEvent.mouseUp(prose)

      const dialog = await screen.findByRole("dialog", {
        name: "Selection highlight actions",
      })
      expect(dialog).toBeTruthy()
      expect(screen.getByRole("button", { name: /Important/ })).toBeTruthy()
      expect(
        screen.getByRole("button", { name: "Note from selection" }),
      ).toBeTruthy()

      collapsed = true
      fireEvent(document, new Event("selectionchange"))
      expect(
        screen.queryByRole("dialog", { name: "Selection highlight actions" }),
      ).toBeNull()
    } finally {
      vi.restoreAllMocks()
      vi.unstubAllGlobals()
    }
  })
})
