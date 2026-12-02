import { createHash } from "node:crypto"
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { buildKnowledgeGraph, validateKnowledgeCorpus } from "./graph.ts"
import {
  createHeadingAnchorGenerator,
  estimateDetailedReadingTime,
} from "./metrics.ts"
import {
  normalizeDifficulty,
  type ComplexitySummary,
  type KnowledgeArticleRecord,
  type KnowledgeCodeExample,
  type KnowledgeDiagram,
  type KnowledgeGraph,
  type KnowledgeHeading,
  type KnowledgeValidationReport,
  type PublicationStatus,
  type ReferenceEntry,
} from "./schemas.ts"
import { findTaxonomySubject } from "./taxonomy.ts"

export interface DiscoveredCorpus {
  generatedAt: string
  sourceVersion: string
  allEntries: readonly (KnowledgeArticleRecord & { rawFrontmatter: unknown })[]
  publishedArticles: readonly KnowledgeArticleRecord[]
  subjects: readonly {
    id: string
    slug: string
    title: string
    description: string
    href: string
    articleCount: number
    totalMinutes: number
    chapters: {
      id: string
      title: string
      href: string
      articleId: string
      description: string
    }[]
  }[]
  graph: KnowledgeGraph
  validation: KnowledgeValidationReport
}

