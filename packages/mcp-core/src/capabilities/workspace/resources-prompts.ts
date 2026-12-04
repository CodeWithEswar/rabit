import { z } from "zod"
import { McpPolicyError, type CapabilityRegistry } from "../../contracts"
import {
  requireWorkspaceActor,
  type WorkspaceMcpAdapter,
} from "./adapter"

export function registerWorkspaceResourcesAndPrompts(
  registry: CapabilityRegistry,
  workspaceAdapter?: WorkspaceMcpAdapter,
): void {
  const isAvailable = () => Boolean(workspaceAdapter?.isConfigured())

  const registerJsonResource = (params: {
    name: string
    uri: string
    title: string
    description: string
    domain: "workspace" | "learning"
    scope: "workspace:read" | "learning:read"
    load: (adapter: WorkspaceMcpAdapter, userId: string) => Promise<unknown>
  }) => {
    registry.registerResource({
      name: params.name,
      uri: params.uri,
      title: params.title,
      description: params.description,
      mimeType: "application/json",
      domain: params.domain,
      policy: {
        visibility: "authenticated",
        scopes: [params.scope],
        operation: "read",
      },
      available: isAvailable,
      read: async (ctx) => {
        const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
        const payload = await params.load(adapter, userId)
        return {
          text: JSON.stringify(payload, null, 2),
          mimeType: "application/json",
        }
      },
    })
  }

  // 9 static resources + 1 resource template = 10 Workspace/Learning resources
  registerJsonResource({
    name: "workspace_overview",
    uri: "rabit://workspace/overview",
    title: "Workspace Overview",
    description: "Owner workspace summary counts, study target, and active timer.",
    domain: "workspace",
    scope: "workspace:read",
    load: (a, uid) => a.getOverview(uid),
  })

  registerJsonResource({
    name: "workspace_notebooks",
    uri: "rabit://workspace/notebooks",
    title: "Personal Notebooks",
    description: "Active notebooks owned by the authenticated user.",
    domain: "workspace",
    scope: "workspace:read",
    load: (a, uid) => a.listNotebooks(uid),
  })

  registerJsonResource({
    name: "workspace_notes_recent",
    uri: "rabit://workspace/notes/recent",
    title: "Recent Personal Notes",
    description: "Bounded summaries of recently edited Markdown notes.",
    domain: "workspace",
    scope: "workspace:read",
    load: (a, uid) => a.listNotes(uid, { limit: 20 }),
  })

  registry.registerResourceTemplate({
    name: "workspace_note_by_id",
    uriTemplate: "rabit://workspace/notes/{noteId}",
    title: "Private Note by ID",
    description: "Read a specific private Markdown note owned by the caller.",
    mimeType: "text/markdown",
    domain: "workspace",
    policy: {
      visibility: "authenticated",
      scopes: ["workspace:read"],
      operation: "read",
    },
    available: isAvailable,
    read: async (_uri, variables, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const noteId = String(variables.noteId ?? "")
      const note = await adapter.getNote(userId, noteId)
      if (!note) {
        throw new McpPolicyError("NOT_FOUND", "Note not found.", 404)
      }
      return {
        text: `# ${note.title}\n\n${note.bodyMarkdown}`,
        mimeType: "text/markdown",
      }
    },
  })

  registerJsonResource({
    name: "workspace_bookmarks",
    uri: "rabit://workspace/bookmarks",
    title: "Saved Bookmarks",
    description: "User-saved bookmarks across articles, notes, and discussions.",
    domain: "workspace",
    scope: "workspace:read",
    load: (a, uid) => a.listBookmarks(uid),
  })

  registerJsonResource({
    name: "workspace_collections",
    uri: "rabit://workspace/collections",
    title: "Study Collections",
    description: "Curated study collections owned by the user.",
    domain: "workspace",
    scope: "workspace:read",
    load: (a, uid) => a.listCollections(uid),
  })

  registerJsonResource({
    name: "workspace_highlights",
    uri: "rabit://workspace/highlights",
    title: "Article Highlights",
    description: "Semantic article highlights and annotations.",
    domain: "workspace",
    scope: "workspace:read",
    load: (a, uid) => a.listHighlights(uid),
  })

  registerJsonResource({
    name: "learning_progress",
    uri: "rabit://learning/progress",
    title: "Learning Progress",
    description: "Per-article topic statuses tracked in the workspace.",
    domain: "learning",
    scope: "learning:read",
    load: (a, uid) => a.listLearningProgress(uid),
  })

  registerJsonResource({
    name: "learning_history",
    uri: "rabit://learning/history",
    title: "Reading History",
    description: "Recently visited articles and resume section anchors.",
    domain: "learning",
    scope: "learning:read",
    load: (a, uid) => a.listReadingHistory(uid, 40),
  })

  registerJsonResource({
    name: "study_sessions",
    uri: "rabit://study/sessions",
    title: "Study Sessions & Planner Tasks",
    description: "Recent study timer sessions and scheduled planner tasks.",
    domain: "learning",
    scope: "learning:read",
    load: async (a, uid) => ({
      sessions: await a.listStudySessions(uid, 30),
      tasks: await a.listStudyTasks(uid),
    }),
  })

  // 10 Workspace & Learning MCP Prompts
  const prompts: Array<{
    name: string
    title: string
    description: string
    domain: "workspace" | "learning"
    scope: "workspace:read" | "learning:read"
    topicArg: string
    buildText: (topic: string) => string
  }> = [
    {
      name: "summarize_my_notes",
      title: "Summarize My Notes",
      description: "Synthesize key insights across selected personal notes.",
      domain: "workspace",
      scope: "workspace:read",
      topicArg: "queryOrNotebook",
      buildText: (t) =>
        `Search the user's private notes matching "${t || "recent"}" with list_notes / search_private_notes and summarize key concepts, invariants, and unanswered questions without inventing unverified content.`,
    },
    {
      name: "create_study_notes_from_article",
      title: "Create Study Notes from Article",
      description: "Draft structured study notes linked to a Rabit article.",
      domain: "workspace",
      scope: "workspace:read",
      topicArg: "articleKey",
      buildText: (t) =>
        `Read documentation article "${t}" with get_article, review user highlights on that article, and propose a clean Markdown note linking [[article:${t}]].`,
    },
    {
      name: "plan_weekly_study_schedule",
      title: "Plan Weekly Study Schedule",
      description: "Organize realistic study tasks for upcoming CS topics.",
      domain: "learning",
      scope: "learning:read",
      topicArg: "focusSubject",
      buildText: (t) =>
        `Inspect get_learning_progress, list_study_tasks, and get_subject_recommendations${t ? ` for "${t}"` : ""}, then suggest a realistic weekly study task schedule.`,
    },
    {
      name: "review_recent_highlights",
      title: "Review Recent Highlights",
      description: "Turn recent semantic highlights into active recall prompts.",
      domain: "workspace",
      scope: "workspace:read",
      topicArg: "articleKey",
      buildText: (t) =>
        `Inspect list_highlights${t ? ` for "${t}"` : ""} and create targeted active-recall review prompts grouped by category (important, definition, question, revision).`,
    },
    {
      name: "compare_note_revisions",
      title: "Compare Note Revisions",
      description: "Review how a note evolved across saved revisions.",
      domain: "workspace",
      scope: "workspace:read",
      topicArg: "noteId",
      buildText: (t) =>
        `Call get_note and list_note_revisions for note "${t}" and summarize the conceptual evolution between recent revisions.`,
    },
    {
      name: "organize_bookmarks_into_collection",
      title: "Organize Bookmarks into Collection",
      description: "Cluster unorganized bookmarks into a focused collection.",
      domain: "workspace",
      scope: "workspace:read",
      topicArg: "theme",
      buildText: (t) =>
        `Read list_bookmarks and list_collections and recommend how bookmarks related to "${t || "current study"}" should be grouped into an ordered collection.`,
    },
    {
      name: "generate_revision_checklist",
      title: "Generate Revision Checklist",
      description: "Build a checkable revision checklist from notes and highlights.",
      domain: "workspace",
      scope: "workspace:read",
      topicArg: "topic",
      buildText: (t) =>
        `Use search_private_notes and list_highlights for "${t || "revision"}" and compose a Markdown checkbox revision checklist.`,
    },
    {
      name: "explain_learning_gaps",
      title: "Explain Learning Gaps",
      description: "Identify incomplete topics vs prerequisites in the curriculum.",
      domain: "learning",
      scope: "learning:read",
      topicArg: "subjectKey",
      buildText: (t) =>
        `Compare get_learning_progress with get_subject_recommendations${t ? ` for "${t}"` : ""} and highlight incomplete prerequisite concepts to study next.`,
    },
    {
      name: "reflect_on_study_sessions",
      title: "Reflect on Study Sessions",
      description: "Synthesize recorded study sessions and reflection notes.",
      domain: "learning",
      scope: "learning:read",
      topicArg: "range",
      buildText: (t) =>
        `Review list_study_sessions and get_learning_activity (range: "${t || "12w"}") and summarize patterns based strictly on logged duration and reflections.`,
    },
    {
      name: "build_topic_knowledge_map",
      title: "Build Topic Knowledge Map",
      description: "Trace backlinks across notes, highlights, and Rabit docs.",
      domain: "workspace",
      scope: "workspace:read",
      topicArg: "noteId",
      buildText: (t) =>
        `Inspect get_note and get_note_backlinks for "${t}" to summarize how personal notes connect to official Rabit documentation topics.`,
    },
  ]

  for (const p of prompts) {
    registry.registerPrompt({
      name: p.name,
      title: p.title,
      description: p.description,
      domain: p.domain,
      argsSchema: z.object({
        topic: z.string().max(160).optional(),
      }),
      policy: {
        visibility: "authenticated",
        scopes: [p.scope],
        operation: "read",
      },
      available: isAvailable,
      build: async (args, ctx) => {
        requireWorkspaceActor(workspaceAdapter, ctx)
        return {
          description: p.description,
          messages: [
            {
              role: "user",
              content: {
                type: "text",
                text: `Using the connected Rabit MCP server: ${p.buildText(args.topic ?? "")}`,
              },
            },
          ],
        }
      },
    })
  }
}
