import {
  aptitudeCategories,
  listAllAptitudeTopics,
  listPublishedAptitudeTopics,
  TSD_TOPIC_BASE_PATH,
} from "@rabit/aptitude-engine"
import { Button, InsetPanel, Stack, Text } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import type { Metadata } from "next"
import Link from "next/link"
import { AptitudeLocalActivityPanel } from "@/features/aptitude/components/aptitude-local-activity"
import { AptitudeShell } from "@/features/aptitude/components/aptitude-shell"
import { AptitudeTopicList } from "@/features/aptitude/components/aptitude-topic-list"
import { getAptitudePersonalSnapshot } from "@/features/aptitude/services/overview.server"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Aptitude Learning Engine — Quantitative, Verbal & Reasoning",
  description:
    "Conceptual mathematical documentation, interactive motion simulators, verified formula libraries, and structured practice for Aptitude.",
}

export default async function AptitudeOverviewPage() {
  const personal = await getAptitudePersonalSnapshot()
  const publishedTopics = listPublishedAptitudeTopics()

  return (
    <AptitudeShell
      title="Aptitude Learning Engine"
      breadcrumb={[{ label: "Aptitude" }]}
    >
      <Stack gap={20}>
        <header className="rabit-apt-page-intro">
          <h1>Conceptual Mathematics &amp; Analytical Aptitude</h1>
          <p>
            Build problem-solving skills through lessons, interactive
            simulations, and guided practice.
          </p>
        </header>

        {/* Continue Learning & Personalized Recommendations (strictly from real records) */}
        <section id="continue-learning" aria-label="Continue learning">
          <InsetPanel className="rabit-apt-panel">
            <div className="rabit-apt-overview-continue">
              <Stack gap={4}>
                <h2 className="rabit-apt-section-title">Continue learning</h2>
                {personal.authenticated && personal.continueLesson ? (
                  <Text variant="small" style={{ margin: 0 }}>
                    Next in sequence:{" "}
                    <strong>
                      Lesson {personal.continueLesson.order}:{" "}
                      {personal.continueLesson.title}
                    </strong>
                    {personal.dueRevisionsCount > 0
                      ? ` · ${personal.dueRevisionsCount} due revision(s)`
                      : ""}
                  </Text>
                ) : personal.authenticated ? (
                  <Text
                    variant="small"
                    style={{ color: "var(--text-secondary)", margin: 0 }}
                  >
                    Start Time, Speed &amp; Distance to track your lesson
                    progress.
                  </Text>
                ) : (
                  <Text
                    variant="small"
                    style={{ color: "var(--text-secondary)", margin: 0 }}
                  >
                    Public lessons and simulators are open to everyone. Sign in
                    to sync completion, XP, and spaced revision.
                  </Text>
                )}
              </Stack>
              <div className="rabit-apt-lesson-actions">
                <Button asChild variant="primary" size="sm">
                  <Link
                    href={personal.continueLesson?.href ?? TSD_TOPIC_BASE_PATH}
                  >
                    <span>
                      {personal.continueLesson
                        ? "Resume lesson"
                        : "Start learning"}
                    </span>
                    <Icon name="arrow" size={16} />
                  </Link>
                </Button>
                <Button asChild variant="secondary" size="sm">
                  <Link href={`${TSD_TOPIC_BASE_PATH}/practice`}>Practice</Link>
                </Button>
                <Button asChild variant="secondary" size="sm">
                  <Link href="/learning/roadmaps/quantitative-time-speed-distance">
                    <span>View roadmap</span>
                  </Link>
                </Button>
              </div>
            </div>
          </InsetPanel>
        </section>

        {/* Categories */}
        <section aria-label="Aptitude categories">
          <Stack gap={8}>
            <h2 className="rabit-apt-section-title">Curriculum categories</h2>
            <div className="rabit-apt-card-grid">
              {aptitudeCategories.map((cat) => {
                const pubCount = listPublishedAptitudeTopics(cat.id).length
                const plannedCount = listAllAptitudeTopics(cat.id).filter(
                  (t) => !t.published,
                ).length
                return (
                  <InsetPanel
                    key={cat.id}
                    className="rabit-apt-panel rabit-apt-category-card"
                  >
                    <h3>{cat.title}</h3>
                    <p className="rabit-apt-meta">{cat.description}</p>
                    <p className="rabit-apt-meta">
                      {pubCount > 0 && `${pubCount} available · `}
                      {plannedCount} upcoming
                    </p>
                    <Button asChild variant="secondary" size="sm">
                      <Link
                        href={`/aptitude/${cat.slug}`}
                        aria-label={`Explore ${cat.title}`}
                      >
                        Explore <Icon name="arrow" size={16} />
                      </Link>
                    </Button>
                  </InsetPanel>
                )
              })}
            </div>
          </Stack>
        </section>

        {/* Published Topics */}
        <section aria-label="Published aptitude topics">
          <Stack gap={8}>
            <h2 className="rabit-apt-section-title">Available topics</h2>
            <AptitudeTopicList topics={publishedTopics} />
          </Stack>
        </section>

        <AptitudeLocalActivityPanel />
      </Stack>
    </AptitudeShell>
  )
}
