import Slugger from "github-slugger"
import type { Element, Root } from "hast"
import type { Plugin } from "unified"
import { visit } from "unist-util-visit"

function collectText(node: Element): string {
  return node.children
    .map((child) =>
      child.type === "text"
        ? child.value
        : child.type === "element"
          ? collectText(child)
          : "",
    )
    .join("")
}

export const rehypeContentHeadings: Plugin<[string], Root> =
  (prefix) => (tree) => {
    const slugger = new Slugger()
    const links = new Map<string, string>()
    visit(tree, "element", (node) => {
      if (!/^h[1-6]$/.test(node.tagName) || node.properties.id) return
      const slug = slugger.slug(collectText(node)) || slugger.slug("section")
      const id = prefix + slug
      node.properties.id = id
      links.set("#" + slug, "#" + id)
    })
    visit(tree, "element", (node) => {
      const href = node.properties.href
      if (node.tagName === "a" && typeof href === "string" && links.has(href))
        node.properties.href = links.get(href)
    })
  }
