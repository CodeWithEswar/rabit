import {
  articleFrontmatterSchema,
  type KnowledgeArticleRecord,
  type KnowledgeGraph,
  type KnowledgeGraphEdge,
  type KnowledgeGraphNode,
  type KnowledgeValidationReport,
  type TaxonomySubject,
  type ValidationIssue,
} from "./schemas.ts"
import { conceptGlossary, csSubjectTaxonomy } from "./taxonomy.ts"

/**
 * Builds the deterministic Knowledge Graph separating parent hierarchy
 * (`subject -> chapter -> article`) from conceptual prerequisites and related links.
 */
export function buildKnowledgeGraph(
  publishedArticles: readonly KnowledgeArticleRecord[],
  taxonomy: readonly TaxonomySubject[] = csSubjectTaxonomy,
): KnowledgeGraph {
  const nodes: KnowledgeGraphNode[] = []
  const edges: KnowledgeGraphEdge[] = []
  const nodeIds = new Set<string>()
  const edgeKeys = new Set<string>()

  const addNode = (node: KnowledgeGraphNode) => {
    if (nodeIds.has(node.id)) return
    nodeIds.add(node.id)
    nodes.push(node)
  }
  const addEdge = (edge: KnowledgeGraphEdge) => {
    const key = `${edge.from}=>${edge.type}=>${edge.to}`
    if (edgeKeys.has(key) || edge.from === edge.to) return
    edgeKeys.add(key)
    edges.push(edge)
  }

  const byId = new Map(publishedArticles.map((a) => [a.id, a]))
  const byRoute = new Map(publishedArticles.map((a) => [a.route, a]))
  const activeSubjects = new Set(publishedArticles.map((a) => a.subject))

  for (const subject of taxonomy) {
    if (!activeSubjects.has(subject.slug)) continue
    const subjectNodeId = `subject:${subject.slug}`
    addNode({
      id: subjectNodeId,
      type: "subject",
      label: subject.title,
      route: `/docs/${subject.slug}`,
      subject: subject.slug,
    })
  }

  const sortedArticles = [...publishedArticles].sort(
    (a, b) =>
      a.subject.localeCompare(b.subject) ||
      a.order - b.order ||
      a.title.localeCompare(b.title),
  )

  for (const article of sortedArticles) {
    const subjectNodeId = `subject:${article.subject}`
    if (!nodeIds.has(subjectNodeId)) {
      addNode({
        id: subjectNodeId,
        type: "subject",
        label: article.subjectTitle,
        route: `/docs/${article.subject}`,
        subject: article.subject,
      })
    }

    let parentNodeId = subjectNodeId
    if (article.chapter) {
      const chapterNodeId = `chapter:${article.subject}.${article.chapter}`
      addNode({
        id: chapterNodeId,
        type: "chapter",
        label: article.chapterTitle ?? article.chapter,
        subject: article.subject,
      })
      addEdge({ from: subjectNodeId, to: chapterNodeId, type: "parent" })
      parentNodeId = chapterNodeId
    }

    addNode({
      id: article.id,
      type: "article",
      label: article.title,
      route: article.route,
      subject: article.subject,
      difficulty: article.difficulty,
    })
    addEdge({ from: parentNodeId, to: article.id, type: "parent" })

    for (const prereqRef of article.prerequisites) {
      const target = byId.get(prereqRef) ?? byRoute.get(prereqRef)
      if (target) {
        addEdge({ from: target.id, to: article.id, type: "prerequisite" })
        addEdge({
          from: target.id,
          to: article.id,
          type: "recommended_next",
        })
      }
    }

    for (const relatedRef of article.related) {
      const target = byId.get(relatedRef) ?? byRoute.get(relatedRef)
      if (target) {
        addEdge({ from: article.id, to: target.id, type: "related" })
      }
    }
  }

  for (const concept of conceptGlossary) {
    if (!concept.articleId || !byId.has(concept.articleId)) continue
    const conceptNodeId = `concept:${concept.id}`
    addNode({
      id: conceptNodeId,
      type: "concept",
      label: concept.term,
      route: byId.get(concept.articleId)?.route,
    })
    addEdge({
      from: concept.articleId,
      to: conceptNodeId,
      type: "related",
    })
  }

  return {
    generatedAt: new Date().toISOString(),
    nodes,
    edges,
  }
}

/**
 * Validates the complete article corpus:
 * - Schema compliance & unique stable identifiers & unique canonical routes
 * - Directed Acyclic Graph (DAG) check for prerequisite relationships
 * - Published-to-draft reference prevention
 * - Deterministic internal link and anchor verification
 */
