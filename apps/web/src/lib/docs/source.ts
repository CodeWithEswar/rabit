import "server-only"

import {
  estimateDetailedReadingTime,
  findTaxonomySubject,
  normalizeDifficulty,
  type ReadingTimeBreakdown,
} from "@rabit/content/knowledge"
import {
  findNeighbour,
  findPath,
  getPageTreePeers,
  type Node,
} from "fumadocs-core/page-tree"
import { loader } from "fumadocs-core/source"
import { toFumadocsSource } from "fumadocs-mdx/runtime/server"
import { docs, meta } from "../../../.source/server"
import type { DocsNavNode, DocsSubject, DocumentLink } from "./types"

export const docsSource = loader({
  baseUrl: "/docs",
  source: toFumadocsSource(docs, meta),
})
export type DocsPage = NonNullable<ReturnType<typeof docsSource.getPage>>

export function isPagePublished(page: DocsPage): boolean {
  return !page.data.status || page.data.status === "published"
}

export function resolvePageId(page: DocsPage): string {
  if (page.data.id) return page.data.id
  const cleanSlug = page.slugs.join("/") || "index"
  return `docs.${cleanSlug.replace(/\//g, ".")}`
}

export const publishedDocsPages = docsSource.getPages().filter(isPagePublished)

const pageByUrl = new Map(publishedDocsPages.map((page) => [page.url, page]))
const pageById = new Map(
  publishedDocsPages.map((page) => [resolvePageId(page), page]),
)
const pageTree = docsSource.getPageTree()

export const docsSearchPages = publishedDocsPages.map(({ url, data }) => ({
  href: url,
  title: data.title,
  description: data.description,
}))

function resolvePageRef(ref: string): DocsPage | undefined {
  return pageById.get(ref) ?? pageByUrl.get(ref)
}

function pageLink(ref: string): DocumentLink | undefined {
  const page = resolvePageRef(ref)
  if (!page) return
  return {
    id: resolvePageId(page),
    href: page.url,
    label: page.data.title,
    description: page.data.description,
    difficulty: normalizeDifficulty(page.data.difficulty),
  }
}

