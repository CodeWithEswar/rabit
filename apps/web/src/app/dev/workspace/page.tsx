import {
  buildLearningHeatmap,
  type CollectionRecord,
  type NotebookRecord,
  type NoteRecord,
  type StudySessionRecord,
  type StudyTaskRecord,
} from "@rabit/workspace"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { features } from "@/config/features"
import {
  CollectionDetailView,
  CollectionsListView,
} from "@/features/workspace/components/collections-view"
import { NoteEditorView } from "@/features/workspace/components/note-editor-view"
import { PlannerView } from "@/features/workspace/components/planner-view"
import { StudyTimerView } from "@/features/workspace/components/study-timer-view"
import { WorkspaceDashboard } from "@/features/workspace/components/workspace-dashboard"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Workspace Dev Playground",
  robots: { index: false, follow: false },
}

export default function DevWorkspacePlaygroundPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>
}) {
  if (!features.designPlaygrounds) {
    notFound()
  }

  return <DevWorkspaceInner searchParamsPromise={searchParams} />
}

async function DevWorkspaceInner({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ view?: string }>
}) {
  const view = (await searchParamsPromise).view ?? "dashboard"

  const nowIso = "2026-12-01T10:00:00.000Z"
  const fixtureNotebooks: NotebookRecord[] = [
    {
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1",
      userId: "dev-user",
      name: "Algorithms (Fixture)",
      description: "Fixture notebook preview only",
      iconKey: "notebook",
      colorKey: "blue",
      sortOrder: 0,
      isFavorite: true,
      archivedAt: null,
      deletedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ]

  const fixtureNote: NoteRecord = {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1",
    userId: "dev-user",
    notebookId: fixtureNotebooks[0]!.id,
    folderId: null,
    title: "Binary Search Invariants (Dev Fixture)",
    bodyMarkdown: `# Binary Search\n\nTime complexity is $O(\\log n)$.\n\n\`\`\`ts\nfunction binarySearch(nums: number[], target: number) {\n  let lo = 0, hi = nums.length - 1;\n  while (lo <= hi) {\n    const mid = (lo + hi) >> 1;\n    if (nums[mid] === target) return mid;\n    if (nums[mid]! < target) lo = mid + 1; else hi = mid - 1;\n  }\n  return -1;\n}\n\`\`\`\n`,
    tags: ["algorithms", "binary-search"],
    revision: 2,
    isFavorite: true,
    archivedAt: null,
    deletedAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  }

  if (view === "study") {
    return (
      <StudyTimerView
        initialActiveSession={null}
        initialSessions={[]}
        notebooks={fixtureNotebooks}
        articleTitles={{}}
        readOnlyFixture
      />
    )
  }

  if (view === "editor") {
    return (
      <NoteEditorView
        userId="dev-user"
        notebooks={fixtureNotebooks}
        readOnlyFixture
        initialDetail={{
          note: fixtureNote,
          revisions: [],
          backlinks: [],
          outgoingLinks: [],
          articleTitles: {},
        }}
      />
    )
  }

  const fixtureTasks: StudyTaskRecord[] = [
    {
      id: "cccccccc-cccc-4ccc-8ccc-ccccccccccc1",
      userId: "dev-user",
      title: "Trace Selection Sort",
      description: "Verify minimum-candidate swaps and sorted prefix.",
      subjectKey: "algorithms",
      articleKey: null,
      noteId: fixtureNote.id,
      plannedDate: "2026-12-01",
      scheduledAt: null,
      estimatedMinutes: 30,
      priority: "medium",
      status: "pending",
      completedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "cccccccc-cccc-4ccc-8ccc-ccccccccccc2",
      userId: "dev-user",
      title: "Review Binary Search Invariants",
      description: "Monotonic predicate boundary proofs",
      subjectKey: "algorithms",
      articleKey: null,
      noteId: fixtureNote.id,
      plannedDate: "2026-12-02",
      scheduledAt: null,
      estimatedMinutes: 45,
      priority: "high",
      status: "pending",
      completedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ]

  const fixtureCollections: CollectionRecord[] = [
    {
      id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1",
      userId: "dev-user",
      name: "😱 Sorting Interview Prep",
      description: "Curated sorting guides and algorithm notes",
      iconKey: "collections",
      colorKey: "emerald",
      isPinned: true,
      isFavorite: true,
      revision: 1,
      archivedAt: null,
      deletedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
      itemCount: 1,
    },
    {
      id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2",
      userId: "dev-user",
      name: "Trees & Graph Traversals",
      description: "BFS, DFS, and DAG prerequisites",
      iconKey: "graph",
      colorKey: "blue",
      isPinned: false,
      isFavorite: false,
      revision: 1,
      archivedAt: null,
      deletedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
      itemCount: 0,
    },
  ]

  if (view === "collections") {
    return (
      <CollectionsListView
        initialCollections={fixtureCollections}
        notebooks={fixtureNotebooks}
        readOnlyFixture
      />
    )
  }

  if (view === "collection-detail") {
    return (
      <CollectionDetailView
        initialCollection={fixtureCollections[0]!}
        initialItems={[
          {
            id: "ffffffff-ffff-4fff-8fff-fffffffffff1",
            collectionId: fixtureCollections[0]!.id,
            userId: "dev-user",
            itemType: "article",
            itemKey: "cs.algorithms.sorting.fundamentals",
            title: "Sorting Fundamentals",
            subtitle: "Algorithms",
            href: "/docs/algorithms/sorting/fundamentals",
            sortOrder: 0,
            createdAt: nowIso,
          },
        ]}
        notebooks={fixtureNotebooks}
        candidateItems={[
          {
            itemType: "article",
            itemKey: "cs.algorithms.sorting.fundamentals",
            title: "Sorting Fundamentals",
            subtitle: "Algorithms",
            href: "/docs/algorithms/sorting/fundamentals",
          },
          {
            itemType: "article",
            itemKey: "cs.algorithms.searching.binary-search",
            title: "Binary Search",
            subtitle: "Algorithms",
            href: "/docs/algorithms/searching/binary-search",
          },
          {
            itemType: "note",
            itemKey: fixtureNote.id,
            title: fixtureNote.title,
            subtitle: "Markdown note",
            href: `/workspace/notes/${fixtureNote.id}`,
          },
        ]}
        readOnlyFixture
      />
    )
  }

  if (view === "planner") {
    return (
      <PlannerView
        initialTasks={fixtureTasks}
        notebooks={fixtureNotebooks}
        todayDateKey="2026-12-01"
        readOnlyFixture
      />
    )
  }

  const fixtureSession: StudySessionRecord = {
    id: "dddddddd-dddd-4ddd-8ddd-ddddddddddd1",
    userId: "dev-user",
    subjectKey: "algorithms",
    articleKey: null,
    noteId: fixtureNote.id,
    sessionType: "countdown",
    presetMinutes: 25,
    breakMinutes: 5,
    status: "paused",
    startedAt: nowIso,
    endedAt: null,
    lastResumedAt: null,
    activeDurationSeconds: 780,
    isManualOverride: false,
    reflection: "",
    createdAt: nowIso,
    updatedAt: nowIso,
  }

  const heatmap = buildLearningHeatmap({
    range: "12m",
    timezone: "UTC",
    activities: [
      { occurredAt: nowIso, studyMinutes: 45, eventCount: 2 },
    ],
  })

  return (
    <WorkspaceDashboard
      displayName="Dev Preview"
      readOnlyFixture
      initialSummary={{
        counts: {
          notebooks: 1,
          notes: 1,
          bookmarks: 0,
          collections: 0,
          highlights: 0,
          completedTopics: 0,
          totalEligibleTopics: 10,
          totalStudySeconds: 780,
          pendingTasks: 1,
        },
        studyGoal: {
          dailyStudyMinutes: 45,
          timezone: "UTC",
          preferredSubjects: ["algorithms"],
        },
        activeSession: fixtureSession,
        notebooks: fixtureNotebooks,
        recentNotes: [
          {
            id: fixtureNote.id,
            userId: "dev-user",
            notebookId: fixtureNote.notebookId,
            folderId: null,
            title: fixtureNote.title,
            excerpt: "Binary Search loop invariant fixture preview.",
            tags: fixtureNote.tags,
            revision: fixtureNote.revision,
            isFavorite: true,
            archivedAt: null,
            deletedAt: null,
            createdAt: nowIso,
            updatedAt: nowIso,
          },
        ],
        recentBookmarks: [],
        pinnedCollections: [],
        allCollections: [],
        continueLearning: [],
        subjectProgress: [],
        upcomingTasks: fixtureTasks,
        heatmap,
        pendingProposals: [],
      }}
    />
  )
}