export function validateKnowledgeCorpus(params: {
  entries: readonly (KnowledgeArticleRecord & { rawFrontmatter: unknown })[]
  validSubjectSlugs?: ReadonlySet<string>
  taxonomySubjects?: readonly TaxonomySubject[]
}): KnowledgeValidationReport {
  const errors: ValidationIssue[] = []
  const warnings: ValidationIssue[] = []
  const knownSubjects =
    params.validSubjectSlugs ??
    new Set((params.taxonomySubjects ?? csSubjectTaxonomy).map((s) => s.slug))

  const idOwners = new Map<string, KnowledgeArticleRecord>()
  const routeOwners = new Map<string, KnowledgeArticleRecord>()
  const byId = new Map<string, KnowledgeArticleRecord>()
  const byRoute = new Map<string, KnowledgeArticleRecord>()

  for (const entry of params.entries) {
    const schemaCheck = articleFrontmatterSchema.safeParse(entry.rawFrontmatter)
    if (!schemaCheck.success) {
      errors.push({
        severity: "error",
        code: "INVALID_FRONTMATTER",
        message: schemaCheck.error.issues
          .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
          .join("; "),
        sourcePath: entry.filePath,
        articleId: entry.id,
      })
    }

    if (
      !entry.slug ||
      entry.slug.includes("..") ||
      !/^[a-z0-9/-]+$/.test(entry.slug)
    ) {
      errors.push({
        severity: "error",
        code: "INVALID_SLUG",
        message: `Slug "${entry.slug}" contains invalid characters.`,
        sourcePath: entry.filePath,
        articleId: entry.id,
      })
    }

    if (!knownSubjects.has(entry.subject)) {
      errors.push({
        severity: "error",
        code: "UNKNOWN_SUBJECT",
        message: `Subject "${entry.subject}" is not registered in csSubjectTaxonomy.`,
        sourcePath: entry.filePath,
        articleId: entry.id,
      })
    }

    const existingIdOwner = idOwners.get(entry.id)
    if (existingIdOwner) {
      errors.push({
        severity: "error",
        code: "DUPLICATE_CONTENT_ID",
        message: `Duplicate stable ID "${entry.id}" conflicts with ${existingIdOwner.filePath}.`,
        sourcePath: entry.filePath,
        articleId: entry.id,
      })
    } else {
      idOwners.set(entry.id, entry)
    }

    const existingRouteOwner = routeOwners.get(entry.route)
    if (existingRouteOwner) {
      errors.push({
        severity: "error",
        code: "DUPLICATE_ROUTE",
        message: `Duplicate canonical route "${entry.route}" conflicts with ${existingRouteOwner.filePath}.`,
        sourcePath: entry.filePath,
        articleId: entry.id,
      })
    } else {
      routeOwners.set(entry.route, entry)
    }

    byId.set(entry.id, entry)
    byRoute.set(entry.route, entry)
  }

  const published = params.entries.filter((e) => e.status === "published")
  const publishedRoutes = new Map(published.map((e) => [e.route, e]))
  publishedRoutes.set("/docs", published[0]!) // Directory index itself is always valid.

  // Validate prerequisite references, draft-leakage, internal links, and anchors
  for (const entry of params.entries) {
    const checkTargets = (
      refs: readonly string[],
      kind: "prerequisite" | "related",
    ) => {
      const seen = new Set<string>()
      for (const ref of refs) {
        if (seen.has(ref)) {
          warnings.push({
            severity: "warning",
            code: "DUPLICATE_RELATIONSHIP",
            message: `Duplicate ${kind} reference "${ref}".`,
            sourcePath: entry.filePath,
            articleId: entry.id,
          })
          continue
        }
        seen.add(ref)

        const target = byId.get(ref) ?? byRoute.get(ref)
        if (!target) {
          if (entry.status === "published") {
            errors.push({
              severity: "error",
              code:
                kind === "prerequisite"
                  ? "MISSING_PREREQUISITE"
                  : "MISSING_RELATED",
              message: `Published article references missing ${kind} "${ref}".`,
              sourcePath: entry.filePath,
              articleId: entry.id,
            })
          }
          continue
        }

        if (target.id === entry.id) {
          errors.push({
            severity: "error",
            code: "SELF_REFERENCE",
            message: `Article "${entry.id}" cannot list itself as a ${kind}.`,
            sourcePath: entry.filePath,
            articleId: entry.id,
          })
        }

        if (entry.status === "published" && target.status !== "published") {
          errors.push({
            severity: "error",
            code: "PUBLISHED_REFERENCES_UNPUBLISHED",
            message: `Published article "${entry.id}" cannot reference ${target.status} article "${target.id}" as ${kind}.`,
            sourcePath: entry.filePath,
            articleId: entry.id,
          })
        }
      }
    }

    checkTargets(entry.prerequisites, "prerequisite")
    checkTargets(entry.related, "related")

    if (entry.status === "published") {
      for (const link of entry.internalLinks) {
        if (!link.startsWith("/docs")) continue
        const [pathname, hash] = link.split("#")
        const normalizedPath = pathname!.replace(/\/$/, "") || "/docs"
        if (normalizedPath === "/docs") continue
        const target = byRoute.get(normalizedPath)
        if (!target || target.status !== "published") {
          errors.push({
            severity: "error",
            code: "BROKEN_INTERNAL_LINK",
            message: `Broken or unpublished internal link "${link}".`,
            sourcePath: entry.filePath,
            articleId: entry.id,
          })
          continue
        }
        if (hash && !target.headings.some((h) => h.anchor === hash)) {
          errors.push({
            severity: "error",
            code: "MISSING_HEADING_ANCHOR",
            message: `Anchor "#${hash}" does not exist in "${target.route}".`,
            sourcePath: entry.filePath,
            articleId: entry.id,
          })
        }
      }
    }
  }

  // Directed Acyclic Graph cycle check strictly on prerequisite edges
  const visiting = new Set<string>()
  const visited = new Set<string>()

  const dfs = (nodeId: string, stack: string[]) => {
    if (visited.has(nodeId)) return
    visiting.add(nodeId)
    const node = byId.get(nodeId)
    if (node) {
      for (const prereqRef of node.prerequisites) {
        const target = byId.get(prereqRef) ?? byRoute.get(prereqRef)
        if (!target || target.id === nodeId) continue
        if (visiting.has(target.id)) {
          const cycleStart = stack.indexOf(target.id)
          const cyclePath = [
            ...stack.slice(Math.max(0, cycleStart)),
            target.id,
          ].join(" -> ")
          errors.push({
            severity: "error",
            code: "PREREQUISITE_CYCLE",
            message: `Circular prerequisite dependency detected: ${cyclePath}.`,
            sourcePath: node.filePath,
            articleId: node.id,
          })
        } else if (!visited.has(target.id)) {
          dfs(target.id, [...stack, target.id])
        }
      }
    }
    visiting.delete(nodeId)
    visited.add(nodeId)
  }

  for (const entry of params.entries) {
    if (!visited.has(entry.id)) {
      dfs(entry.id, [entry.id])
    }
  }

  return {
    ok: errors.length === 0,
    checkedArticles: params.entries.length,
    publishedArticles: published.length,
    draftOrHiddenArticles: params.entries.length - published.length,
    errors,
    warnings,
  }
}

