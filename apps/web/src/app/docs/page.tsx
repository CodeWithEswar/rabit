import type { Metadata } from "next"
import { KnowledgeLibrary } from "@/components/docs/knowledge-library"
import { EmptyState } from "@/components/feedback"
import { docsOrigin } from "@/lib/docs/site"
import { docsSubjects, publishedDocsPages } from "@/lib/docs/source"

const title = "Documentation · Knowledge Library"
const description =
  "Understand the fundamentals. Explore computer science, one concept at a time."
const url = docsOrigin ? new URL("/docs", docsOrigin).href : undefined

export const metadata: Metadata = {
  title,
  description,
  alternates: url ? { canonical: url } : undefined,
  openGraph: { title, description, url, type: "website" },
  twitter: { card: "summary", title, description },
}

export default function Page() {
  if (docsSubjects.length === 0) {
    return (
      <div className="docs-index">
        <EmptyState
          illustration="generic-empty"
          title="No documentation yet"
          description={
            process.env.NODE_ENV === "development"
              ? "Add an MDX article under apps/web/content/docs to publish the first guide."
              : "Rabit’s documentation will appear here when it is published."
          }
        />
      </div>
    )
  }

  const recentArticles = publishedDocsPages
    .filter((p) => Boolean(p.data.updated))
    .sort((a, b) => (b.data.updated ?? "").localeCompare(a.data.updated ?? ""))
    .slice(0, 4)
    .map((p) => ({
      title: p.data.title,
      href: p.url,
      subjectTitle: p.data.subject ?? p.slugs[0] ?? "Docs",
      updated: p.data.updated!,
    }))

  return (
    <KnowledgeLibrary
      subjects={docsSubjects}
      totalPublishedArticles={publishedDocsPages.length}
      recentArticles={recentArticles}
    />
  )
}
