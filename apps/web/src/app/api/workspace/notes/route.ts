import {
  findNoteTemplate,
  noteCreateSchema,
  sanitizeNoteMarkdownInput,
} from "@rabit/workspace"
import { processLearningActivityEvent } from "@/features/learning/services/progression.server"
import {
  parseJsonBody,
  parseUuidParam,
  postgresErrorResponse,
} from "@/features/workspace/services/api-helpers"
import {
  emitWorkspaceDomainEvent,
  mapNoteRow,
  mapNoteSummaryRow,
  noStoreJson,
  requireWorkspaceApiAuth,
  resolveArticleMetaMap,
  resolveNoteLinksPayload,
} from "@/features/workspace/services/workspace.server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:notes:list", 120)
  if (!auth.ok) return auth.response

  const { searchParams } = new URL(request.url)
  const rawNotebookId = searchParams.get("notebookId")
  const notebookId = rawNotebookId ? parseUuidParam(rawNotebookId) : null
  const favoritesOnly = searchParams.get("favorites") === "true"
  const includeArchived = searchParams.get("archived") === "true"
  const includeTrash = searchParams.get("trash") === "true"
  const tagFilter = searchParams.get("tag")?.trim() || null
  const limitParam = Number(searchParams.get("limit") ?? 100)
  const limit = Number.isFinite(limitParam)
    ? Math.max(1, Math.min(limitParam, 200))
    : 100

  const supabase = await createSupabaseServerClient()
  let query = supabase
    .from("notes")
    .select(
      "id, user_id, notebook_id, folder_id, title, body_markdown, tags, revision, is_favorite, archived_at, deleted_at, created_at, updated_at",
    )
    .eq("user_id", auth.userId)
    .order("updated_at", { ascending: false })
    .limit(limit)

  if (includeTrash) {
    query = query.not("deleted_at", "is", null)
  } else {
    query = query.is("deleted_at", null)
    if (!includeArchived) query = query.is("archived_at", null)
  }
  if (notebookId) query = query.eq("notebook_id", notebookId)
  if (favoritesOnly) query = query.eq("is_favorite", true)
  if (tagFilter) query = query.contains("tags", [tagFilter])

  const { data, error } = await query
  if (error) return postgresErrorResponse(error)
  return noStoreJson({ notes: (data ?? []).map(mapNoteSummaryRow) })
}

export async function POST(request: Request) {
  const auth = await requireWorkspaceApiAuth("ws:notes:create", 60)
  if (!auth.ok) return auth.response

  const parsed = await parseJsonBody(request, noteCreateSchema)
  if (!parsed.ok) return parsed.response

  const template = findNoteTemplate(parsed.data.templateId)
  let body = sanitizeNoteMarkdownInput(
    parsed.data.bodyMarkdown.trim().length > 0
      ? parsed.data.bodyMarkdown
      : template.bodyMarkdown,
  )

  if (parsed.data.linkedArticleKey) {
    const articles = resolveArticleMetaMap()
    const article = articles[parsed.data.linkedArticleKey]
    const articleRef = `[[article:${parsed.data.linkedArticleKey}]]`
    if (!body.includes(articleRef)) {
      const header = article
        ? `> Linked article: ${articleRef} (${article.title})\n\n`
        : `> Linked article: ${articleRef}\n\n`
      body = `${header}${body}`
    }
  }

  const tags = Array.from(
    new Set(
      parsed.data.tags.length > 0 ? parsed.data.tags : template.defaultTags,
    ),
  ).slice(0, 16)

  const supabase = await createSupabaseServerClient()
  const { data: note, error } = await supabase
    .from("notes")
    .insert({
      user_id: auth.userId,
      notebook_id: parsed.data.notebookId,
      folder_id: parsed.data.folderId,
      title: parsed.data.title,
      body_markdown: body,
      tags,
      revision: 1,
    })
    .select("*")
    .single()

  if (error || !note) return postgresErrorResponse(error)

  const links = await resolveNoteLinksPayload(auth.userId, body)
  await Promise.all([
    supabase.from("note_revisions").insert({
      user_id: auth.userId,
      note_id: note.id,
      revision: 1,
      title: note.title,
      body_markdown: note.body_markdown,
      tags: note.tags,
      source: "initial",
      change_summary: parsed.data.templateId
        ? `Created from ${template.name} template`
        : "Initial note creation",
    }),
    links.length > 0
      ? supabase.from("knowledge_links").upsert(
          links.map((l) => ({
            user_id: auth.userId,
            source_type: "note",
            source_id: note.id,
            target_type: l.targetType,
            target_id: l.targetId,
            target_label: l.targetLabel,
          })),
          {
            onConflict: "user_id,source_type,source_id,target_type,target_id",
          },
        )
      : Promise.resolve(),
    emitWorkspaceDomainEvent(auth.userId, "note.created", {
      noteId: note.id,
      notebookId: note.notebook_id,
    }),
  ])

  const rewards = await processLearningActivityEvent(auth.userId, {
    type: "note.created",
    noteId: note.id,
    bodyLength: body.trim().length,
  })

  return noStoreJson({ note: mapNoteRow(note), rewards }, 201)
}