/**
 * Deterministically ranks related published articles combining explicit
 * relationships, shared subject, shared tags, and prerequisite overlap.
 */
export function resolveRelatedArticles(
  current: KnowledgeArticleRecord,
  published: readonly KnowledgeArticleRecord[],
  limit = 4,
): KnowledgeArticleRecord[] {
  const byId = new Map(published.map((a) => [a.id, a]))
  const byRoute = new Map(published.map((a) => [a.route, a]))
  const scores = new Map<string, number>()

  for (const ref of current.related) {
    const target = byId.get(ref) ?? byRoute.get(ref)
    if (target && target.id !== current.id) {
      scores.set(target.id, (scores.get(target.id) ?? 0) + 100)
    }
  }

  const currentTags = new Set(current.tags.map((t) => t.toLowerCase()))
  const prereqSet = new Set(current.prerequisites)

  for (const candidate of published) {
    if (candidate.id === current.id) continue
    let s = scores.get(candidate.id) ?? 0
    if (candidate.subject === current.subject) s += 15
    if (candidate.chapter && candidate.chapter === current.chapter) s += 10
    if (prereqSet.has(candidate.id) || prereqSet.has(candidate.route)) s += 18
    for (const tag of candidate.tags) {
      if (currentTags.has(tag.toLowerCase())) s += 12
    }
    if (s > 0) scores.set(candidate.id, s)
  }

  return [...scores.entries()]
    .map(([id, score]) => ({ article: byId.get(id)!, score }))
    .sort(
      (a, b) =>
        b.score - a.score || a.article.title.localeCompare(b.article.title),
    )
    .slice(0, limit)
    .map((entry) => entry.article)
}
