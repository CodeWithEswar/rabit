import "server-only"

import {
  buildDocsManifestFromDirectory,
  CapabilityRegistry,
  createDiscoveryThemeAdapter,
  createDiscoveryWorkspaceAdapter,
  DocumentationService,
  getServerInformation,
  mcpClientCatalog,
  registerAccountCapabilities,
  registerDocumentationCapabilities,
  registerThemeCapabilities,
  registerWorkspaceCapabilities,
  type DocsManifest,
} from "@rabit/mcp-core"
import { existsSync } from "node:fs"
import path from "node:path"
import { publicEnv } from "@/config/env"
import { parseSearchQuery, scoreSearchItem } from "@/features/search/engine"
import type {
  SearchItem,
  SearchMode,
  SearchResponsePayload,
} from "@/features/search/types"
import { mcpNavigationItems } from "@/features/mcp/contracts"
import { designEntries } from "@/lib/design-system/source"

interface CachedServerSearchIndex {
  docsManifest: DocsManifest
  docsService: DocumentationService
  designItems: SearchItem[]
  mcpItems: SearchItem[]
  loadedAt: number
  headingCount: number
  capabilityCount: number
}

let cachedIndex: CachedServerSearchIndex | null = null

function resolveDocsDirectory(): string {
  const candidates = [
    path.resolve(process.cwd(), "content/docs"),
    path.resolve(process.cwd(), "apps/web/content/docs"),
  ]
  return candidates.find((candidate) => existsSync(candidate)) ?? candidates[0]!
}

