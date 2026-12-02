import {
  listPublishedLessonsForTopic,
  TSD_TOPIC_BASE_PATH,
} from "@rabit/aptitude-engine"
import { ContentArticle } from "@rabit/content"
import { mdxComponents } from "@rabit/content/mdx"
import type { LearningProgressState } from "@rabit/workspace"
import { Stack } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import type { ComponentProps } from "react"
import { DocsPrimaryActions } from "@/components/docs/actions"
import { aptitudeMdxComponents } from "@/components/mdx/aptitude"
import { DocsArticleWorkspaceBar } from "@/features/workspace/components/docs-article-integration"
import {
  aptitudeArticleNavigation,
  type AptitudePage,
} from "@/lib/aptitude/source"
import { estimateReadingTime } from "@/lib/docs/source"
import { AptitudeLessonOutline } from "./aptitude-lesson-outline"
import { AptitudeShell } from "./aptitude-shell"

export async function AptitudeLessonArticleView({
  page,
  progressByLessonKey,
}: {
  page: AptitudePage
  progressByLessonKey?: ReadonlyMap<string, LearningProgressState>
}) {
  const Body = page.data.body
  const source = await page.data.getText("raw").catch(() => undefined)
  const readingTime = source ? estimateReadingTime(source) : undefined
  const nav = aptitudeArticleNavigation(page)
  const toc = page.data.toc.filter(({ depth }) => depth >= 2 && depth <= 4)
  const isOverviewIntro = page.url === TSD_TOPIC_BASE_PATH
  const lessons = listPublishedLessonsForTopic("time-speed-distance")

  function ArticleLink({ href, ...props }: ComponentProps<"a">) {
    if (href?.startsWith("/") && !href.startsWith("//")) {
      return <Link href={href} {...props} />
    }
    return <a href={href} {...props} />
  }

  return (
    <AptitudeShell
      title={page.data.title}
      breadcrumb={nav.breadcrumbs
        .filter(
          ({ href }) =>
            href !== "/aptitude/non-verbal" &&
            href !== "/aptitude/non-verbal/quantitative",
        )
        .map((crumb, index, crumbs) =>
          index === crumbs.length - 1 ? { label: crumb.label } : crumb,
        )}
      mobileBackHref={
        isOverviewIntro
          ? "/aptitude/non-verbal/quantitative"
          : TSD_TOPIC_BASE_PATH
      }
      workspaceHeaderDock={
        toc.length > 0 && (
          <AptitudeLessonOutline
            key={page.url}
            items={toc}
            source={source}
            placement="header"
          />
        )
      }
    >
      <div className="rabit-apt-article-shell rabit-apt-lesson-shell">
        <div
          className="docs-article"
          data-outline={toc.length > 0 || Boolean(source) || undefined}
          data-mobile-outline={toc.length > 0 || undefined}
        >
          <header className="docs-article-header">
            <p className="rabit-apt-meta">
              Lesson {String(nav.lessonMeta?.order ?? 1).padStart(2, "0")}
              {nav.lessonMeta && <> · {nav.lessonMeta.difficulty}</>}
              {(nav.lessonMeta?.estimatedMinutes ?? readingTime) && (
                <> · {nav.lessonMeta?.estimatedMinutes ?? readingTime} min</>
              )}
            </p>
            <h1 className="docs-article-title">{page.data.title}</h1>
            {page.data.description && (
              <p className="docs-description">{page.data.description}</p>
            )}
            <DocsPrimaryActions title={page.data.title} />
            <DocsArticleWorkspaceBar
              articleKey={nav.id}
              articleHref={page.url}
              subjectKey="aptitude"
              title={page.data.title}
            />
          </header>
          {(toc.length > 0 || source) && (
            <AptitudeLessonOutline
              key={page.url}
              items={toc}
              source={source}
              placement="article"
            />
          )}
          <div className="docs-reading">
            <ContentArticle className="docs-prose">
              <Body
                components={{
                  ...mdxComponents,
                  ...aptitudeMdxComponents,
                  a: ArticleLink,
                }}
              />
            </ContentArticle>

            {isOverviewIntro && (
              <section
                aria-label="Lesson curriculum"
                style={{ marginTop: "2rem" }}
              >
                <Stack gap={8}>
                  <h2 className="rabit-apt-section-title">Curriculum</h2>
                  <ol
                    className="rabit-apt-curriculum"
                    data-testid="apt-tsd-lesson-list"
                  >
                    {lessons.map((lesson) => {
                      const status =
                        progressByLessonKey?.get(lesson.articleKey) ??
                        "not_started"
                      return (
                        <li key={lesson.id}>
                          <Link
                            href={lesson.href}
                            className="rabit-apt-lesson-card"
                            aria-labelledby={`apt-curriculum-${lesson.id}`}
                          >
                            <span
                              className="rabit-apt-lesson-index"
                              aria-hidden="true"
                            >
                              {String(lesson.order).padStart(2, "0")}
                            </span>
                            <div className="rabit-apt-lesson-copy">
                              <strong id={`apt-curriculum-${lesson.id}`}>
                                {lesson.title}
                              </strong>
                              <p className="rabit-apt-meta rabit-apt-lesson-objective">
                                {lesson.objectives[0]}
                              </p>
                              <p className="rabit-apt-meta">
                                {lesson.difficulty} · {lesson.estimatedMinutes}{" "}
                                min
                                {status !== "not_started" &&
                                  (status === "completed"
                                    ? " · Completed"
                                    : " · In progress")}
                              </p>
                            </div>
                            <Icon name="arrow" size={16} />
                          </Link>
                        </li>
                      )
                    })}
                  </ol>
                </Stack>
              </section>
            )}

            {(nav.previous || nav.next) && (
              <nav
                aria-label="Lesson pagination"
                className="docs-adjacent"
                style={{ marginTop: "2rem" }}
              >
                {nav.previous ? (
                  <Link
                    href={nav.previous.href}
                    className="docs-adjacent-link"
                    data-direction="previous"
                  >
                    <span className="docs-adjacent-icon">
                      <Icon name="arrow-left" size={18} />
                    </span>
                    <span className="docs-adjacent-label">
                      <small>Previous</small>
                      <strong>{nav.previous.label}</strong>
                    </span>
                  </Link>
                ) : (
                  <span />
                )}
                {nav.next && (
                  <Link
                    href={nav.next.href}
                    className="docs-adjacent-link"
                    data-direction="next"
                  >
                    <span className="docs-adjacent-icon">
                      <Icon name="arrow" size={18} />
                    </span>
                    <span className="docs-adjacent-label">
                      <small>Next</small>
                      <strong>{nav.next.label}</strong>
                    </span>
                  </Link>
                )}
              </nav>
            )}
          </div>
        </div>
      </div>
    </AptitudeShell>
  )
}
