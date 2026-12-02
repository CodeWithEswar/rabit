import { TSD_TOPIC_BASE_PATH, tsdLessons } from "@rabit/aptitude-engine"
import { Stack } from "@rabit/ui"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { AptitudeLessonArticleView } from "@/features/aptitude/components/aptitude-lesson-view"
import { AptitudeShell } from "@/features/aptitude/components/aptitude-shell"
import { FormulaLibraryView } from "@/features/aptitude/components/formula-explorer"
import { getAptitudePersonalSnapshot } from "@/features/aptitude/services/overview.server"
import { AptitudePracticeWorkspace } from "@/features/aptitude/practice/practice-workspace"
import { TimeSpeedDistanceLaboratory } from "@/features/aptitude/visualizations/motion-laboratory"
import { aptitudeSource, isAptitudePagePublished } from "@/lib/aptitude/source"
import { publicEnv } from "@/config/env"

type Props = {
  params: Promise<{ slug?: string[] }>
  searchParams: Promise<{ lesson?: string }>
}

const BASE_SLUGS = [
  "non-verbal",
  "quantitative",
  "time-speed-distance",
] as const
const TOPIC_TITLE = "Time, Speed & Distance"
const TOPIC_BREADCRUMBS = [
  { label: "Aptitude", href: "/aptitude" },
  { label: TOPIC_TITLE, href: TSD_TOPIC_BASE_PATH },
]

const PRACTICE_LESSONS = tsdLessons
  .filter((lesson) => lesson.id !== "tsd-introduction" && lesson.published)
  .map((lesson) => ({ value: lesson.id, label: lesson.title }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const tail = slug ?? []

  if (tail.length === 1 && tail[0] === "practice") {
    return {
      title: "Practice — Time, Speed & Distance | Rabit Aptitude",
      description:
        "Guided learning and timed assessment practice with exact rational & unit-aware grading.",
      robots: { index: false },
    }
  }
  if (tail.length === 1 && tail[0] === "formulas") {
    return {
      title: "Formula Reference — Time, Speed & Distance | Rabit Aptitude",
      description:
        "Searchable formula table, live solver, derivations, and conditions for Time, Speed & Distance.",
      alternates: {
        canonical: new URL(
          `${TSD_TOPIC_BASE_PATH}/formulas`,
          publicEnv.NEXT_PUBLIC_APP_URL,
        ).href,
      },
    }
  }
  if (tail.length === 1 && tail[0] === "visualize") {
    return {
      title: "Motion Laboratory — Time, Speed & Distance | Rabit Aptitude",
      description:
        "Interactive simulators for constant motion, relative speed, trains, boats, races, circular tracks, and motion charts.",
      alternates: {
        canonical: new URL(
          `${TSD_TOPIC_BASE_PATH}/visualize`,
          publicEnv.NEXT_PUBLIC_APP_URL,
        ).href,
      },
    }
  }

  const page = aptitudeSource.getPage([...BASE_SLUGS, ...tail])
  if (!page || !isAptitudePagePublished(page)) {
    return { title: "Lesson Not Found", robots: { index: false } }
  }
  const canonical = new URL(page.url, publicEnv.NEXT_PUBLIC_APP_URL).href
  return {
    title: `${page.data.title} — Time, Speed & Distance | Rabit`,
    description: page.data.description,
    alternates: { canonical },
    openGraph: {
      title: page.data.title,
      description: page.data.description,
      url: canonical,
      type: "article",
    },
  }
}

export default async function TimeSpeedDistanceRoutePage({
  params,
  searchParams,
}: Props) {
  const { slug } = await params
  const query = await searchParams
  const tail = slug ?? []

  if (tail.length === 1 && tail[0] === "formulas") {
    return (
      <AptitudeShell
        title="Time, Speed & Distance — Formula Reference"
        breadcrumb={[...TOPIC_BREADCRUMBS, { label: "Formulas" }]}
        mobileBackHref={TSD_TOPIC_BASE_PATH}
      >
        <div className="rabit-apt-article-shell">
          <Stack gap={16}>
            <header className="rabit-apt-page-intro">
              <h1>Time, Speed &amp; Distance Formulas</h1>
              <p>
                Find an equation, check when it applies, and try it with your
                own values.
              </p>
            </header>
            <FormulaLibraryView />
          </Stack>
        </div>
      </AptitudeShell>
    )
  }

  if (tail.length === 1 && tail[0] === "visualize") {
    return (
      <AptitudeShell
        title="Time, Speed & Distance — Motion Laboratory"
        breadcrumb={[...TOPIC_BREADCRUMBS, { label: "Visualize" }]}
        mobileBackHref={TSD_TOPIC_BASE_PATH}
      >
        <div className="rabit-apt-article-shell">
          <TimeSpeedDistanceLaboratory />
        </div>
      </AptitudeShell>
    )
  }

  if (tail.length === 1 && tail[0] === "practice") {
    return (
      <AptitudeShell
        title="Time, Speed & Distance — Practice"
        breadcrumb={[...TOPIC_BREADCRUMBS, { label: "Practice" }]}
        mobileBackHref={TSD_TOPIC_BASE_PATH}
      >
        <div className="rabit-apt-article-shell">
          <AptitudePracticeWorkspace
            key={query.lesson}
            topicTitle={TOPIC_TITLE}
            lessonOptions={PRACTICE_LESSONS}
            initialLessonId={query.lesson}
            endpoint="/api/aptitude/practice"
            historyKey="rabit.aptitude.practice-history.v1"
            guidedFields={[
              { id: "total-dist", label: "Total distance" },
              { id: "total-hours", label: "Total hours" },
            ]}
          />
        </div>
      </AptitudeShell>
    )
  }

  // Fumadocs lesson article resolution (Introduction at [] or specific lesson slug)
  const page = aptitudeSource.getPage([...BASE_SLUGS, ...tail])
  if (!page || !isAptitudePagePublished(page)) {
    notFound()
  }

  const personal =
    tail.length === 0 ? await getAptitudePersonalSnapshot() : undefined

  return (
    <AptitudeLessonArticleView
      page={page}
      progressByLessonKey={personal?.progressByLessonKey}
    />
  )
}