function getServerSearchIndex(): CachedServerSearchIndex {
  const now = Date.now()
  // Reuse index across requests in production; refresh periodically in dev.
  if (
    cachedIndex &&
    (process.env.NODE_ENV === "production" || now - cachedIndex.loadedAt < 8000)
  ) {
    return cachedIndex
  }

  const docsManifest = buildDocsManifestFromDirectory(
    resolveDocsDirectory(),
    publicEnv.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  )
  const docsService = new DocumentationService(docsManifest)
  const headingCount = docsManifest.articles.reduce(
    (sum, article) => sum + article.headings.length,
    0,
  )

  const registry = new CapabilityRegistry()
  registerDocumentationCapabilities(registry, docsService)
  registerAccountCapabilities(registry, {
    isConfigured: () => true,
    getProfile: async () => null,
  })
  registerThemeCapabilities(registry, createDiscoveryThemeAdapter())
  registerWorkspaceCapabilities(
    registry,
    createDiscoveryWorkspaceAdapter(),
    docsService,
  )
  const serverInfo = getServerInformation(registry, "/mcp")

  const designItems: SearchItem[] = []
  for (const group of designEntries()) {
    for (const page of group.pages) {
      designItems.push({
        id: `design:${page.href}`,
        kind: "design",
        domain: "design",
        title: page.title,
        subtitle: group.label,
        description:
          page.description ??
          `${group.label} component and token reference in Rabit UI.`,
        href: page.href,
        breadcrumb: `Design System / ${group.label}`,
        category: "Design System",
        icon: page.icon ?? "code",
        score: 0,
        sourceWeight: 8,
        keywords: [group.label, "design system", "ui"],
        preview: {
          summary:
            page.description ??
            `Solid Bevel component specification and visual reference for ${page.title}.`,
          tags: [group.label, "Rabit UI"],
        },
      })
    }
  }

  const mcpItems: SearchItem[] = []

  for (const nav of mcpNavigationItems) {
    mcpItems.push({
      id: `mcp-nav:${nav.id}`,
      kind: "mcp-section",
      domain: "mcp",
      title: `MCP ${nav.label}`,
      subtitle: nav.description,
      description: nav.description,
      href: nav.href,
      breadcrumb: `MCP Console / ${nav.label}`,
      category: "MCP Console",
      icon: nav.id === "setup" ? "settings" : "terminal",
      score: 0,
      sourceWeight: 9,
      requiresAuth: nav.requiresAuth,
      badges: nav.requiresAuth ? ["Console", "Sign in required"] : ["Console"],
      keywords: ["mcp", nav.label, nav.description],
      preview: {
        summary: nav.description,
        tags: ["MCP Console", nav.requiresAuth ? "Authenticated" : "Public"],
      },
    })
  }

  for (const tool of serverInfo.tools) {
    mcpItems.push({
      id: `mcp-tool:${tool.name}`,
      kind: "mcp-tool",
      domain: "mcp",
      title: tool.name,
      subtitle: tool.title,
      description: tool.description,
      href: `/settings/mcp/tools?tool=${encodeURIComponent(tool.name)}`,
      breadcrumb: `MCP Tools / ${tool.domain}`,
      category: "MCP Capabilities",
      icon: "terminal",
      score: 0,
      sourceWeight: 10,
      requiresAuth: tool.visibility === "authenticated",
      badges: [
        "Tool",
        ...tool.scopes,
        ...(tool.visibility === "authenticated" ? ["Sign in required"] : []),
      ],
      keywords: [tool.title, tool.domain, "mcp tool", ...tool.scopes],
      preview: {
        summary: tool.description,
        mcpScopes: tool.scopes,
        mcpOperation: tool.operation,
      },
    })
  }

  for (const resource of serverInfo.resources) {
    mcpItems.push({
      id: `mcp-resource:${resource.name}`,
      kind: "mcp-resource",
      domain: "mcp",
      title: resource.title,
      subtitle: resource.uri,
      description: resource.description,
      href: `/settings/mcp/resources?uri=${encodeURIComponent(resource.uri)}`,
      breadcrumb: "MCP Resources",
      category: "MCP Capabilities",
      icon: "book",
      score: 0,
      sourceWeight: 7,
      requiresAuth: resource.visibility === "authenticated",
      badges: [
        resource.kind === "template" ? "Template" : "Resource",
        ...resource.scopes,
      ],
      keywords: [
        resource.uri,
        resource.name,
        "mcp resource",
        ...resource.scopes,
      ],
      preview: {
        summary: resource.description,
        mcpScopes: resource.scopes,
      },
    })
  }

  for (const prompt of serverInfo.prompts) {
    mcpItems.push({
      id: `mcp-prompt:${prompt.name}`,
      kind: "mcp-prompt",
      domain: "mcp",
      title: prompt.title,
      subtitle: prompt.name,
      description: prompt.description,
      href: `/settings/mcp/prompts?prompt=${encodeURIComponent(prompt.name)}`,
      breadcrumb: "MCP Prompts",
      category: "MCP Capabilities",
      icon: "code",
      score: 0,
      sourceWeight: 7,
      requiresAuth: prompt.visibility === "authenticated",
      badges: ["Prompt", ...prompt.scopes],
      keywords: [prompt.name, "mcp prompt", ...prompt.scopes],
      preview: {
        summary: prompt.description,
        mcpScopes: prompt.scopes,
      },
    })
  }

  for (const client of mcpClientCatalog) {
    mcpItems.push({
      id: `mcp-guide:${client.id}`,
      kind: "mcp-guide",
      domain: "mcp",
      title: `Connect ${client.name} to Rabit MCP`,
      subtitle: client.category,
      description: client.summary,
      href: `/settings/mcp/setup?client=${encodeURIComponent(client.id)}`,
      breadcrumb: "MCP Setup Guides",
      category: "MCP Setup",
      icon: "share",
      score: 0,
      sourceWeight: 6,
      badges: [client.recommendedTransport],
      keywords: [
        client.name,
        client.id,
        "setup",
        "mcp",
        ...client.supportedTransports,
      ],
      preview: {
        summary: client.summary,
        mcpTransport: client.supportedTransports,
      },
    })
  }

  cachedIndex = {
    docsManifest,
    docsService,
    designItems,
    mcpItems,
    loadedAt: now,
    headingCount,
    capabilityCount:
      serverInfo.tools.length +
      serverInfo.resources.length +
      serverInfo.prompts.length,
  }

  return cachedIndex
}

