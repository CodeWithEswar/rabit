import GithubSlugger from "github-slugger"
import type { ReadingTimeBreakdown } from "./schemas.ts"

/**
 * Deterministic heading slugger matching GitHub/Rehype heading anchors so
 * documentation outlines, sitemap links, and search deep-links never diverge.
 */
export function createHeadingAnchorGenerator() {
  const slugger = new GithubSlugger()
  return (headingTitle: string): string => {
    const clean = headingTitle
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[*_~]/g, "")
      .trim()
    return slugger.slug(clean)
  }
}

/**
 * Computes deterministic reading duration accounting for prose, code lines,
 * mathematical notation, and Mermaid diagrams. Labelled explicitly as an estimate.
 */
export function estimateDetailedReadingTime(
  rawMarkdown: string,
): ReadingTimeBreakdown {
  const body = rawMarkdown.replace(
    /^---\s*\r?\n[\s\S]*?\r?\n---\s*(?:\r?\n|$)/,
    "",
  )

  let codeLines = 0
  let diagrams = 0
  let inFence = false
  let fenceLang = ""
  const proseLines: string[] = []

  for (const line of body.replace(/\r\n/g, "\n").split("\n")) {
    if (!inFence && line.startsWith("```")) {
      inFence = true
      fenceLang = line.slice(3).trim().split(/\s+/)[0]?.toLowerCase() ?? ""
      continue
    }
    if (inFence) {
      if (line.trim() === "```") {
        if (fenceLang === "mermaid") diagrams += 1
        inFence = false
        fenceLang = ""
      } else if (fenceLang !== "mermaid" && line.trim().length > 0) {
        codeLines += 1
      }
      continue
    }
    proseLines.push(line)
  }

  const proseOnly = proseLines
    .join("\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/\$\$[\s\S]*?\$\$/g, " ")
    .replace(/\$[^$\n]+\$/g, " ")

  const proseWords =
    proseOnly.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0

  const blockMath = (body.match(/\$\$[\s\S]*?\$\$/g) ?? []).length
  const inlineMath = (
    body.replace(/\$\$[\s\S]*?\$\$/g, "").match(/\$[^$\n]+\$/g) ?? []
  ).length
  const mathExpressions = blockMath + inlineMath

  const rawMinutes =
    proseWords / 220 +
    codeLines / 40 +
    blockMath * 0.35 +
    inlineMath * 0.08 +
    diagrams * 0.45

  return {
    minutes: Math.max(1, Math.ceil(rawMinutes)),
    proseWords,
    codeLines,
    mathExpressions,
    diagrams,
    isEstimate: true,
  }
}