function treeNavigation(
  nodes: readonly Node[],
  parentId = "/docs",
): DocsNavNode[] {
  const result: DocsNavNode[] = []
  let activeGroup: DocsNavNode | null = null

  const pushNode = (item: DocsNavNode) => {
    if (activeGroup) {
      activeGroup.children = [...(activeGroup.children ?? []), item]
    } else {
      result.push(item)
    }
  }

  for (const node of nodes) {
    if (node.type === "separator") {
      const label = typeof node.name === "string" ? node.name.trim() : ""
      if (!label) {
        activeGroup = null
        continue
      }
      const groupSlug = label
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
      activeGroup = {
        id: `${parentId}#${groupSlug}`,
        title: label,
        children: [],
      }
      result.push(activeGroup)
      continue
    }
    if (node.type === "page") {
      const link = pageLink(node.url)
      if (link) {
        pushNode({
          id: link.href,
          href: link.href,
          title: link.label,
          description: link.description,
        })
      }
      continue
    }
    const index = node.index && pageLink(node.index.url)
    const fallbackFolder = node.$ref?.folder ?? node.name
    const tentativeId =
      index?.href ??
      `${parentId}/${String(fallbackFolder ?? "group").toLowerCase().replace(/\s+/g, "-")}`
    const children = treeNavigation(node.children, tentativeId)
    if (!index && !children.length) continue
    const id =
      index?.href ??
      "/docs/" + (node.$ref?.folder ?? children[0]?.id.replace(/^\/docs\//, ""))
    pushNode({
      id,
      href: index?.href,
      title: typeof node.name === "string" ? node.name : (index?.label ?? id),
      description:
        typeof node.description === "string"
          ? node.description
          : index?.description,
      children,
    })
  }
  return result
}

function countPages(node: DocsNavNode): number {
  return (
    (node.href ? 1 : 0) +
    (node.children ?? []).reduce((total, child) => total + countPages(child), 0)
  )
}

function firstPage(node: DocsNavNode): string | undefined {
  if (node.href) return node.href
  for (const child of node.children ?? []) {
    const href = firstPage(child)
    if (href) return href
  }
}

function collectSubjectUpdated(slug: string): string | null {
  const dates = publishedDocsPages
    .filter((p) => (p.data.subject ?? p.slugs[0]) === slug && p.data.updated)
    .map((p) => p.data.updated!)
    .sort()
  return dates[dates.length - 1] ?? null
}

function collectSubjectMinutes(slug: string): number {
  const matching = publishedDocsPages.filter(
    (p) => (p.data.subject ?? p.slugs[0]) === slug,
  )
  return Math.max(matching.length * 2, matching.length)
}

export const docsNavigation = treeNavigation(pageTree.children)

function flattenNavLinks(nodes: readonly DocsNavNode[]): string[] {
  const urls: string[] = []
  for (const node of nodes) {
    if (node.href) urls.push(node.href)
    if (node.children?.length) urls.push(...flattenNavLinks(node.children))
  }
  return urls
}

const publishedNavOrder = flattenNavLinks(docsNavigation)
export const docsSubjects: DocsSubject[] = docsNavigation.flatMap((node) => {
  const href = firstPage(node)
  if (!href) return []
  const slug = node.id.replace(/^\/docs\//, "").split("/")[0] ?? node.id
  const tax = findTaxonomySubject(slug)
  return [
    {
      id: node.id,
      slug,
      title: node.title,
      href,
      description: node.description ?? tax?.description,
      domain: tax?.domain,
      icon: tax?.icon ?? "book",
      count: countPages(node),
      totalMinutes: collectSubjectMinutes(slug),
      updated: collectSubjectUpdated(slug),
    },
  ]
})

export function articleNavigation(page: DocsPage) {
  const currentId = resolvePageId(page)
  const parents =
    findPath(pageTree.children, (node) =>
      node.type === "page"
        ? node.url === page.url
        : node.type === "folder" && node.index?.url === page.url,
    ) ?? []

  const breadcrumbs: { label: string; href?: string }[] = [
    { label: "Docs", href: "/docs" },
  ]
  for (const entry of parents.slice(0, -1)) {
    if (entry.type !== "folder" || typeof entry.name !== "string") continue
    const href = entry.index?.url
    breadcrumbs.push({
      label: entry.name,
      href: href && pageByUrl.has(href) ? href : undefined,
    })
  }
  breadcrumbs.push({ label: page.data.title, href: page.url })

  const orderIndex = publishedNavOrder.indexOf(page.url)
  const rawPrev =
    orderIndex > 0
      ? { url: publishedNavOrder[orderIndex - 1]! }
      : findNeighbour(pageTree, page.url).previous
  const rawNext =
    orderIndex >= 0 && orderIndex < publishedNavOrder.length - 1
      ? { url: publishedNavOrder[orderIndex + 1]! }
      : findNeighbour(pageTree, page.url).next

  const prerequisites = [...new Set(page.data.prerequisites ?? [])].flatMap(
    (ref) => {
      const link = pageLink(ref)
      return link && link.href !== page.url ? [link] : []
    },
  )

  const explicitRelated = page.data.related ?? []
  const treePeers = getPageTreePeers(pageTree, page.url).map((n) => n.url)
  const currentTags = new Set(
    (page.data.tags ?? []).map((t) => t.toLowerCase()),
  )
  const tagMatches = publishedDocsPages
    .filter(
      (candidate) =>
        candidate.url !== page.url &&
        (candidate.data.tags ?? []).some((t) =>
          currentTags.has(t.toLowerCase()),
        ),
    )
    .map((candidate) => candidate.url)

  const relatedRefs = explicitRelated.length
    ? [...explicitRelated, ...tagMatches]
    : [...tagMatches, ...treePeers]

  const relatedSeen = new Set<string>([page.url])
  const related: DocumentLink[] = []
  for (const ref of relatedRefs) {
    const link = pageLink(ref)
    if (!link || relatedSeen.has(link.href)) continue
    relatedSeen.add(link.href)
    related.push(link)
    if (related.length >= 4) break
  }

  // Articles that depend directly on this article form conceptual next steps.
  const recommendedNext: DocumentLink[] = publishedDocsPages
    .filter((candidate) =>
      (candidate.data.prerequisites ?? []).some(
        (prereq) => prereq === currentId || prereq === page.url,
      ),
    )
    .slice(0, 3)
    .flatMap((candidate) => pageLink(candidate.url) ?? [])

  return {
    id: currentId,
    breadcrumbs,
    subject: typeof parents[0]?.name === "string" ? parents[0].name : undefined,
    subjectSlug: page.data.subject ?? page.slugs[0],
    chapter:
      page.data.chapter ?? (page.slugs.length > 2 ? page.slugs[1] : null),
    previous: rawPrev && pageLink(rawPrev.url),
    next: rawNext && pageLink(rawNext.url),
    prerequisites,
    related,
    recommendedNext,
  }
}

export function estimateReadingTime(markdown: string): number {
  return estimateDetailedReadingTime(markdown).minutes
}

export function estimateReadingBreakdown(
  markdown: string,
): ReadingTimeBreakdown {
  return estimateDetailedReadingTime(markdown)
}
