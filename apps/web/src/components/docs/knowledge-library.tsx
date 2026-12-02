"use client"

import {
  csSubjectTaxonomy,
  knowledgeDomains,
  type KnowledgeDomainId,
} from "@rabit/content/knowledge"
import { Badge, BevelFrame } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import { useMemo, useState } from "react"
import { RabitIllustration } from "@/components/illustrations"
import { NavigationSearch } from "@/components/navigation-search"
import type { DocsSubject } from "@/lib/docs/types"

export function KnowledgeLibrary({
  subjects,
  totalPublishedArticles,
  recentArticles,
}: {
  subjects: readonly DocsSubject[]
  totalPublishedArticles: number
  recentArticles: readonly {
    title: string
    href: string
    subjectTitle: string
    updated: string
  }[]
}) {
  const [selectedDomain, setSelectedDomain] = useState<
    "all" | KnowledgeDomainId
  >("all")

  const activeDomains = useMemo(() => {
    const present = new Set(
      subjects
        .map((s) => s.domain)
        .filter((d): d is KnowledgeDomainId => Boolean(d)),
    )
    return Object.values(knowledgeDomains)
      .filter((d) => present.has(d.id))
      .sort((a, b) => a.order - b.order)
  }, [subjects])

  const filteredSubjects = useMemo(() => {
    if (selectedDomain === "all") return subjects
    return subjects.filter((s) => s.domain === selectedDomain)
  }, [subjects, selectedDomain])

  const publishedSlugs = useMemo(
    () => new Set(subjects.map((s) => s.slug ?? s.id)),
    [subjects],
  )
  const plannedTaxonomy = useMemo(
    () =>
      csSubjectTaxonomy.filter(
        (entry) =>
          entry.domain !== "documentation" && !publishedSlugs.has(entry.slug),
      ),
    [publishedSlugs],
  )

  return (
    <div className="docs-index">
      <header className="docs-index-header docs-library-hero">
        <div className="docs-library-dots" aria-hidden="true" />
        <div className="docs-library-hero-copy">
          <span className="docs-library-eyebrow">The Knowledge Library</span>
          <h1>Understand the fundamentals.</h1>
          <p className="docs-library-subtitle">
            Explore computer science, one concept at a time.
          </p>
          <p className="docs-library-stats">
            {subjects.length} published{" "}
            {subjects.length === 1 ? "subject" : "subjects"} ·{" "}
            {totalPublishedArticles} reviewed{" "}
            {totalPublishedArticles === 1 ? "article" : "articles"}
          </p>
          <div className="docs-library-search-row">
            <NavigationSearch
              documentation
              showLabel
              label="Find a subject or concept..."
              groups={[]}
              className="docs-library-search-btn"
            />
          </div>
        </div>
        <RabitIllustration name="documentation" size="sm" decorative />
      </header>

      {activeDomains.length > 1 && (
        <div
          className="docs-library-domains"
          role="tablist"
          aria-label="Filter subjects by domain"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedDomain === "all"}
            className="docs-domain-tab"
            data-active={selectedDomain === "all" || undefined}
            onClick={() => setSelectedDomain("all")}
          >
            All domains
          </button>
          {activeDomains.map((domain) => (
            <button
              key={domain.id}
              type="button"
              role="tab"
              aria-selected={selectedDomain === domain.id}
              className="docs-domain-tab"
              data-active={selectedDomain === domain.id || undefined}
              onClick={() => setSelectedDomain(domain.id)}
            >
              {domain.title}
            </button>
          ))}
        </div>
      )}

      <section className="docs-subject-list" aria-labelledby="docs-subjects">
        <h2 id="docs-subjects">Subjects</h2>
        <ul className="docs-library-grid">
          {filteredSubjects.map(
            ({ id, title, description, count, href, icon }) => (
              <li key={id} className="docs-library-card-item">
                <BevelFrame depth="subtle" className="docs-library-card">
                  <Link href={href} className="docs-library-card-link">
                    <span className="docs-subject-icon">
                      <Icon name={icon ?? "book"} size={20} />
                    </span>
                    <span className="docs-subject-summary">
                      <strong>{title}</strong>
                      {description && <span>{description}</span>}
                    </span>
                    <span className="docs-subject-meta-row">
                      <span className="docs-subject-count">
                        {count} {count === 1 ? "article" : "articles"}
                      </span>
                      <Icon name="arrow" size={16} />
                    </span>
                  </Link>
                </BevelFrame>
              </li>
            ),
          )}
        </ul>
      </section>

      {recentArticles.length > 0 && (
        <section
          className="docs-recent-section"
          aria-labelledby="docs-recent-heading"
        >
          <h2 id="docs-recent-heading">Recently updated</h2>
          <ul className="docs-recent-list">
            {recentArticles.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="docs-recent-link">
                  <span>
                    <strong>{item.title}</strong>
                    <small>{item.subjectTitle}</small>
                  </span>
                  <time dateTime={item.updated}>
                    {new Intl.DateTimeFormat("en", {
                      dateStyle: "medium",
                      timeZone: "UTC",
                    }).format(new Date(item.updated))}
                  </time>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {plannedTaxonomy.length > 0 && (
        <BevelFrame depth="subtle" className="docs-taxonomy-roadmap-frame">
          <details className="docs-taxonomy-roadmap">
            <summary>
              <span className="docs-taxonomy-art-wrap" aria-hidden="true">
                <RabitIllustration
                  name="under-development"
                  size="sm"
                  decorative
                  className="docs-taxonomy-art"
                />
              </span>
              <span className="docs-taxonomy-summary-copy">
                <span className="docs-taxonomy-title-row">
                  <strong>Expandable CS Curriculum</strong>
                  <Badge>In progress</Badge>
                </span>
                <span className="docs-taxonomy-subtitle">
                  {plannedTaxonomy.length} planned{" "}
                  {plannedTaxonomy.length === 1 ? "subject" : "subjects"} ·
                  Publishing after editorial review
                </span>
              </span>
              <span className="docs-taxonomy-toggle" aria-hidden="true">
                <Icon name="chevron" size={16} />
              </span>
            </summary>
            <div className="docs-taxonomy-body">
              <p className="docs-taxonomy-note">
                Only subjects containing reviewed, published material appear
                above. The core taxonomy is structured to expand across the
                following computer science domains as articles complete review:
              </p>
              <ul className="docs-taxonomy-planned-grid">
                {plannedTaxonomy.map((entry) => (
                  <li key={entry.id}>
                    <strong>{entry.title}</strong>
                    <span>{entry.description}</span>
                  </li>
                ))}
              </ul>
            </div>
          </details>
        </BevelFrame>
      )}
    </div>
  )
}
