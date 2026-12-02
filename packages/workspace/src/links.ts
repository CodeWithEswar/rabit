export interface ParsedKnowledgeRef {
  raw: string
  targetType: "note" | "article" | "discussion"
  targetKey: string
  displayLabel: string
}

const FENCE_RE = /```[\s\S]*?```|`[^`\n]+`/g
const WIKI_LINK_RE = /\[\[([^\]\n|]+?)(?:\|([^\]\n]+?))?\]\]/g
const INTERNAL_MD_LINK_RE = /\[([^\]\n]+)\]\((\/(?:docs|workspace)\/[^\s)]+)\)/g

/** Extract explicit knowledge references (`[[note:uuid|Title]]`, `[[Title]]`, `(/docs/...)`) ignoring fenced code. */
export function extractKnowledgeReferences(
  markdown: string,
): ParsedKnowledgeRef[] {
  const cleaned = markdown.replace(FENCE_RE, " ")
  const results: ParsedKnowledgeRef[] = []
  const seen = new Set<string>()

  for (const match of cleaned.matchAll(WIKI_LINK_RE)) {
    const targetRaw = (match[1] ?? "").trim()
    const alias = (match[2] ?? "").trim()
    if (!targetRaw || targetRaw.length > 180) continue

    let targetType: ParsedKnowledgeRef["targetType"] = "note"
    let targetKey = targetRaw

    if (targetRaw.startsWith("note:")) {
      targetType = "note"
      targetKey = targetRaw.slice(5).trim()
    } else if (targetRaw.startsWith("article:")) {
      targetType = "article"
      targetKey = targetRaw.slice(8).trim()
    } else if (targetRaw.startsWith("/docs/")) {
      targetType = "article"
      targetKey = targetRaw
    }

    if (!targetKey) continue
    const dedupeKey = `${targetType}:${targetKey.toLowerCase()}`
    if (seen.has(dedupeKey)) continue
    seen.add(dedupeKey)
    results.push({
      raw: match[0],
      targetType,
      targetKey,
      displayLabel: alias || targetKey,
    })
  }

  for (const match of cleaned.matchAll(INTERNAL_MD_LINK_RE)) {
    const label = (match[1] ?? "").trim()
    const href = (match[2] ?? "").trim()
    if (href.startsWith("/docs/")) {
      const dedupeKey = `article:${href.toLowerCase()}`
      if (!seen.has(dedupeKey)) {
        seen.add(dedupeKey)
        results.push({
          raw: match[0],
          targetType: "article",
          targetKey: href,
          displayLabel: label || href,
        })
      }
    } else if (href.startsWith("/workspace/notes/")) {
      const noteId = href.slice("/workspace/notes/".length).split(/[?#]/)[0]
      if (noteId) {
        const dedupeKey = `note:${noteId.toLowerCase()}`
        if (!seen.has(dedupeKey)) {
          seen.add(dedupeKey)
          results.push({
            raw: match[0],
            targetType: "note",
            targetKey: noteId,
            displayLabel: label || noteId,
          })
        }
      }
    }
  }

  return results
}

export function sanitizeExportFilename(title: string, ext: "md" | "txt"): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
  return `${slug || "rabit-note"}.${ext}`
}

export function formatNoteForExport(options: {
  title: string
  bodyMarkdown: string
  tags?: readonly string[]
  format: "md" | "txt"
}): { filename: string; mimeType: string; content: string } {
  const filename = sanitizeExportFilename(options.title, options.format)
  if (options.format === "md") {
    const tagLine =
      options.tags && options.tags.length > 0
        ? `Tags: ${options.tags.map((t) => `#${t}`).join(" ")}\n\n`
        : ""
    const hasHeading = options.bodyMarkdown.trimStart().startsWith("#")
    const content = hasHeading
      ? `${tagLine}${options.bodyMarkdown}`
      : `# ${options.title}\n\n${tagLine}${options.bodyMarkdown}`
    return {
      filename,
      mimeType: "text/markdown;charset=utf-8",
      content,
    }
  }

  const plain = options.bodyMarkdown
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/`{1,3}([^`]*)`{1,3}/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)")
  return {
    filename,
    mimeType: "text/plain;charset=utf-8",
    content: `${options.title}\n${"=".repeat(Math.min(60, options.title.length))}\n\n${plain}`,
  }
}

export function computeWordAndCharCount(markdown: string): {
  words: number
  characters: number
} {
  const trimmed = markdown.trim()
  return {
    words: trimmed ? trimmed.split(/\s+/).length : 0,
    characters: markdown.length,
  }
}

export function extractMarkdownExcerpt(markdown: string, maxLength = 160): string {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, id, label) => label || id)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`>#~]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  if (plain.length <= maxLength) return plain
  return `${plain.slice(0, maxLength - 1).trimEnd()}…`
}
