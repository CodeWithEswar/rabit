import {
  aptitudeCategories,
  listAllAptitudeTopics,
  listPublishedAptitudeTopics,
  type AptitudeCategory,
} from "@rabit/aptitude-engine"
import { Button, Collapsible, InsetPanel, Stack } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { AptitudeShell } from "@/features/aptitude/components/aptitude-shell"
import { AptitudeTopicList } from "@/features/aptitude/components/aptitude-topic-list"

type Props = { params: Promise<{ category: string }> }

export function generateStaticParams() {
  return aptitudeCategories.map((c) => ({ category: c.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params
  const def = aptitudeCategories.find((c) => c.slug === category)
  if (!def)
    return { title: "Aptitude Category Not Found", robots: { index: false } }
  return {
    title: `${def.title} — Aptitude | Rabit`,
    description: def.description,
  }
}

export default async function AptitudeCategoryPage({ params }: Props) {
  const { category } = await params
  const def = aptitudeCategories.find((c) => c.slug === category)
  if (!def) notFound()

  const catId = def.id as AptitudeCategory
  const publishedTopics = listPublishedAptitudeTopics(catId)
  const plannedTopics = listAllAptitudeTopics(catId).filter((t) => !t.published)

  return (
    <AptitudeShell
      title={`${def.title} Aptitude`}
      breadcrumb={[
        { label: "Aptitude", href: "/aptitude" },
        { label: def.title },
      ]}
    >
      <Stack gap={20}>
        <header className="rabit-apt-page-intro">
          <h1>{def.title}</h1>
          <p>{def.description}</p>
        </header>

        {def.subcategories && def.subcategories.length > 0 && (
          <section aria-labelledby="apt-category-tracks">
            <Stack gap={8}>
              <h2 id="apt-category-tracks" className="rabit-apt-section-title">
                Tracks
              </h2>
              <div className="rabit-apt-card-grid">
                {def.subcategories.map((sub) => (
                  <InsetPanel
                    key={sub.id}
                    className="rabit-apt-panel rabit-apt-category-card"
                  >
                    <h3>{sub.title}</h3>
                    <p className="rabit-apt-meta">{sub.description}</p>
                    <Button asChild size="sm" variant="secondary">
                      <Link href={`/aptitude/${def.slug}/${sub.slug}`}>
                        Open track <Icon name="arrow" size={16} />
                      </Link>
                    </Button>
                  </InsetPanel>
                ))}
              </div>
            </Stack>
          </section>
        )}

        {publishedTopics.length > 0 ? (
          <section aria-labelledby="apt-category-published">
            <Stack gap={8}>
              <h2
                id="apt-category-published"
                className="rabit-apt-section-title"
              >
                Available topics
              </h2>
              <AptitudeTopicList topics={publishedTopics} />
            </Stack>
          </section>
        ) : (
          <p className="rabit-apt-meta">{def.title} lessons are coming soon.</p>
        )}

        {plannedTopics.length > 0 && (
          <Collapsible label={`Upcoming topics (${plannedTopics.length})`}>
            <AptitudeTopicList topics={plannedTopics} />
          </Collapsible>
        )}
      </Stack>
    </AptitudeShell>
  )
}
