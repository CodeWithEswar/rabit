import { ContentArticle } from "@rabit/content"
import { mdxComponents } from "@rabit/content/mdx"
import { createDefaultAlgorithmRegistry } from "@rabit/algorithm-engine"
import { Badge } from "@rabit/ui"
import { algorithmMdxComponents } from "@/components/mdx/algorithms"
import { Icon } from "@rabit/ui/icons"
import Link from "next/link"
import type { ComponentProps, ReactNode } from "react"
import {
  articleNavigation,
  estimateReadingTime,
  resolvePageId,
  type DocsPage,
} from "@/lib/docs/source"
import { docsOrigin, repositoryActions } from "@/lib/docs/site"
import type { DocumentLink } from "@/lib/docs/types"
import { DocsArticleWorkspaceBar } from "@/features/workspace/components/docs-article-integration"
import { CopyMarkdown, DocsPrimaryActions } from "./actions"
import { KnowledgeConnections } from "./knowledge-connections"
import { DocsBreadcrumbs } from "./navigation"
import { DocsOutline } from "./outline"

type ArticleExtensions = {
  actions?: ReactNode
  feedback?: ReactNode
  discussion?: ReactNode
}

function AdjacentLink({
  article,
  direction,
}: {
  article: DocumentLink
  direction: "Previous" | "Next"
}) {
  return (
    <Link
      href={article.href}
      className="docs-adjacent-link"
      data-direction={direction.toLowerCase()}
    >
      <span className="docs-adjacent-icon">
        <Icon name="arrow" size={18} />
      </span>
      <span className="docs-adjacent-label">
        <small>{direction}</small>
        <strong>{article.label}</strong>
      </span>
    </Link>
  )
}