function parseSimpleYamlScalar(rawVal: string): unknown {
  const trimmed = rawVal.trim()
  if (trimmed === "true") return true
  if (trimmed === "false") return false
  if (/^-?\d+$/.test(trimmed)) return Number(trimmed)
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    const inner = trimmed.slice(1, -1).trim()
    return inner
      ? inner
          .split(",")
          .map((part) => part.trim().replace(/^["']|["']$/g, ""))
          .filter(Boolean)
      : []
  }
  return trimmed.replace(/^["']|["']$/g, "")
}

/**
 * Supports scalar keys, inline arrays, multi-line YAML lists, and nested
 * shallow objects (`complexity`, `references`) reliably without third-party parsers.
 */
export function parseMdxFrontmatter(raw: string): {
  attributes: Record<string, unknown>
  body: string
} {
  const normalized = raw.replace(/\r\n/g, "\n")
  if (!normalized.startsWith("---\n")) {
    return { attributes: {}, body: normalized }
  }
  const endIdx = normalized.indexOf("\n---\n", 4)
  if (endIdx === -1) {
    return { attributes: {}, body: normalized }
  }

  const lines = normalized.slice(4, endIdx).split("\n")
  const body = normalized.slice(endIdx + 5).trim()
  const attributes: Record<string, unknown> = {}

  let activeKey: string | null = null
  let activeObjList: Record<string, unknown>[] | null = null
  let activeMap: Record<string, unknown> | null = null

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith("#")) continue

    // Indented block continuation
    if (/^\s+/.test(line) && activeKey) {
      const trimmed = line.trim()
      if (trimmed.startsWith("- ")) {
        const itemBody = trimmed.slice(2).trim()
        const colonIdx = itemBody.indexOf(":")
        if (colonIdx > 0 && !itemBody.startsWith("http")) {
          // Object list entry (`references: - title: ...`)
          if (!activeObjList) {
            activeObjList = []
            attributes[activeKey] = activeObjList
          }
          const obj: Record<string, unknown> = {}
          const k = itemBody.slice(0, colonIdx).trim()
          const v = itemBody.slice(colonIdx + 1).trim()
          obj[k] = parseSimpleYamlScalar(v)
          activeObjList.push(obj)
        } else {
          const existing = Array.isArray(attributes[activeKey])
            ? (attributes[activeKey] as unknown[])
            : []
          existing.push(parseSimpleYamlScalar(itemBody))
          attributes[activeKey] = existing
        }
      } else {
        const colonIdx = trimmed.indexOf(":")
        if (colonIdx > 0) {
          const k = trimmed.slice(0, colonIdx).trim()
          const v = trimmed.slice(colonIdx + 1).trim()
          if (activeObjList && activeObjList.length > 0) {
            activeObjList[activeObjList.length - 1]![k] =
              parseSimpleYamlScalar(v)
          } else {
            if (!activeMap) {
              activeMap = {}
              attributes[activeKey] = activeMap
            }
            activeMap[k] = parseSimpleYamlScalar(v)
          }
        }
      }
      continue
    }

    activeObjList = null
    activeMap = null
    const colon = line.indexOf(":")
    if (colon <= 0) {
      activeKey = null
      continue
    }
    const key = line.slice(0, colon).trim()
    const rawVal = line.slice(colon + 1).trim()
    activeKey = key
    if (rawVal.length > 0) {
      attributes[key] = parseSimpleYamlScalar(rawVal)
    }
  }

  return { attributes, body }
}

function extractBodyStructures(
  body: string,
  articleSlug: string,
): {
  headings: KnowledgeHeading[]
  codeExamples: KnowledgeCodeExample[]
  diagrams: KnowledgeDiagram[]
  internalLinks: string[]
} {
  const headings: KnowledgeHeading[] = []
  const codeExamples: KnowledgeCodeExample[] = []
  const diagrams: KnowledgeDiagram[] = []
  const internalLinks: string[] = []
  const anchorOf = createHeadingAnchorGenerator()

  const lines = body.split("\n")
  let currentSection: string | null = null
  let inFence = false
  let fenceLang = ""
  let fenceMeta = ""
  let fenceLines: string[] = []
  let fenceIdx = 0
  let diagramIdx = 0

  for (const line of lines) {
    if (!inFence && line.startsWith("```")) {
      inFence = true
      const spec = line.slice(3).trim()
      const spaceIdx = spec.indexOf(" ")
      fenceLang = (
        spaceIdx === -1 ? spec : spec.slice(0, spaceIdx)
      ).toLowerCase()
      fenceMeta = spaceIdx === -1 ? "" : spec.slice(spaceIdx + 1)
      fenceLines = []
      continue
    }

    if (inFence) {
      if (line.trim() === "```") {
        const source = fenceLines.join("\n")
        if (fenceLang === "mermaid") {
          diagramIdx += 1
          const titleMatch = /title=["']([^"']+)["']/.exec(fenceMeta)
          diagrams.push({
            id: `${articleSlug}#diagram-${diagramIdx}`,
            title: titleMatch?.[1] ?? null,
            diagramType: "mermaid",
            source,
            section: currentSection,
          })
        } else if (fenceLang) {
          fenceIdx += 1
          const fileMatch = /filename=["']([^"']+)["']/.exec(fenceMeta)
          codeExamples.push({
            id: `${articleSlug}#code-${fenceIdx}`,
            language: fenceLang,
            filename: fileMatch?.[1] ?? null,
            code: source,
            section: currentSection,
          })
        }
        inFence = false
        fenceLang = ""
        fenceMeta = ""
        fenceLines = []
      } else {
        fenceLines.push(line)
      }
      continue
    }

    const headingMatch = /^(#{2,4})\s+(.+)$/.exec(line)
    if (headingMatch) {
      const headingTitle = headingMatch[2]!.trim()
      currentSection = headingTitle
      headings.push({
        level: headingMatch[1]!.length,
        title: headingTitle,
        anchor: anchorOf(headingTitle),
      })
    }

    const linkRegex = /\[[^\]]+\]\((\/docs[^)\s]*)\)/g
    let match: RegExpExecArray | null
    while ((match = linkRegex.exec(line)) !== null) {
      internalLinks.push(match[1]!)
    }
  }

  // Extract inline <CodeGroup examples={[...]} /> TypeScript/JavaScript/JSON entries for validation
  const codeGroupRegex = /<CodeGroup[\s\S]*?\/>/g
  let groupMatch: RegExpExecArray | null
  while ((groupMatch = codeGroupRegex.exec(body)) !== null) {
    const block = groupMatch[0]
    const entryRegex =
      /language:\s*["']([^"']+)["'][\s\S]*?(?:filename:\s*["']([^"']+)["'][\s\S]*?)?code:\s*(?:`([\s\S]*?)`|"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/g
    let entry: RegExpExecArray | null
    while ((entry = entryRegex.exec(block)) !== null) {
      const rawQuoted = entry[4] ?? entry[5]
      const code =
        entry[3] ??
        (rawQuoted !== undefined
          ? rawQuoted
              .replace(/\\n/g, "\n")
              .replace(/\\t/g, "\t")
              .replace(/\\"/g, '"')
              .replace(/\\'/g, "'")
              .replace(/\\\\/g, "\\")
          : "")
      if (!code.trim()) continue
      fenceIdx += 1
      codeExamples.push({
        id: `${articleSlug}#code-${fenceIdx}`,
        language: entry[1]!.toLowerCase(),
        filename: entry[2] ?? null,
        code,
        section: currentSection,
      })
    }
  }

  return { headings, codeExamples, diagrams, internalLinks }
}

function collectMdxFiles(dir: string): string[] {
  const results: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry)
    const stat = statSync(full)
    if (stat.isDirectory()) {
      results.push(...collectMdxFiles(full))
    } else if (entry.endsWith(".mdx") || entry.endsWith(".md")) {
      results.push(full)
    }
  }
  return results.sort()
}

export function discoverDocsCorpus(contentDocsDir: string): DiscoveredCorpus {
  const resolvedRoot = path.resolve(contentDocsDir)
  if (!existsSync(resolvedRoot)) {
    const emptyGraph: KnowledgeGraph = {
      generatedAt: new Date().toISOString(),
      nodes: [],
      edges: [],
    }
    return {
      generatedAt: emptyGraph.generatedAt,
      sourceVersion: "empty",
      allEntries: [],
      publishedArticles: [],
      subjects: [],
      graph: emptyGraph,
      validation: {
        ok: true,
        checkedArticles: 0,
        publishedArticles: 0,
        draftOrHiddenArticles: 0,
        errors: [],
        warnings: [],
      },
    }
  }

  const rootMetaPath = path.join(resolvedRoot, "meta.json")
  const rootMeta = existsSync(rootMetaPath)
    ? (JSON.parse(readFileSync(rootMetaPath, "utf8")) as {
        pages?: string[]
      })
    : {}

  const discoveredDirs = readdirSync(resolvedRoot).filter((entry: string) =>
    statSync(path.join(resolvedRoot, entry)).isDirectory(),
  )
  const subjectIds = [
    ...(rootMeta.pages?.filter((entry: string) =>
      discoveredDirs.includes(entry),
    ) ?? []),
    ...discoveredDirs.filter(
      (entry: string) => !rootMeta.pages?.includes(entry),
    ),
  ]

  const allEntries: (KnowledgeArticleRecord & { rawFrontmatter: unknown })[] =
    []
  const subjectMetaMap = new Map<
    string,
    { title: string; description: string }
  >()

  for (const subjectId of subjectIds) {
    const subjectDir = path.join(resolvedRoot, subjectId)
    const metaPath = path.join(subjectDir, "meta.json")
    const subjectMeta = existsSync(metaPath)
      ? (JSON.parse(readFileSync(metaPath, "utf8")) as {
          title?: string
          description?: string
        })
      : {}
    const tax = findTaxonomySubject(subjectId)
    const subjectTitle = subjectMeta.title ?? tax?.title ?? subjectId
    const subjectDescription = subjectMeta.description ?? tax?.description ?? ""
    subjectMetaMap.set(subjectId, {
      title: subjectTitle,
      description: subjectDescription,
    })

    const files = collectMdxFiles(subjectDir)
    for (let idx = 0; idx < files.length; idx += 1) {
      const file = files[idx]!
      const rel = path
        .relative(resolvedRoot, file)
        .replace(/\\/g, "/")
        .replace(/\.(mdx|md)$/, "")
      const slug = rel.endsWith("/index") ? rel.slice(0, -"/index".length) : rel
      const rawMdx = readFileSync(file, "utf8")
      const { attributes, body } = parseMdxFrontmatter(rawMdx)
      const revision = createHash("sha256")
        .update(rawMdx)
        .digest("hex")
        .slice(0, 12)

      const parts = slug.split("/")
      const derivedChapter = parts.length >= 2 ? parts[1]! : null
      const chapterSlug =
        typeof attributes.chapter === "string"
          ? attributes.chapter
          : derivedChapter

      const fallbackId = `docs.${slug.replace(/\//g, ".")}`
      const stableId =
        typeof attributes.id === "string" ? attributes.id : fallbackId
      const status =
        attributes.status === "draft" ||
        attributes.status === "in_review" ||
        attributes.status === "published" ||
        attributes.status === "archived"
          ? (attributes.status as PublicationStatus)
          : "published"

      const readingTime = estimateDetailedReadingTime(rawMdx)
      const { headings, codeExamples, diagrams, internalLinks } =
        extractBodyStructures(body, slug)

      const authors = Array.isArray(attributes.authors)
        ? attributes.authors.filter((a): a is string => typeof a === "string")
        : typeof attributes.author === "string"
          ? [attributes.author]
          : []

      allEntries.push({
        id: stableId,
        slug,
        route: `/docs/${slug}`,
        filePath: path
          .relative(path.resolve(resolvedRoot, ".."), file)
          .replace(/\\/g, "/"),
        subject:
          typeof attributes.subject === "string"
            ? attributes.subject
            : subjectId,
        subjectTitle,
        chapter: chapterSlug,
        chapterTitle: chapterSlug
          ? chapterSlug
              .split("-")
              .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
              .join(" ")
          : null,
        order:
          typeof attributes.order === "number"
            ? attributes.order
            : (idx + 1) * 10,
        status,
        title: typeof attributes.title === "string" ? attributes.title : slug,
        description:
          typeof attributes.description === "string"
            ? attributes.description
            : "",
        difficulty: normalizeDifficulty(
          typeof attributes.difficulty === "string"
            ? (attributes.difficulty as
                "Beginner" | "Intermediate" | "Advanced")
            : null,
        ),
        tags: Array.isArray(attributes.tags)
          ? attributes.tags.filter((t): t is string => typeof t === "string")
          : [],
        prerequisites: Array.isArray(attributes.prerequisites)
          ? attributes.prerequisites.filter(
              (p): p is string => typeof p === "string",
            )
          : [],
        related: Array.isArray(attributes.related)
          ? attributes.related.filter((r): r is string => typeof r === "string")
          : [],
        objectives: Array.isArray(attributes.objectives)
          ? attributes.objectives.filter(
              (o): o is string => typeof o === "string",
            )
          : [],
        complexity:
          attributes.complexity && typeof attributes.complexity === "object"
            ? (attributes.complexity as ComplexitySummary)
            : null,
        references: Array.isArray(attributes.references)
          ? (attributes.references as ReferenceEntry[])
          : [],
        authors,
        updated:
          typeof attributes.updated === "string" ? attributes.updated : null,
        reviewedAt:
          typeof attributes.reviewedAt === "string"
            ? attributes.reviewedAt
            : null,
        readingTime,
        headings,
        internalLinks,
        codeExamples,
        diagrams,
        bodyMarkdown: body,
        revision,
        rawFrontmatter: attributes,
      })
    }
  }

  const publishedArticles: KnowledgeArticleRecord[] = allEntries
    .filter((entry) => entry.status === "published")
    .map((entry) => {
      const copy = { ...entry } as Record<string, unknown>
      delete copy.rawFrontmatter
      return copy as unknown as KnowledgeArticleRecord
    })

  const subjects = subjectIds
    .map((subjectId) => {
      const subjectArticles = publishedArticles
        .filter((a) => a.subject === subjectId)
        .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))
      const meta = subjectMetaMap.get(subjectId)!
      return {
        id: subjectId,
        slug: subjectId,
        title: meta.title,
        description: meta.description,
        href: `/docs/${subjectId}`,
        articleCount: subjectArticles.length,
        totalMinutes: subjectArticles.reduce(
          (acc, item) => acc + item.readingTime.minutes,
          0,
        ),
        chapters: subjectArticles.map((article) => ({
          id: article.id,
          title: article.title,
          href: article.route,
          articleId: article.slug,
          description: article.description,
        })),
      }
    })
    .filter((subject) => subject.articleCount > 0)

  const validation = validateKnowledgeCorpus({ entries: allEntries })
  const graph = buildKnowledgeGraph(publishedArticles)

  return {
    generatedAt: new Date().toISOString(),
    sourceVersion: `knowledge-${publishedArticles.length}`,
    allEntries,
    publishedArticles,
    subjects,
    graph,
    validation,
  }
}
