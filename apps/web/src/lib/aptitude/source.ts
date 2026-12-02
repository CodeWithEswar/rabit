import "server-only"

import {
  findAptitudeTopic,
  listPublishedLessonsForTopic,
} from "@rabit/aptitude-engine"
import { normalizeDifficulty } from "@rabit/content/knowledge"
import { loader } from "fumadocs-core/source"
import { toFumadocsSource } from "fumadocs-mdx/runtime/server"
import { aptitudeDocs, aptitudeMeta } from "../../../.source/server"
import type { DocumentLink } from "@/lib/docs/types"

export const aptitudeSource = loader({
  baseUrl: "/aptitude",
  source: toFumadocsSource(aptitudeDocs, aptitudeMeta),
})

export type AptitudePage = NonNullable<ReturnType<typeof aptitudeSource.getPage>>

export function isAptitudePagePublished(page: AptitudePage): boolean {
  return !page.data.status || page.data.status === "published"
}

export function resolveAptitudePageId(page: AptitudePage): string {
  if (page.data.id) return page.data.id
  const cleanSlug = page.slugs.join("/") || "index"
  return `aptitude.${cleanSlug.replace(/\//g, ".")}`
}

export const publishedAptitudePages = aptitudeSource
  .getPages()
  .filter(isAptitudePagePublished)

const pageByUrl = new Map(publishedAptitudePages.map((p) => [p.url, p]))
const pageById = new Map(
  publishedAptitudePages.map((p) => [resolveAptitudePageId(p), p]),
)

export const aptitudeSearchPages = publishedAptitudePages.map(
  ({ url, data }) => ({
    href: url,
    title: data.title,
    description: data.description,
  }),
)

function toDocumentLink(page: AptitudePage): DocumentLink {
  return {
    id: resolveAptitudePageId(page),
    href: page.url,
    label: page.data.title,
    description: page.data.description,
    difficulty: normalizeDifficulty(page.data.difficulty),
  }
}

export function aptitudeArticleNavigation(page: AptitudePage) {
  const orderedLessons = listPublishedLessonsForTopic("time-speed-distance")
  const idx = orderedLessons.findIndex((l) => l.href === page.url)

  const prevLesson = idx > 0 ? orderedLessons[idx - 1] : undefined
  const nextLesson =
    idx >= 0 && idx < orderedLessons.length - 1
      ? orderedLessons[idx + 1]
      : undefined

  const prevPage = prevLesson ? pageByUrl.get(prevLesson.href) : undefined
  const nextPage = nextLesson ? pageByUrl.get(nextLesson.href) : undefined

  const topic = findAptitudeTopic("time-speed-distance")

  const breadcrumbs: { label: string; href?: string }[] = [
    { label: "Aptitude", href: "/aptitude" },
    { label: "Non-Verbal", href: "/aptitude/non-verbal" },
    { label: "Quantitative Aptitude", href: "/aptitude/non-verbal/quantitative" },
    {
      label: topic?.title ?? "Time, Speed & Distance",
      href: "/aptitude/non-verbal/quantitative/time-speed-distance",
    },
  ]
  if (page.url !== "/aptitude/non-verbal/quantitative/time-speed-distance") {
    breadcrumbs.push({ label: page.data.title, href: page.url })
  }

  const prerequisites = [...new Set(page.data.prerequisites ?? [])].flatMap(
    (ref) => {
      const target = pageById.get(ref) ?? pageByUrl.get(ref)
      return target && target.url !== page.url ? [toDocumentLink(target)] : []
    },
  )

  const related = [...new Set(page.data.related ?? [])].flatMap((ref) => {
    const target = pageById.get(ref) ?? pageByUrl.get(ref)
    return target && target.url !== page.url ? [toDocumentLink(target)] : []
  })

  return {
    id: resolveAptitudePageId(page),
    lessonMeta: idx >= 0 ? orderedLessons[idx] : undefined,
    breadcrumbs,
    previous: prevPage
      ? toDocumentLink(prevPage)
      : prevLesson
        ? {
            id: prevLesson.articleKey,
            href: prevLesson.href,
            label: prevLesson.title,
            difficulty: normalizeDifficulty(prevLesson.difficulty),
          }
        : undefined,
    next: nextPage
      ? toDocumentLink(nextPage)
      : nextLesson
        ? {
            id: nextLesson.articleKey,
            href: nextLesson.href,
            label: nextLesson.title,
            difficulty: normalizeDifficulty(nextLesson.difficulty),
          }
        : undefined,
    prerequisites,
    related,
  }
}
