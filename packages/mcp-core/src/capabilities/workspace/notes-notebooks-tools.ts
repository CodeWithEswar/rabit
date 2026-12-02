import {
  WORKSPACE_MAX_NOTE_MARKDOWN_LENGTH,
  workspaceColorKeys,
  workspaceIconKeys,
  workspaceTagSchema,
} from "@rabit/workspace"
import { z } from "zod"
import { McpPolicyError, type CapabilityRegistry } from "../../contracts"
import {
  requireWorkspaceActor,
  type WorkspaceMcpAdapter,
} from "./adapter"

export function registerNotesAndNotebooksTools(
  registry: CapabilityRegistry,
  workspaceAdapter?: WorkspaceMcpAdapter,
): void {
  const isAvailable = () => Boolean(workspaceAdapter?.isConfigured())

  // 1. list_notebooks
  registry.registerTool({
    name: "list_notebooks",
    title: "List Personal Notebooks",
    description: "List active notebooks owned by the authenticated user.",
    domain: "workspace",
    policy: {
      visibility: "authenticated",
      scopes: ["workspace:read"],
      operation: "read",
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({}),
    outputSchema: z.object({ notebooks: z.array(z.unknown()) }),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const notebooks = await adapter.listNotebooks(userId)
      return { notebooks }
    },
  })

  // 2. get_notebook_tree
  registry.registerTool({
    name: "get_notebook_tree",
    title: "Get Notebook Explorer Tree",
    description:
      "Retrieve notebook metadata, nested folders, and bounded note summaries.",
    domain: "workspace",
    policy: {
      visibility: "authenticated",
      scopes: ["workspace:read"],
      operation: "read",
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({ notebookId: z.string().uuid() }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const tree = await adapter.getNotebookTree(userId, input.notebookId)
      if (!tree.notebook) {
        throw new McpPolicyError("NOT_FOUND", "Notebook not found.", 404)
      }
      return tree
    },
  })

  // 3. create_notebook
  registry.registerTool({
    name: "create_notebook",
    title: "Create Notebook",
    description:
      "Create a new private notebook with an optional icon and color tag.",
    domain: "workspace",
    policy: {
      visibility: "authenticated",
      scopes: ["workspace:write"],
      operation: "write",
      verification: "recent",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      name: z.string().trim().min(1).max(100),
      description: z.string().trim().max(400).optional(),
      iconKey: z.enum(workspaceIconKeys).optional(),
      colorKey: z.enum(workspaceColorKeys).optional(),
    }),
    outputSchema: z.object({ notebook: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const notebook = await adapter.createNotebook(userId, input)
      return { notebook }
    },
  })

  // 4. update_notebook
  registry.registerTool({
    name: "update_notebook",
    title: "Update Notebook",
    description: "Rename or update appearance metadata on an owned notebook.",
    domain: "workspace",
    policy: {
      visibility: "authenticated",
      scopes: ["workspace:write"],
      operation: "write",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      notebookId: z.string().uuid(),
      name: z.string().trim().min(1).max(100).optional(),
      description: z.string().trim().max(400).optional(),
      iconKey: z.enum(workspaceIconKeys).optional(),
      colorKey: z.enum(workspaceColorKeys).optional(),
      isFavorite: z.boolean().optional(),
    }),
    outputSchema: z.object({ notebook: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const { notebookId, ...patch } = input
      const notebook = await adapter.updateNotebook(userId, notebookId, patch)
      if (!notebook) {
        throw new McpPolicyError("NOT_FOUND", "Notebook not found.", 404)
      }
      return { notebook }
    },
  })

  // 5. create_folder
  registry.registerTool({
    name: "create_folder",
    title: "Create Notebook Folder",
    description:
      "Create a root or nested folder (up to depth 8) inside an owned notebook.",
    domain: "workspace",
    policy: {
      visibility: "authenticated",
      scopes: ["workspace:write"],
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
      notebookId: z.string().uuid(),
      parentFolderId: z.string().uuid().nullable().optional(),
      name: z.string().trim().min(1).max(100),
    }),
    outputSchema: z.object({ folder: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const folder = await adapter.createFolder(userId, input)
      return { folder }
    },
  })

  // 6. move_folder
  registry.registerTool({
    name: "move_folder",
    title: "Move Notebook Folder",
    description:
      "Move an existing folder under another folder or to the notebook root.",
    domain: "workspace",
    policy: {
      visibility: "authenticated",
      scopes: ["workspace:write"],
      operation: "write",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      folderId: z.string().uuid(),
      parentFolderId: z.string().uuid().nullable(),
    }),
    outputSchema: z.object({ folder: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const folder = await adapter.moveFolder(
        userId,
        input.folderId,
        input.parentFolderId,
      )
      if (!folder) {
        throw new McpPolicyError("NOT_FOUND", "Folder not found.", 404)
      }
      return { folder }
    },
  })

  // 7. list_notes
  registry.registerTool({
    name: "list_notes",
    title: "List Private Notes",
    description: "List bounded note summaries for the authenticated user.",
    domain: "workspace",
    policy: {
      visibility: "authenticated",
      scopes: ["workspace:read"],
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
      notebookId: z.string().uuid().optional(),
      favoritesOnly: z.boolean().optional(),
      limit: z.number().int().min(1).max(100).default(25),
    }),
    outputSchema: z.object({ notes: z.array(z.unknown()) }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const notes = await adapter.listNotes(userId, input)
      return { notes }
    },
  })

  // 8. get_note
  registry.registerTool({
    name: "get_note",
    title: "Get Private Note",
    description:
      "Read the complete Markdown content and revision of an owned note.",
    domain: "workspace",
    policy: {
      visibility: "authenticated",
      scopes: ["workspace:read"],
      operation: "read",
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({ noteId: z.string().uuid() }),
    outputSchema: z.object({ note: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const note = await adapter.getNote(userId, input.noteId)
      if (!note) {
        throw new McpPolicyError("NOT_FOUND", "Note not found.", 404)
      }
      return { note }
    },
  })

  // 9. search_private_notes
  registry.registerTool({
    name: "search_private_notes",
    title: "Search Private Workspace",
    description:
      "Search across the authenticated user's private notes, notebooks, bookmarks, collections, and highlights.",
    domain: "workspace",
    policy: {
      visibility: "authenticated",
      scopes: ["workspace:read"],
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
      query: z.string().trim().min(1).max(160),
      limit: z.number().int().min(1).max(50).default(20),
    }),
    outputSchema: z.object({ hits: z.array(z.unknown()) }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const hits = await adapter.searchPrivateNotes(
        userId,
        input.query,
        input.limit,
      )
      return { hits }
    },
  })

  // 10. create_note
  registry.registerTool({
    name: "create_note",
    title: "Create Private Note",
    description: "Create a new Markdown note inside a notebook or standalone.",
    domain: "workspace",
    policy: {
      visibility: "authenticated",
      scopes: ["workspace:write"],
      operation: "write",
      verification: "recent",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      notebookId: z.string().uuid().nullable().optional(),
      folderId: z.string().uuid().nullable().optional(),
      title: z.string().trim().min(1).max(160),
      bodyMarkdown: z
        .string()
        .max(WORKSPACE_MAX_NOTE_MARKDOWN_LENGTH)
        .default(""),
      tags: z.array(workspaceTagSchema).max(16).optional(),
    }),
    outputSchema: z.object({ note: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const note = await adapter.createNote(userId, input)
      return { note }
    },
  })

  // 11. update_note (uses optimistic locking; large overwrites route through user approval)
  registry.registerTool({
    name: "update_note",
    title: "Update or Propose Note Revision",
    description:
      "Save an updated note version with expectedRevision check, or queue a user approval proposal for large overwrites.",
    domain: "workspace",
    policy: {
      visibility: "authenticated",
      scopes: ["workspace:write"],
      operation: "write",
      verification: "recent",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      noteId: z.string().uuid(),
      expectedRevision: z.number().int().min(1),
      title: z.string().trim().min(1).max(160),
      bodyMarkdown: z.string().max(WORKSPACE_MAX_NOTE_MARKDOWN_LENGTH),
      tags: z.array(workspaceTagSchema).max(16).optional(),
      changeSummary: z.string().trim().max(240).optional(),
      proposeApproval: z.boolean().optional(),
    }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId, grantId, clientId } = requireWorkspaceActor(
        workspaceAdapter,
        ctx,
      )
      const current = await adapter.getNote(userId, input.noteId)
      if (!current) {
        throw new McpPolicyError("NOT_FOUND", "Note not found.", 404)
      }
      const isLargeOverwrite =
        input.proposeApproval ||
        (current.bodyMarkdown.length > 500 &&
          Math.abs(current.bodyMarkdown.length - input.bodyMarkdown.length) >
            Math.floor(current.bodyMarkdown.length * 0.6))

      if (isLargeOverwrite) {
        const proposal = await adapter.createMutationProposal({
          userId,
          grantId,
          clientId,
          clientName: clientId,
          operation: "note.apply_overwrite",
          resourceType: "note",
          resourceId: input.noteId,
          expectedRevision: input.expectedRevision,
          summary: `Update note "${input.title}" (${input.changeSummary || "proposed MCP rewrite"})`,
          payload: {
            expectedRevision: input.expectedRevision,
            title: input.title,
            bodyMarkdown: input.bodyMarkdown,
            tags: input.tags ?? current.tags,
          },
        })
        return { status: "pending_approval", proposal }
      }

      const result = await adapter.saveNote(userId, input)
      if (result.conflict || !result.note) {
        throw new McpPolicyError(
          "CONFLICT",
          "Note revision conflict. Read the latest note revision first.",
          409,
        )
      }
      return { status: "applied", note: result.note }
    },
  })

  // 12. move_note
  registry.registerTool({
    name: "move_note",
    title: "Move Note to Notebook or Folder",
    description: "Reassign an owned note to another notebook or folder.",
    domain: "workspace",
    policy: {
      visibility: "authenticated",
      scopes: ["workspace:write"],
      operation: "write",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      noteId: z.string().uuid(),
      notebookId: z.string().uuid().nullable(),
      folderId: z.string().uuid().nullable(),
    }),
    outputSchema: z.object({ note: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const note = await adapter.moveNote(
        userId,
        input.noteId,
        input.notebookId,
        input.folderId,
      )
      if (!note) {
        throw new McpPolicyError("NOT_FOUND", "Note not found.", 404)
      }
      return { note }
    },
  })

  // 13. list_note_revisions
  registry.registerTool({
    name: "list_note_revisions",
    title: "List Note Version History",
    description: "Inspect historical revisions saved for an owned note.",
    domain: "workspace",
    policy: {
      visibility: "authenticated",
      scopes: ["workspace:read"],
      operation: "read",
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({ noteId: z.string().uuid() }),
    outputSchema: z.object({ revisions: z.array(z.unknown()) }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const revisions = await adapter.listNoteRevisions(userId, input.noteId)
      return { revisions }
    },
  })

  // 14. restore_note_revision (requires explicit user confirmation proposal)
  registry.registerTool({
    name: "restore_note_revision",
    title: "Propose Restoring Historical Note Revision",
    description:
      "Create a user approval proposal to restore an earlier note revision.",
    domain: "workspace",
    policy: {
      visibility: "authenticated",
      scopes: ["workspace:write"],
      operation: "write",
      verification: "recent",
      confirmation: "required",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: false,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      noteId: z.string().uuid(),
      revisionId: z.string().uuid(),
      reason: z.string().trim().max(240).optional(),
    }),
    outputSchema: z.object({ proposal: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId, grantId, clientId } = requireWorkspaceActor(
        workspaceAdapter,
        ctx,
      )
      const note = await adapter.getNote(userId, input.noteId)
      if (!note) {
        throw new McpPolicyError("NOT_FOUND", "Note not found.", 404)
      }
      const proposal = await adapter.createMutationProposal({
        userId,
        grantId,
        clientId,
        clientName: clientId,
        operation: "note.restore_revision",
        resourceType: "note",
        resourceId: input.noteId,
        expectedRevision: note.revision,
        summary: `Restore revision for "${note.title}"${input.reason ? ` (${input.reason})` : ""}`,
        payload: { revisionId: input.revisionId },
      })
      return { proposal }
    },
  })

  // 15. get_note_backlinks
  registry.registerTool({
    name: "get_note_backlinks",
    title: "Get Note Backlinks & References",
    description:
      "Retrieve incoming note backlinks and outgoing knowledge links for a note.",
    domain: "workspace",
    policy: {
      visibility: "authenticated",
      scopes: ["workspace:read"],
      operation: "read",
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({ noteId: z.string().uuid() }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      return adapter.getNoteBacklinks(userId, input.noteId)
    },
  })
}
