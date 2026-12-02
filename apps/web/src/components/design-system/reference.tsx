import { Breadcrumb, InlineCode, Table, TableCell } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import type { ComponentProps, ReactNode } from "react"
import { DocsOutline } from "@/components/docs/outline"
import { RabitAnchorLink } from "@/components/rabit-anchor-link"
import { designEntries, designSource } from "@/lib/design-system/source"
import {
  ComponentPreview,
  FoundationPreview,
  SolidBevelPreview,
} from "./preview"

type Outline = { url: string; title: ReactNode; depth: number }[]
type ReferenceLink = { title: string; href: string }

function ComponentTable(props: ComponentProps<"table">) {
  return <Table label="Reference table" {...props} />
}

function ComponentTableHeader(props: ComponentProps<"th">) {
  return <TableCell header {...props} />
}

export async function designMetadata(slug?: string[]): Promise<Metadata> {
  const page = designSource.getPage(slug)
  if (!page) return {}
  return {
    title: `${page.data.title} · Rabit UI`,
    description: page.data.description,
  }
}

function ReferencePagerLink({
  entry,
  direction,
}: {
  entry: ReferenceLink
  direction: "prev" | "next"
}) {
  return (
    <Link href={entry.href} rel={direction} className="ds-pagination-link">
      <span className="ds-pagination-icon" aria-hidden="true">
        <Icon name="arrow" size={18} />
      </span>
      <span className="ds-pagination-copy">
        <span>{direction === "prev" ? "Previous" : "Next"}</span>
        <strong>{entry.title}</strong>
      </span>
    </Link>
  )
}

export function ReferencePage({
  title,
  description,
  group,
  packageName,
  toc,
  previous,
  next,
  workspace,
  children,
}: {
  title: string
  description?: string
  group?: string
  packageName?: string
  toc: Outline
  previous?: ReferenceLink
  next?: ReferenceLink
  workspace?: ReactNode
  children: ReactNode
}) {
  const outline = workspace
    ? [{ url: "#live-workspace", title: "Live workspace", depth: 2 }, ...toc]
    : toc
  return (
    <main
      className="ds-main"
      id="reference-content"
      data-outline={outline.length > 0 || undefined}
      tabIndex={-1}
    >
      {outline.length > 0 && (
        <aside className="ds-toc" data-page-outline aria-label="Reference outline">
          <DocsOutline key={title} items={outline} />
        </aside>
      )}
      <div className="ds-reference-body">
        <header className="ds-page-heading">
          <Breadcrumb
            items={[
              { label: "Design System", href: "/design-system" },
              ...(group ? [{ label: group }] : []),
              { label: title },
            ]}
          />
          <h1>{title}</h1>
          {description && <p>{description}</p>}
          {packageName && (
            <div className="ds-page-meta">
              <InlineCode>{packageName}</InlineCode>
            </div>
          )}
        </header>
        {workspace ? (
          <>
            <section
              className="ds-workspace"
              id="live-workspace"
              aria-labelledby="live-workspace-title"
            >
              <div className="ds-workspace-bar">
                <h2 id="live-workspace-title">
                  <Icon name="terminal" size={16} />
                  Live workspace
                </h2>
                {toc[0] && (
                  <RabitAnchorLink href={toc[0].url}>
                    Read the guide <Icon name="arrow" size={16} />
                  </RabitAnchorLink>
                )}
              </div>
              <div className="ds-workspace-stage">{workspace}</div>
            </section>
            <div className="ds-playground-copy">{children}</div>
          </>
        ) : (
          <article className="ds-copy">{children}</article>
        )}
        {(previous || next) && (
          <nav className="ds-pagination" aria-label="Adjacent references">
            {previous && (
              <ReferencePagerLink entry={previous} direction="prev" />
            )}
            {next && <ReferencePagerLink entry={next} direction="next" />}
          </nav>
        )}
      </div>
    </main>
  )
}

export function DesignReference({ slug }: { slug?: string[] }) {
  const page = designSource.getPage(slug)
  if (!page) notFound()
  const current = page.url
  const group = designEntries().find((entry) =>
    entry.pages.some((item) => item.href === current),
  )
  const index = group?.pages.findIndex((entry) => entry.href === current) ?? -1
  const isComponent = Boolean(page.slugs[0] && page.slugs[0] !== "foundations")
  const Body = page.data.body
  const articlePath = page.slugs.length ? current : current + "/"
  function ArticleLink({ href, ...props }: ComponentProps<"a">) {
    if (href?.startsWith(".")) {
      const origin = new URL(articlePath, "https://rabit.invalid")
      const target = new URL(href, origin)
      return (
        <Link href={target.pathname + target.search + target.hash} {...props} />
      )
    }
    return <a {...props} href={href} />
  }
  return (
    <ReferencePage
      title={page.data.title}
      description={page.data.description}
      group={page.slugs.length ? group?.label : undefined}
      packageName={isComponent ? "@rabit/ui" : undefined}
      toc={page.data.toc}
      previous={index > 0 ? group?.pages[index - 1] : undefined}
      next={group?.pages[index + 1]}
    >
      <Body
        components={{
          ComponentPreview,
          FoundationPreview,
          table: ComponentTable,
          th: ComponentTableHeader,
          code: InlineCode,
          a: ArticleLink,
        }}
      />
      {page.slugs.length === 0 && <SolidBevelPreview />}
    </ReferencePage>
  )
}
