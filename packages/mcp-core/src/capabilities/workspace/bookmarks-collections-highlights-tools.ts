import {
  bookmarkTargetTypes,
  collectionItemTypes,
  highlightAnchorSchema,
  highlightCategoryKeys,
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

export function registerBookmarksCollectionsAndHighlightsTools(
  registry: CapabilityRegistry,
  workspaceAdapter?: WorkspaceMcpAdapter,
): void {
  const isAvailable = () => Boolean(workspaceAdapter?.isConfigured())

  // 16. list_bookmarks
  registry.registerTool({
    name: "list_bookmarks",
    title: "List Saved Bookmarks",
    description:
      "List bookmarks saved by the user for articles, headings, notes, or discussions.",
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
      targetType: z.enum(bookmarkTargetTypes).optional(),
      subjectKey: z.string().max(80).optional(),
    }),
    outputSchema: z.object({ bookmarks: z.array(z.unknown()) }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const bookmarks = await adapter.listBookmarks(userId, input)
      return { bookmarks }
    },
  })

  // 17. add_bookmark
  registry.registerTool({
    name: "add_bookmark",
    title: "Add Bookmark",
    description:
      "Bookmark a documentation article, heading, note, or discussion.",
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
      targetType: z.enum(bookmarkTargetTypes),
      targetKey: z.string().trim().min(1).max(240),
      title: z.string().trim().min(1).max(180),
      subtitle: z.string().trim().max(280).optional(),
      subjectKey: z.string().trim().max(80).nullable().optional(),
      href: z
        .string()
        .trim()
        .min(1)
        .max(512)
        .refine((v) => v.startsWith("/") && !v.startsWith("//")),
      tags: z.array(workspaceTagSchema).max(12).optional(),
    }),
    outputSchema: z.object({ bookmark: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const bookmark = await adapter.addBookmark(userId, input)
      return { bookmark }
    },
  })

  // 18. remove_bookmark
  registry.registerTool({
    name: "remove_bookmark",
    title: "Remove Bookmark",
    description: "Delete a bookmark owned by the authenticated user.",
    domain: "workspace",
    policy: {
      visibility: "authenticated",
      scopes: ["workspace:write"],
      operation: "write",
      verification: "recent",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({ bookmarkId: z.string().uuid() }),
    outputSchema: z.object({ removed: z.boolean() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const removed = await adapter.removeBookmark(userId, input.bookmarkId)
      if (!removed) {
        throw new McpPolicyError("NOT_FOUND", "Bookmark not found.", 404)
      }
      return { removed: true }
    },
  })

  // 19. list_collections
  registry.registerTool({
    name: "list_collections",
    title: "List Study Collections",
    description: "List user-owned curated study collections.",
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
    outputSchema: z.object({ collections: z.array(z.unknown()) }),
    handler: async (_input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const collections = await adapter.listCollections(userId)
      return { collections }
    },
  })

  // 20. get_collection
  registry.registerTool({
    name: "get_collection",
    title: "Get Study Collection & Items",
    description: "Read a collection and its ordered items.",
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
    inputSchema: z.object({ collectionId: z.string().uuid() }),
    outputSchema: z.looseObject({}),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const detail = await adapter.getCollection(userId, input.collectionId)
      if (!detail.collection) {
        throw new McpPolicyError("NOT_FOUND", "Collection not found.", 404)
      }
      return detail
    },
  })

  // 21. create_collection
  registry.registerTool({
    name: "create_collection",
    title: "Create Study Collection",
    description: "Create a named study collection.",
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
      name: z.string().trim().min(1).max(100),
      description: z.string().trim().max(400).optional(),
      iconKey: z.enum(workspaceIconKeys).optional(),
      colorKey: z.enum(workspaceColorKeys).optional(),
      isPinned: z.boolean().optional(),
    }),
    outputSchema: z.object({ collection: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const collection = await adapter.createCollection(userId, input)
      return { collection }
    },
  })

  // 22. add_to_collection
  registry.registerTool({
    name: "add_to_collection",
    title: "Add Item to Collection",
    description:
      "Add an article, note, bookmark, or highlight into a collection.",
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
      collectionId: z.string().uuid(),
      itemType: z.enum(collectionItemTypes),
      itemKey: z.string().trim().min(1).max(240),
      title: z.string().trim().min(1).max(180),
      subtitle: z.string().trim().max(280).optional(),
      href: z
        .string()
        .trim()
        .min(1)
        .max(512)
        .refine((v) => v.startsWith("/") && !v.startsWith("//")),
    }),
    outputSchema: z.object({ item: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const item = await adapter.addToCollection(userId, input)
      return { item }
    },
  })

  // 23. remove_from_collection
  registry.registerTool({
    name: "remove_from_collection",
    title: "Remove Item from Collection",
    description: "Remove an item from an owned collection.",
    domain: "workspace",
    policy: {
      visibility: "authenticated",
      scopes: ["workspace:write"],
      operation: "write",
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: false,
    },
    available: isAvailable,
    inputSchema: z.object({
      collectionId: z.string().uuid(),
      itemId: z.string().uuid(),
    }),
    outputSchema: z.object({ removed: z.boolean() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const removed = await adapter.removeFromCollection(
        userId,
        input.collectionId,
        input.itemId,
      )
      if (!removed) {
        throw new McpPolicyError("NOT_FOUND", "Collection item not found.", 404)
      }
      return { removed: true }
    },
  })

  // 24. list_highlights
  registry.registerTool({
    name: "list_highlights",
    title: "List Article Highlights",
    description:
      "List semantic highlights and margin annotations saved by the user.",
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
      articleKey: z.string().max(200).optional(),
      categoryKey: z.enum(highlightCategoryKeys).optional(),
    }),
    outputSchema: z.object({ highlights: z.array(z.unknown()) }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const highlights = await adapter.listHighlights(userId, input)
      return { highlights }
    },
  })

  // 25. create_highlight
  registry.registerTool({
    name: "create_highlight",
    title: "Create Article Highlight",
    description: "Create a text-anchored highlight on a documentation article.",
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
      articleKey: z.string().trim().min(1).max(200),
      headingKey: z.string().trim().max(160).nullable().optional(),
      selectedText: z.string().trim().min(1).max(2000),
      anchor: highlightAnchorSchema,
      categoryKey: z.enum(highlightCategoryKeys).optional(),
      annotation: z.string().trim().max(2000).optional(),
      linkedNoteId: z.string().uuid().nullable().optional(),
    }),
    outputSchema: z.object({ highlight: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const highlight = await adapter.createHighlight(userId, input)
      return { highlight }
    },
  })

  // 26. update_highlight
  registry.registerTool({
    name: "update_highlight",
    title: "Update Highlight Annotation or Category",
    description:
      "Update semantic category, margin annotation, or linked note on an owned highlight.",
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
      highlightId: z.string().uuid(),
      categoryKey: z.enum(highlightCategoryKeys).optional(),
      annotation: z.string().trim().max(2000).optional(),
      linkedNoteId: z.string().uuid().nullable().optional(),
    }),
    outputSchema: z.object({ highlight: z.unknown() }),
    handler: async (input, ctx) => {
      const { adapter, userId } = requireWorkspaceActor(workspaceAdapter, ctx)
      const { highlightId, ...patch } = input
      const highlight = await adapter.updateHighlight(
        userId,
        highlightId,
        patch,
      )
      if (!highlight) {
        throw new McpPolicyError("NOT_FOUND", "Highlight not found.", 404)
      }
      return { highlight }
    },
  })
}
