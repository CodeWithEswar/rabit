import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { DocsArticle } from "@/components/docs/article"
import { docsOrigin } from "@/lib/docs/site"
import { docsSource, isPagePublished } from "@/lib/docs/source"

type Props = { params: Promise<{ slug: string[] }> }
export const dynamic = "force-static"

export function generateStaticParams() {
  return docsSource
    .getPages()
    .filter((page) => page.slugs.length > 0 && isPagePublished(page))
    .map((page) => ({ slug: page.slugs }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = docsSource.getPage((await params).slug)
  if (!page || !isPagePublished(page)) {
    return { title: "Documentation page not found", robots: { index: false } }
  }
  const { title, description, updated, tags } = page.data
  const url = docsOrigin ? new URL(page.url, docsOrigin).href : undefined
  return {
    title,
    description,
    alternates: url ? { canonical: url } : undefined,
    openGraph: {
      title,
      description,
      url,
      type: "article",
      modifiedTime: updated,
      tags,
    },
    twitter: { card: "summary", title, description },
  }
}

export default async function Page({ params }: Props) {
  const page = docsSource.getPage((await params).slug)
  if (!page || !isPagePublished(page)) notFound()
  return <DocsArticle page={page} />
}
