import type { Element } from "hast"
import { createElement, type FunctionComponent } from "react"
import Markdown, { type Components } from "react-markdown"
import rehypeKatex from "rehype-katex"
import rehypeSanitize from "rehype-sanitize"
import remarkDirective from "remark-directive"
import remarkGfm from "remark-gfm"
import remarkMath from "remark-math"
import { CodeBlock } from "../code/code-block"
import { Mermaid } from "../mermaid/mermaid"
import { remarkContentDirectives } from "../plugins/directives"
import { remarkFenceMetadata } from "../plugins/fences"
import { ContentArticle, proseComponents } from "../typography/components"
import { rehypeContentHeadings } from "./pipeline"
import { safeContentUrl, schema } from "./sanitize"

export const maxMarkdownLength = 40_000

function fence(element?: Element) {
  const code = element?.children.find(
    (child): child is Element =>
      child.type === "element" && child.tagName === "code",
  )
  const raw = code?.children
    .map((child) => (child.type === "text" ? child.value : ""))
    .join("")
  if (raw === undefined) return
  const classes = code?.properties.className
  const language = Array.isArray(classes)
    ? classes.find((name) => String(name).startsWith("language-"))
    : undefined
  return {
    code: raw.replace(/\n$/, ""),
    language: String(language ?? "").slice(9),
    meta: String(code?.properties.dataFenceMeta ?? ""),
  }
}

function domProps<P extends object>({
  node,
  ...props
}: P & { node?: Element }): P {
  void node
  return props as P
}

function renderElement<P extends object>(Component: FunctionComponent<P>) {
  return function MarkdownElement(props: P & { node?: Element }) {
    return createElement(Component, domProps<P>(props))
  }
}

const blockTagNames = new Set([
  "div",
  "pre",
  "table",
  "blockquote",
  "dl",
  "ul",
  "ol",
  "hr",
  "section",
])

function hasBlockDescendant(node?: Element): boolean {
  if (!node) return false
  return node.children.some((child) => {
    if (child.type !== "element") return false
    if (blockTagNames.has(child.tagName)) return true
    if (
      child.tagName === "code" &&
      Array.isArray(child.properties?.className) &&
      child.properties.className.includes("math-display")
    ) {
      return true
    }
    return hasBlockDescendant(child)
  })
}

const components: Components = {
  p: ({ node, children, ...props }) =>
    createElement(
      hasBlockDescendant(node) ? "div" : "p",
      domProps(props),
      children,
    ),
  code: renderElement(proseComponents.code),
  div: renderElement(proseComponents.div),
  table: renderElement(proseComponents.table),
  th: renderElement(proseComponents.th),
  td: renderElement(proseComponents.td),
  a: (properties) => {
    const { href, children, ...props } = domProps(properties)
    return href ? (
      <a
        {...props}
        href={href}
        rel={
          /^https?:/i.test(href)
            ? "noopener noreferrer nofollow ugc"
            : undefined
        }
      >
        {children}
      </a>
    ) : (
      <span>{children}</span>
    )
  },
  img: ({ src, alt }) =>
    src ? (
      <img src={src} alt={alt ?? ""} loading="lazy" decoding="async" />
    ) : (
      <span>[Image: {alt || "unavailable"}]</span>
    ),
  pre: ({ node, children }) => {
    const example = fence(node)
    if (!example) return <pre>{children}</pre>
    return example.language.toLowerCase() === "mermaid" ? (
      <Mermaid source={example.code} restricted />
    ) : (
      <CodeBlock {...example} />
    )
  },
}

export function MarkdownRenderer({
  source,
  idPrefix = "user-content-",
}: {
  source: string
  idPrefix?: string
}) {
  const prefix = /^[a-z][a-z\d-]{0,47}-$/i.test(idPrefix)
    ? idPrefix
    : "user-content-"
  const tooLong = source.length > maxMarkdownLength
  return (
    <ContentArticle>
      {tooLong && <p role="status">Preview limited to 40,000 characters.</p>}
      <Markdown
        skipHtml
        remarkPlugins={[
          remarkGfm,
          remarkMath,
          remarkDirective,
          remarkContentDirectives,
          remarkFenceMetadata,
        ]}
        remarkRehypeOptions={{ clobberPrefix: prefix }}
        rehypePlugins={[
          [rehypeSanitize, schema],
          [rehypeContentHeadings, prefix],
          [
            rehypeKatex,
            { trust: false, strict: "warn", maxExpand: 100, maxSize: 20 },
          ],
        ]}
        urlTransform={safeContentUrl}
        components={components}
      >
        {source.slice(0, maxMarkdownLength)}
      </Markdown>
    </ContentArticle>
  )
}
