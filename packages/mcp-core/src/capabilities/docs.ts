import { z } from "zod"
import type { CapabilityRegistry } from "../contracts"
import type { DocumentationService } from "../content-index"
import { McpPolicyError } from "../contracts"

export function registerDocumentationCapabilities(
  registry: CapabilityRegistry,
  docs: DocumentationService,
): void {
  const isAvailable = () => docs.isAvailable()

  registry.registerTool({
    name: "search_docs",
    title: "Search Rabit Documentation",
    description:
      "Search published Rabit articles by keyword, optional subject, or tags. Returns relevant excerpts, canonical URLs, and pagination cursors without modifying data.",
    domain: "docs",
    policy: {
      visibility: "public",
      scopes: ["docs:read"],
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
      subject: z.string().trim().max(64).optional(),
      tags: z.array(z.string().trim().max(40)).max(8).optional(),
      limit: z.number().int().min(1).max(20).optional(),
      cursor: z.string().max(120).optional(),
    }),
    outputSchema: z.object({
      query: z.string(),
      totalMatched: z.number().int(),
      nextCursor: z.string().nullable(),
      results: z.array(
        z.object({
          articleId: z.string(),
          title: z.string(),
          excerpt: z.string(),
          subject: z.string(),
          matchingHeading: z.string().nullable(),
          canonicalUrl: z.string(),
          tags: z.array(z.string()),
        }),
      ),
    }),
    handler: async (input) => docs.searchDocs(input),
  })

  registry.registerTool({
    name: "get_article",
    title: "Retrieve Rabit Article",
    description:
      "Retrieve published article Markdown content or a named section from Rabit documentation. Rejects path traversal and bounds long content.",
    domain: "docs",
    policy: {
      visibility: "public",
      scopes: ["docs:read"],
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
      articleId: z.string().trim().min(1).max(160),
      section: z.string().trim().max(120).optional(),
      format: z.enum(["markdown", "structured"]).optional(),
    }),
    outputSchema: z.object({
      articleId: z.string(),
      title: z.string(),
      subject: z.string(),
      content: z.string(),
      truncated: z.boolean(),
      canonicalUrl: z.string(),
      headings: z
        .array(
          z.object({
            level: z.number().int(),
            title: z.string(),
            anchor: z.string(),
          }),
        )
        .optional(),
      metadata: z.object({
        sourceVersion: z.string(),
        difficulty: z.string().nullable(),
        tags: z.array(z.string()),
        lastUpdated: z.string().nullable(),
      }),
      contentTrustNotice: z.string(),
    }),
    handler: async (input) => {
      const article = docs.getArticle(input)
      if (!article) {
        throw new McpPolicyError(
          "NOT_FOUND",
          "Documentation article not found.",
          404,
        )
      }
      return article
    },
  })

  registry.registerTool({
    name: "list_subjects",
    title: "List Documentation Subjects",
    description:
      "List published knowledge subjects in Rabit documentation along with article counts and canonical links.",
    domain: "docs",
    policy: {
      visibility: "public",
      scopes: ["docs:read"],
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
    outputSchema: z.object({
      sourceVersion: z.string(),
      subjects: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          description: z.string(),
          href: z.string(),
          articleCount: z.number().int(),
        }),
      ),
    }),
    handler: async () => docs.listSubjects(),
  })

  registry.registerTool({
    name: "list_chapters",
    title: "List Subject Chapters",
    description:
      "Return the chapter and guide hierarchy for a specific published Rabit subject.",
    domain: "docs",
    policy: {
      visibility: "public",
      scopes: ["docs:read"],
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
      subject: z.string().trim().min(1).max(64),
    }),
    outputSchema: z.object({
      subject: z.string(),
      title: z.string(),
      chapters: z.array(
        z.object({
          title: z.string(),
          href: z.string(),
          articleId: z.string(),
          description: z.string(),
        }),
      ),
    }),
    handler: async (input) => {
      const result = docs.listChapters(input.subject)
      if (!result) {
        throw new McpPolicyError("NOT_FOUND", "Subject not found.", 404)
      }
      return result
    },
  })

  registry.registerTool({
    name: "get_code_examples",
    title: "Extract Article Code Examples",
    description:
      "Extract original code examples and CodeGroup snippets from a published Rabit article without executing code.",
    domain: "docs",
    policy: {
      visibility: "public",
      scopes: ["docs:read"],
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
      articleId: z.string().trim().min(1).max(160),
      language: z.string().trim().max(40).optional(),
    }),
    outputSchema: z.object({
      articleId: z.string(),
      title: z.string(),
      examples: z.array(
        z.object({
          id: z.string(),
          language: z.string(),
          filename: z.string().nullable(),
          code: z.string(),
          section: z.string().nullable(),
        }),
      ),
    }),
    handler: async (input) => {
      const result = docs.getCodeExamples(input.articleId, input.language)
      if (!result) {
        throw new McpPolicyError("NOT_FOUND", "Article not found.", 404)
      }
      return result
    },
  })

  registry.registerTool({
    name: "get_related_topics",
    title: "Get Related Topics",
    description:
      "Return validated related articles explicitly declared in Rabit article metadata.",
    domain: "docs",
    policy: {
      visibility: "public",
      scopes: ["docs:read"],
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
      articleId: z.string().trim().min(1).max(160),
    }),
    outputSchema: z.object({
      articleId: z.string(),
      related: z.array(
        z.object({
          articleId: z.string(),
          title: z.string(),
          subject: z.string(),
          canonicalUrl: z.string(),
        }),
      ),
    }),
    handler: async (input) => {
      const result = docs.getRelatedTopics(input.articleId)
      if (!result) {
        throw new McpPolicyError("NOT_FOUND", "Article not found.", 404)
      }
      return result
    },
  })

  registry.registerTool({
    name: "get_diagram",
    title: "Get Article Diagram Source",
    description:
      "Retrieve stored Mermaid diagram definitions from a published Rabit documentation article without executing scripts.",
    domain: "docs",
    policy: {
      visibility: "public",
      scopes: ["docs:read"],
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
      articleId: z.string().trim().min(1).max(160),
      diagramId: z.string().trim().max(180).optional(),
    }),
    outputSchema: z.object({
      articleId: z.string(),
      title: z.string(),
      diagrams: z.array(
        z.object({
          id: z.string(),
          title: z.string().nullable(),
          diagramType: z.literal("mermaid"),
          source: z.string(),
          section: z.string().nullable(),
        }),
      ),
    }),
    handler: async (input) => {
      const result = docs.getDiagram(input.articleId, input.diagramId)
      if (!result) {
        throw new McpPolicyError("NOT_FOUND", "Article not found.", 404)
      }
      return result
    },
  })

  registry.registerTool({
    name: "get_article_metadata",
    title: "Get Article Metadata",
    description:
      "Return validated metadata, tags, difficulty, headings, and canonical URL for a published Rabit article.",
    domain: "docs",
    policy: {
      visibility: "public",
      scopes: ["docs:read"],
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
      articleId: z.string().trim().min(1).max(160),
    }),
    outputSchema: z.object({
      articleId: z.string(),
      title: z.string(),
      description: z.string(),
      subject: z.string(),
      canonicalUrl: z.string(),
      tags: z.array(z.string()),
      difficulty: z.string().nullable(),
      author: z.string().nullable(),
      updated: z.string().nullable(),
      headings: z.array(
        z.object({
          level: z.number().int(),
          title: z.string(),
          anchor: z.string(),
        }),
      ),
      codeExampleCount: z.number().int(),
      diagramCount: z.number().int(),
      sourceVersion: z.string(),
    }),
    handler: async (input) => {
      const meta = docs.getArticleMetadata(input.articleId)
      if (!meta) {
        throw new McpPolicyError("NOT_FOUND", "Article not found.", 404)
      }
      return meta
    },
  })

  registry.registerTool({
    name: "get_prerequisites",
    title: "Get Article Prerequisites",
    description:
      "Return validated prerequisite articles for a published Rabit knowledge article using stable IDs or slugs.",
    domain: "docs",
    policy: {
      visibility: "public",
      scopes: ["docs:read"],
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
      articleId: z.string().trim().min(1).max(160),
    }),
    outputSchema: z.object({
      articleId: z.string(),
      id: z.string(),
      prerequisites: z.array(
        z.object({
          id: z.string(),
          articleId: z.string(),
          title: z.string(),
          subject: z.string(),
          canonicalUrl: z.string(),
        }),
      ),
    }),
    handler: async (input) => {
      const result = docs.getPrerequisites(input.articleId)
      if (!result) {
        throw new McpPolicyError("NOT_FOUND", "Article not found.", 404)
      }
      return result
    },
  })

  registry.registerTool({
    name: "get_complexity",
    title: "Get Article Complexity Summary",
    description:
      "Return documented time and auxiliary space complexity metadata for a published Rabit algorithm or data structure article.",
    domain: "docs",
    policy: {
      visibility: "public",
      scopes: ["docs:read"],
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
      articleId: z.string().trim().min(1).max(160),
    }),
    outputSchema: z.object({
      articleId: z.string(),
      id: z.string(),
      title: z.string(),
      complexity: z
        .object({
          best: z.string(),
          average: z.string(),
          worst: z.string(),
          space: z.string(),
          notes: z.string().optional(),
        })
        .nullable(),
    }),
    handler: async (input) => {
      const result = docs.getComplexity(input.articleId)
      if (!result) {
        throw new McpPolicyError("NOT_FOUND", "Article not found.", 404)
      }
      return result
    },
  })

  // Resources & Templates
  registry.registerResource({
    name: "docs_index",
    uri: "rabit://docs/index",
    title: "Published Documentation Directory",
    description:
      "Structured index of published Rabit documentation subjects and guides.",
    mimeType: "application/json",
    domain: "docs",
    policy: {
      visibility: "public",
      scopes: ["docs:read"],
      operation: "read",
    },
    available: isAvailable,
    read: async () => ({
      text: JSON.stringify(docs.listSubjects(), null, 2),
      mimeType: "application/json",
    }),
  })

  registry.registerResourceTemplate({
    name: "doc_subject",
    uriTemplate: "rabit://subjects/{subject}",
    title: "Rabit Knowledge Subject",
    description: "Chapter listing for a published Rabit documentation subject.",
    mimeType: "application/json",
    domain: "docs",
    policy: {
      visibility: "public",
      scopes: ["docs:read"],
      operation: "read",
    },
    available: isAvailable,
    list: async () =>
      docs.listSubjects().subjects.map((subject) => ({
        uri: `rabit://subjects/${subject.id}`,
        name: subject.id,
        title: subject.title,
        description: subject.description,
        mimeType: "application/json",
      })),
    read: async (_uri, variables) => {
      const subject = String(variables.subject ?? "")
      const chapters = docs.listChapters(subject)
      if (!chapters) {
        throw new McpPolicyError("NOT_FOUND", "Subject not found.", 404)
      }
      return {
        text: JSON.stringify(chapters, null, 2),
        mimeType: "application/json",
      }
    },
  })

  registry.registerResourceTemplate({
    name: "doc_article",
    uriTemplate: "rabit://docs/{subject}/{article}",
    title: "Rabit Documentation Article",
    description:
      "Published Rabit article content addressed by subject and slug.",
    mimeType: "text/markdown",
    domain: "docs",
    policy: {
      visibility: "public",
      scopes: ["docs:read"],
      operation: "read",
    },
    available: isAvailable,
    list: async () => docs.listAllArticlesSummary(),
    read: async (_uri, variables) => {
      const subject = String(variables.subject ?? "")
      const articlePart = String(variables.article ?? "")
      const slug = `${subject}/${articlePart}`
      const found = docs.getArticle({ articleId: slug })
      if (!found) {
        throw new McpPolicyError(
          "NOT_FOUND",
          "Documentation resource not found.",
          404,
        )
      }
      return {
        text: `# ${found.title}\n\n${found.content}`,
        mimeType: "text/markdown",
      }
    },
  })

  registry.registerResourceTemplate({
    name: "doc_concept",
    uriTemplate: "rabit://concepts/{conceptId}",
    title: "Rabit Knowledge Concept",
    description:
      "Inspect a published concept node by stable content identifier or glossary slug.",
    mimeType: "application/json",
    domain: "docs",
    policy: {
      visibility: "public",
      scopes: ["docs:read"],
      operation: "read",
    },
    available: isAvailable,
    read: async (_uri, variables) => {
      const conceptId = String(variables.conceptId ?? "")
      const resolved = docs.getConcept(conceptId)
      if (!resolved) {
        throw new McpPolicyError("NOT_FOUND", "Concept not found.", 404)
      }
      return {
        text: JSON.stringify(resolved, null, 2),
        mimeType: "application/json",
      }
    },
  })

  // Grounded Prompt Templates
  registry.registerPrompt({
    name: "explain_concept",
    title: "Explain Concept from Rabit Docs",
    description:
      "Guide an explanation grounded in published Rabit documentation via connected MCP tools, distinguishing source excerpts from synthesis.",
    domain: "docs",
    policy: { visibility: "public", scopes: ["docs:read"], operation: "read" },
    available: isAvailable,
    argsSchema: z.object({
      topic: z.string().trim().min(1).max(120),
      level: z.enum(["beginner", "intermediate", "advanced"]).optional(),
    }),
    build: async (args) => {
      const level = args.level ?? "intermediate"
      const levelArticle = level === "beginner" ? "a" : "an"
      const matches = await docs.searchDocs({ query: args.topic, limit: 3 })
      const references = matches.results
        .map(
          (r) =>
            `- ${r.title} (articleId: \`${r.articleId}\`, ${r.canonicalUrl}): ${r.excerpt}`,
        )
        .join("\n")
      return {
        description: `Grounded explanation of ${args.topic}`,
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `Using the connected Rabit MCP server, explain "${args.topic}" at ${levelArticle} ${level} level.\nCall \`get_article\` (and \`get_code_examples\` or \`get_diagram\` when helpful) on the matched Rabit articles below, or call \`search_docs\` if you need broader context, and clearly distinguish documented facts from extra examples:\n${references || 'No direct article match found yet; call `search_docs` on Rabit MCP first, and if still unmatched, use general CS fundamentals while noting no Rabit doc matched.'}`,
            },
          },
        ],
      }
    },
  })

  registry.registerPrompt({
    name: "teach_algorithm",
    title: "Teach Algorithm Step by Step",
    description:
      "Structured teaching template pairing Rabit MCP algorithm & documentation tool calls with step-by-step intuition and edge cases.",
    domain: "docs",
    policy: { visibility: "public", scopes: ["docs:read"], operation: "read" },
    available: isAvailable,
    argsSchema: z.object({
      algorithm: z.string().trim().min(1).max(120),
    }),
    build: async (args) => ({
      description: `Teaching guide for ${args.algorithm}`,
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Using the connected Rabit MCP server, call \`search_docs\`, \`get_article\`, \`get_algorithm\`, \`get_algorithm_complexity\`, and \`trace_algorithm\` (when available) to teach "${args.algorithm}" clearly:\n1. Problem statement and core invariant.\n2. Step-by-step walkthrough on a small example.\n3. Verified time and space complexity.\n4. Common edge cases and pitfalls.\nCite every Rabit article or tool output returned by the MCP connection.`,
          },
        },
      ],
    }),
  })

  registry.registerPrompt({
    name: "compare_algorithms",
    title: "Compare Technical Approaches",
    description:
      "Compare two algorithms or technical approaches using connected Rabit MCP documentation and benchmark tools.",
    domain: "docs",
    policy: { visibility: "public", scopes: ["docs:read"], operation: "read" },
    available: isAvailable,
    argsSchema: z.object({
      first: z.string().trim().min(1).max(80),
      second: z.string().trim().min(1).max(80),
    }),
    build: async (args) => ({
      description: `Comparison between ${args.first} and ${args.second}`,
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Using the connected Rabit MCP server, call \`search_docs\`, \`get_article\`, \`get_algorithm_complexity\`, and \`compare_algorithms\` (when both exist in the algorithm registry) to compare "${args.first}" vs "${args.second}" across mechanics, time/space tradeoffs, failure modes, and when to choose each. Cite the Rabit MCP sources you retrieve.`,
          },
        },
      ],
    }),
  })

  registry.registerPrompt({
    name: "prepare_interview",
    title: "Technical Interview Preparation",
    description:
      "Generate focused technical practice drills grounded in connected Rabit MCP documentation and aptitude tools.",
    domain: "docs",
    policy: { visibility: "public", scopes: ["docs:read"], operation: "read" },
    available: isAvailable,
    argsSchema: z.object({
      subject: z.string().trim().min(1).max(80),
    }),
    build: async (args) => ({
      description: `Interview practice plan for ${args.subject}`,
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Using the connected Rabit MCP server, call \`list_chapters\`, \`search_docs\`, \`get_article\`, and \`list_aptitude_topics\` (when relevant) to build a structured interview drill for "${args.subject}" covering conceptual questions, coding problems, and common pitfalls. Do not fabricate personal learning progress unless fetched via authorized Rabit learning tools.`,
          },
        },
      ],
    }),
  })

  registry.registerPrompt({
    name: "teach_system_design",
    title: "System Design Walkthrough",
    description:
      "Guide a systematic architecture discussion backed by connected Rabit MCP documentation and diagram tools.",
    domain: "docs",
    policy: { visibility: "public", scopes: ["docs:read"], operation: "read" },
    available: isAvailable,
    argsSchema: z.object({
      system: z.string().trim().min(1).max(120),
    }),
    build: async (args) => ({
      description: `System design walkthrough for ${args.system}`,
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Using the connected Rabit MCP server, call \`search_docs\`, \`get_article\`, and \`get_diagram\` to check for relevant published Rabit references, then walk through the architecture of "${args.system}" covering functional scope, data flow, storage & caching boundaries, security threats, and operational bottlenecks.`,
          },
        },
      ],
    }),
  })
}