export async function DocsArticle({
  page,
  extensions,
}: {
  page: DocsPage
  extensions?: ArticleExtensions
}) {
  const Body = page.data.body
  const source = await page.data.getText("raw").catch(() => undefined)
  const readingTime = source ? estimateReadingTime(source) : undefined
  const {
    breadcrumbs,
    subject,
    previous,
    next,
    prerequisites,
    related,
    recommendedNext,
  } = articleNavigation(page)
  const {
    title,
    description,
    algorithmId,
    difficulty,
    tags,
    updated,
    author,
    objectives,
    complexity,
  } = page.data
  const derivedAlgo = algorithmId
    ? createDefaultAlgorithmRegistry({ includeDevFixtures: false }).getProduction(
        algorithmId,
      )
    : undefined
  const effectiveComplexity = complexity ?? (
    derivedAlgo
      ? {
          best: derivedAlgo.complexity.bestTime,
          average: derivedAlgo.complexity.averageTime,
          worst: derivedAlgo.complexity.worstTime,
          space: derivedAlgo.complexity.auxiliarySpace,
        }
      : undefined
  )
  const displayDifficulty =
    typeof difficulty === "string"
      ? difficulty.charAt(0).toUpperCase() + difficulty.slice(1).toLowerCase()
      : derivedAlgo
        ? derivedAlgo.difficulty.charAt(0).toUpperCase() +
          derivedAlgo.difficulty.slice(1).toLowerCase()
        : undefined
  const repository = repositoryActions(page.path)
  const toc = page.data.toc.filter(({ depth }) => depth >= 2 && depth <= 4)
  const utilities = [
    ["Edit this page", repository.edit],
    ["View source", repository.source],
    ["Report an issue", repository.report],
  ] as const
  const hasUtilities = Boolean(source || utilities.some(([, href]) => href))

  function ArticleLink({ href, ...props }: ComponentProps<"a">) {
    if (href?.startsWith("/") && !href.startsWith("//"))
      return <Link href={href} {...props} />
    return <a href={href} {...props} />
  }

  const url = docsOrigin ? new URL(page.url, docsOrigin).href : undefined
  const structured = url
    ? {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Article",
            headline: title,
            description,
            url,
            inLanguage: "en",
            author: author ? { "@type": "Person", name: author } : undefined,
            dateModified: updated,
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: breadcrumbs.flatMap((item, index) =>
              item.href
                ? [
                    {
                      "@type": "ListItem",
                      position: breadcrumbs
                        .slice(0, index + 1)
                        .filter((entry) => entry.href).length,
                      name: item.label,
                      item: new URL(item.href, docsOrigin).href,
                    },
                  ]
                : [],
            ),
          },
        ],
      }
    : undefined

  return (
    <div
      className="docs-article"
      data-outline={toc.length > 0 || hasUtilities || undefined}
    >
      {(toc.length > 0 || hasUtilities) && (
        <aside
          className="docs-outline"
          aria-label="Article outline and utilities"
          data-dock={toc.length > 0 || undefined}
        >
          <DocsOutline key={page.url} items={toc} />
          {hasUtilities && (
            <div
              role="group"
              aria-label="Article utilities"
              className="docs-utilities"
            >
              {source && <CopyMarkdown source={source} />}
              {utilities.map(
                ([label, href]) =>
                  href && (
                    <a key={label} href={href} rel="noreferrer">
                      {label}
                    </a>
                  ),
              )}
            </div>
          )}
        </aside>
      )}
      <header className="docs-article-header">
        <DocsBreadcrumbs key={page.url} items={breadcrumbs} />
        <h1>{title}</h1>
        {description && <p className="docs-description">{description}</p>}
        {(subject ||
          displayDifficulty ||
          readingTime ||
          effectiveComplexity ||
          author ||
          updated ||
          tags?.length) && (
          <div className="docs-article-meta">
            {subject && <span>{subject}</span>}
            {displayDifficulty && <Badge>{displayDifficulty}</Badge>}
            {readingTime && <span>{readingTime} min read (est.)</span>}
            {effectiveComplexity && (
              <span className="docs-meta-complexity">
                Worst {effectiveComplexity.worst} · Space {effectiveComplexity.space}
              </span>
            )}
            {author && <span>{author}</span>}
            {updated && (
              <time dateTime={updated}>
                Updated{" "}
                {new Intl.DateTimeFormat("en", {
                  dateStyle: "medium",
                  timeZone: "UTC",
                }).format(new Date(updated))}
              </time>
            )}
            {tags?.length ? (
              <ul className="docs-article-tags" aria-label="Article topics">
                {tags.map((tag) => (
                  <li key={tag}>
                    <Badge>{tag}</Badge>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        )}
        <DocsPrimaryActions title={title} />
        <DocsArticleWorkspaceBar
          articleKey={resolvePageId(page)}
          articleHref={page.url}
          subjectKey={page.data.subject ?? page.slugs[0] ?? "general"}
          title={title}
        />
        {extensions?.actions}
        {objectives && objectives.length > 0 && (
          <div className="docs-objectives" aria-label="Learning objectives">
            <span className="docs-objectives-label">Learning objectives</span>
            <ul>
              {objectives.map((objective) => (
                <li key={objective}>{objective}</li>
              ))}
            </ul>
          </div>
        )}
      </header>
      <div className="docs-reading">
        <ContentArticle className="docs-prose">
          <Body
            components={{
              ...mdxComponents,
              ...algorithmMdxComponents,
              a: ArticleLink,
            }}
          />
        </ContentArticle>
        <KnowledgeConnections
          currentTitle={title}
          prerequisites={prerequisites}
          recommendedNext={recommendedNext}
          related={[]}
        />
        {extensions?.feedback}
        {repository.report && (
          <p className="docs-feedback">
            <a href={repository.report} rel="noreferrer">
              Send article feedback
            </a>
          </p>
        )}
        {related.length > 0 && (
          <section
            className="docs-related"
            aria-labelledby="docs-related-title"
          >
            <h2 id="docs-related-title">Related articles</h2>
            <ul>
              {related.map((article) => (
                <li key={article.href}>
                  <Link href={article.href}>
                    {article.label}
                    <Icon name="arrow" size={16} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {(previous || next) && (
          <nav
            className="docs-adjacent"
            aria-label="Previous and next articles"
          >
            {previous && (
              <AdjacentLink article={previous} direction="Previous" />
            )}
            {next && <AdjacentLink article={next} direction="Next" />}
          </nav>
        )}
        {extensions?.discussion}
      </div>
      {structured && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structured).replace(/</g, "\\u003c"),
          }}
        />
      )}
    </div>
  )
}
