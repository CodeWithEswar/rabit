import {
  listAllAptitudeTopics,
  listPublishedAptitudeTopics,
} from "@rabit/aptitude-engine"
import { Collapsible, Stack } from "@rabit/ui"
import type { Metadata } from "next"
import { AptitudeShell } from "@/features/aptitude/components/aptitude-shell"
import { AptitudeTopicList } from "@/features/aptitude/components/aptitude-topic-list"

export const metadata: Metadata = {
  title: "Quantitative Aptitude — Non-Verbal | Rabit",
  description:
    "Mathematical aptitude topics under Non-Verbal including Time, Speed & Distance with interactive simulators and verified practice.",
}

export default function QuantitativeAptitudePage() {
  const published = listPublishedAptitudeTopics("non-verbal").filter(
    (t) => t.subcategory === "quantitative",
  )
  const planned = listAllAptitudeTopics("non-verbal").filter(
    (t) => t.subcategory === "quantitative" && !t.published,
  )

  return (
    <AptitudeShell
      title="Quantitative Aptitude"
      breadcrumb={[
        { label: "Aptitude", href: "/aptitude" },
        { label: "Non-Verbal", href: "/aptitude/non-verbal" },
        { label: "Quantitative Aptitude" },
      ]}
      mobileBackHref="/aptitude/non-verbal"
    >
      <Stack gap={20}>
        <header className="rabit-apt-page-intro">
          <h1>Quantitative Aptitude</h1>
          <p>
            Learn the mathematics behind rates, motion, and problem solving
            through lessons, simulators, and practice.
          </p>
        </header>
        {published.length > 0 && (
          <section aria-labelledby="apt-quant-published">
            <Stack gap={8}>
              <h2 id="apt-quant-published" className="rabit-apt-section-title">
                Available topics
              </h2>
              <AptitudeTopicList topics={published} />
            </Stack>
          </section>
        )}
        {planned.length > 0 && (
          <Collapsible label={`Upcoming topics (${planned.length})`}>
            <AptitudeTopicList topics={planned} />
          </Collapsible>
        )}
      </Stack>
    </AptitudeShell>
  )
}
