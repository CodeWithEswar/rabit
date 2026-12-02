import { existsSync } from "node:fs"
import path from "node:path"
import { ContentArticle } from "@rabit/content"
import { discoverDocsCorpus } from "@rabit/content/knowledge-node"
import { mdxComponents } from "@rabit/content/mdx"
import { notFound } from "next/navigation"
import { showcaseDocs } from "../../../../.source/server"
import { ContentWorkspace, type KnowledgeDiagnostics } from "./workspace"
import "@rabit/content/styles.css"
import "katex/dist/katex.min.css"
import "./workspace.css"

function resolveDocsDirectory(): string {
  const candidates = [
    path.resolve(process.cwd(), "content/docs"),
    path.resolve(process.cwd(), "apps/web/content/docs"),
  ]
  return candidates.find((dir) => existsSync(dir)) ?? candidates[0]!
}

export function ContentPreview() {
  const showcase = showcaseDocs.find(
    (document) => document.info.path === "showcase.mdx",
  )
  if (!showcase) notFound()
  const Body = showcase.body

  const corpus = discoverDocsCorpus(resolveDocsDirectory())
  const knowledge: KnowledgeDiagnostics = {
    sourceVersion: corpus.sourceVersion,
    totalFiles: corpus.allEntries.length,
    publishedCount: corpus.publishedArticles.length,
    draftCount: corpus.allEntries.filter((e) => e.status === "draft").length,
    subjectCount: corpus.subjects.length,
    graphNodes: corpus.graph.nodes.length,
    graphEdges: corpus.graph.edges.length,
    valid: corpus.validation.ok,
    errors: corpus.validation.errors.map((issue) => ({
      code: issue.code,
      message: issue.message,
      articleId: issue.articleId,
    })),
    warnings: corpus.validation.warnings.map((issue) => ({
      code: issue.code,
      message: issue.message,
      articleId: issue.articleId,
    })),
    articles: corpus.allEntries.map((entry) => ({
      id: entry.id,
      title: entry.title,
      href: entry.route,
      status: entry.status,
      subject: entry.subject,
      difficulty: entry.difficulty ?? undefined,
      minutes: entry.readingTime.minutes,
      prerequisites: [...entry.prerequisites],
    })),
  }

  return (
    <ContentWorkspace
      knowledge={knowledge}
      showcase={
        <ContentArticle>
          <Body components={mdxComponents} />
        </ContentArticle>
      }
    />
  )
}
