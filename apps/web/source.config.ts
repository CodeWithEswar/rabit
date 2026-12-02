import { articleFrontmatterSchema } from "@rabit/content/knowledge"
import {
  remarkContentDirectives,
  remarkDirective,
  remarkTrustedFences,
} from "@rabit/content/plugins"
import { applyMdxPreset, defineConfig, defineDocs } from "fumadocs-mdx/config"
import { pageSchema } from "fumadocs-core/source/schema"
import rehypeKatex from "rehype-katex"
import remarkMath from "remark-math"

const trustedOptions = applyMdxPreset({
  rehypeCodeOptions: false,
  remarkPlugins: [
    remarkMath,
    remarkDirective,
    remarkContentDirectives,
    remarkTrustedFences,
  ],
  rehypePlugins: [[rehypeKatex, { trust: false, maxExpand: 100, maxSize: 20 }]],
})

export const { docs: docs, meta: meta } = defineDocs({
  dir: "content/docs",
  docs: {
    mdxOptions: trustedOptions,
    schema: pageSchema.extend(articleFrontmatterSchema.shape),
  },
})
export const { docs: aptitudeDocs, meta: aptitudeMeta } = defineDocs({
  dir: "content/aptitude",
  docs: {
    mdxOptions: trustedOptions,
    schema: pageSchema.extend(articleFrontmatterSchema.shape),
  },
})
export const { docs: showcaseDocs } = defineDocs({
  dir: "content/content-showcase",
  docs: { mdxOptions: trustedOptions },
})
export const { docs: designDocs, meta: designMeta } = defineDocs({
  dir: "content/design-system",
})
export const { docs: playgroundDocs } = defineDocs({
  dir: "content/playgrounds",
  docs: { mdxOptions: trustedOptions },
})

export default defineConfig({
  compiler: "mdx",
  mdxOptions: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [rehypeKatex],
  },
})