export function executeServerSearch(params: {
  query: string
  mode?: SearchMode
  subject?: string
  limit?: number
  authenticated?: boolean
}): SearchResponsePayload {
  const started = performance.now()
  const index = getServerSearchIndex()
  const parsed = parseSearchQuery(params.query, params.mode ?? "all")
  const limit = Math.min(50, Math.max(1, params.limit ?? 24))
  const results: SearchItem[] = []

  const includeDocs = parsed.mode === "all" || parsed.mode === "docs"
  const includeMcp = parsed.mode === "all" || parsed.mode === "mcp"

  if (includeDocs) {
    const detailed = index.docsService.searchDetailed({
      query: parsed.text,
      subject: params.subject,
      limit,
    })

    for (const match of detailed.articles) {
      results.push({
        id: `doc:${match.article.articleId}`,
        kind: "doc",
        domain: "docs",
        title: match.article.title,
        subtitle: match.matchingHeading?.title ?? match.article.subjectTitle,
        description: match.excerpt || match.article.description,
        href: `/docs/${match.article.slug}`,
        breadcrumb: `Docs / ${match.article.subjectTitle}`,
        category: "Documentation",
        icon: "book",
        score: parsed.isEmpty ? 20 : match.score * 4 + 30,
        badges: match.article.difficulty
          ? [match.article.difficulty, ...match.article.tags.slice(0, 2)]
          : match.article.tags.slice(0, 3),
        keywords: match.article.tags,
        preview: {
          summary: match.article.description || match.excerpt,
          tags: match.article.tags,
          difficulty: match.article.difficulty,
          headings: match.article.headings.slice(0, 6).map((heading) => ({
            title: heading.title,
            anchor: heading.anchor,
            href: `/docs/${match.article.slug}#${heading.anchor}`,
          })),
          codeLanguages: [
            ...new Set(match.article.codeExamples.map((c) => c.language)),
          ],
        },
      })
    }

    if (!parsed.isEmpty) {
      for (const hMatch of detailed.headings) {
        results.push({
          id: `doc-heading:${hMatch.article.articleId}#${hMatch.heading.anchor}`,
          kind: "doc-heading",
          domain: "docs",
          title: hMatch.heading.title,
          subtitle: `Section in ${hMatch.article.title}`,
          description: `Jump directly to "${hMatch.heading.title}" inside ${hMatch.article.title}.`,
          href: `/docs/${hMatch.article.slug}#${hMatch.heading.anchor}`,
          breadcrumb: `Docs / ${hMatch.article.subjectTitle} / ${hMatch.article.title}`,
          category: "Headings",
          icon: "wrap-text",
          score: hMatch.score * 3 + 12,
          badges: ["Section"],
          preview: {
            summary: `Section inside ${hMatch.article.title}: ${hMatch.article.description}`,
            tags: hMatch.article.tags,
          },
        })
      }
    }

    // Include design system pages in Docs & All modes when not subject-filtered to docs
    if (!params.subject) {
      for (const item of index.designItems) {
        const s = scoreSearchItem(item, parsed)
        if (s > 0 || parsed.isEmpty) {
          results.push({ ...item, score: parsed.isEmpty ? 6 : s })
        }
      }
    }
  }

  if (includeMcp) {
    for (const item of index.mcpItems) {
      const s = scoreSearchItem(item, parsed)
      if (s > 0 || parsed.isEmpty) {
        results.push({ ...item, score: parsed.isEmpty ? 12 : s })
      }
    }
  }

  results.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))

  const latencyMs = Math.max(
    0,
    Math.round((performance.now() - started) * 10) / 10,
  )

  return {
    query: params.query,
    mode: parsed.mode,
    parsed,
    results: results.slice(0, limit),
    totalMatched: results.length,
    latencyMs,
    authenticated: Boolean(params.authenticated),
    stats: {
      docArticles: index.docsManifest.articles.length,
      docHeadings: index.headingCount,
      designEntries: index.designItems.length,
      mcpCapabilities: index.capabilityCount,
    },
  }
}

export function getSearchIndexSubjects() {
  return getServerSearchIndex().docsManifest.subjects
}
