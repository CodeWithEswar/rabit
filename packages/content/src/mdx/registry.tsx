import {
  Accordion,
  Tabs as UITabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@rabit/ui"
import type { ReactNode } from "react"
import { CodeBlock, CodeGroup, Terminal } from "../code/code-block"
import type { HighlightedCode } from "../code/highlighter"
import { parseFence } from "../code/metadata"
import { Mermaid } from "../mermaid/mermaid"
import { ComplexityTable } from "../tables/complexity-table"
import { StaticTechnicalTable } from "../tables/static-table"
import { TechnicalTable } from "../tables/technical-table"
import {
  ContentCallout,
  proseComponents,
  type CalloutTone,
} from "../typography/components"
import {
  APIEndpoint,
  DiffBlock,
  FileTree,
  MathBlock,
  ParameterTable,
  ResponseExample,
} from "./developer"
import { GlossaryTerm, KnowledgeCheck } from "./learning"
import type { ReferenceEntry } from "../knowledge/schemas"
import {
  Caption,
  Figure,
  ImageComparison,
  ImageZoom,
  VideoEmbed,
} from "./media"

function RabitFence({
  code,
  language,
  meta,
  tokenData,
}: {
  code: string
  language: string
  meta: string
  tokenData?: string
}) {
  if (language.toLowerCase() === "mermaid")
    return <Mermaid source={code} title={parseFence(meta).filename} />
  let tokens: HighlightedCode | undefined
  if (tokenData) {
    try {
      tokens = JSON.parse(tokenData) as HighlightedCode
    } catch {
      tokens = undefined
    }
  }
  return (
    <CodeBlock code={code} language={language} meta={meta} tokens={tokens} />
  )
}

function callout(tone: CalloutTone) {
  return function Variant({
    title,
    children,
  }: {
    title?: string
    children: ReactNode
  }) {
    return (
      <ContentCallout tone={tone} title={title}>
        {children}
      </ContentCallout>
    )
  }
}

function Steps({ children }: { children: ReactNode }) {
  return <ol className="rc-steps">{children}</ol>
}
function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li>
      <strong>{title}</strong>
      <div>{children}</div>
    </li>
  )
}
function Details({
  title = "Details",
  children,
}: {
  title?: string
  children: ReactNode
}) {
  return (
    <details className="rc-details">
      <summary>{title}</summary>
      {children}
    </details>
  )
}
function Tabs({
  items,
  children,
}: {
  items: readonly string[]
  children: ReactNode
}) {
  if (!items.length) return null
  return (
    <UITabs defaultValue={items[0]}>
      <TabsList aria-label="Content tabs">
        {items.map((item) => (
          <TabsTrigger key={item} value={item}>
            {item}
          </TabsTrigger>
        ))}
      </TabsList>
      {children}
    </UITabs>
  )
}
function Definition({ term, children }: { term: string; children: ReactNode }) {
  return (
    <dl className="rc-definition">
      <dt>{term}</dt>
      <dd>{children}</dd>
    </dl>
  )
}
function ContentSection(defaultTitle: string) {
  return function Section({
    title = defaultTitle,
    children,
  }: {
    title?: string
    children: ReactNode
  }) {
    return (
      <section className="rc-content-section">
        <strong>{title}</strong>
        <div>{children}</div>
      </section>
    )
  }
}

function References({ items }: { items: readonly ReferenceEntry[] }) {
  if (!items?.length) return null
  return (
    <section
      className="rc-content-section rc-references"
      aria-label="References"
    >
      <strong>References</strong>
      <ol className="rc-references-list">
        {items.map((item, idx) => (
          <li key={idx}>
            {item.url && /^https?:\/\//i.test(item.url) ? (
              <a href={item.url} target="_blank" rel="noopener noreferrer">
                {item.title}
              </a>
            ) : (
              <span>{item.title}</span>
            )}
            {(item.author || item.organization) && (
              <span>
                {" "}
                — {[item.author, item.organization].filter(Boolean).join(", ")}
              </span>
            )}
            {item.version && <span> ({item.version})</span>}
          </li>
        ))}
      </ol>
    </section>
  )
}

function WorkedExample({
  title = "Worked example",
  children,
}: {
  title?: string
  children: ReactNode
}) {
  return (
    <section className="rc-content-section rc-worked-example">
      <strong>{title}</strong>
      <div>{children}</div>
    </section>
  )
}

export const mdxComponents = {
  ...proseComponents,
  RabitFence,
  Callout: ContentCallout,
  Note: callout("note"),
  Tip: callout("tip"),
  Warning: callout("warning"),
  Danger: callout("danger"),
  Important: callout("important"),
  Remember: callout("remember"),
  Accordion,
  AccordionGroup: Accordion,
  Steps,
  Step,
  Tabs,
  Tab: TabsContent,
  Definition,
  KeyTakeaway: callout("remember"),
  Summary: ContentSection("Summary"),
  Example: ContentSection("Example"),
  Details,
  Quote: (props: React.ComponentProps<"blockquote">) => (
    <blockquote {...props} />
  ),
  Footnote: (props: React.ComponentProps<"small">) => <small {...props} />,
  Sup: (props: React.ComponentProps<"sup">) => <sup {...props} />,
  Sub: (props: React.ComponentProps<"sub">) => <sub {...props} />,
  CodeBlock,
  CodeGroup,
  Terminal,
  FileTree,
  Mermaid,
  ComplexityTable,
  TechnicalTable,
  StaticTechnicalTable,
  MathBlock,
  APIEndpoint,
  ParameterTable,
  ResponseExample,
  DiffBlock,
  Figure,
  ImageZoom,
  ImageComparison,
  VideoEmbed,
  Caption,
  ConceptCard: ContentSection("Concept"),
  Prerequisites: ContentSection("Prerequisites"),
  LearningObjectives: ContentSection("Learning objectives"),
  CommonMistakes: ContentSection("Common mistakes"),
  UseCases: ContentSection("Practical applications"),
  WorkedExample,
  GlossaryTerm,
  References,
  ComparisonTable: StaticTechnicalTable,
  PracticeQuestion: ContentSection("Practice question"),
  RevealAnswer: ({ children }: { children: ReactNode }) => (
    <Details title="Reveal answer">{children}</Details>
  ),
  KnowledgeCheck,
  RelatedTopics: ContentSection("Related topics"),
  FurtherReading: ContentSection("Further reading"),
}
