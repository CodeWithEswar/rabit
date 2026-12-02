import type { Parent, Root } from "mdast"
import type { Plugin } from "unified"
import { visit } from "unist-util-visit"

const callouts = new Set([
  "note",
  "tip",
  "important",
  "warning",
  "danger",
  "success",
  "remember",
  "information",
])

export const remarkContentDirectives: Plugin<[], Root> = () => (tree) => {
  visit(tree, "containerDirective", (node) => {
    if (callouts.has(node.name)) {
      node.data = {
        ...node.data,
        hName: "div",
        hProperties: { className: ["rc-directive"], dataTone: node.name },
      }
      return
    }
    if (node.name !== "definitions") return
    const children: Parent["children"] = []
    for (const item of node.children) {
      if (
        item.type !== "paragraph" ||
        item.children.length !== 1 ||
        item.children[0]?.type !== "text"
      )
        return
      const [term, first, ...rest] = item.children[0].value.split("\n")
      if (!term?.trim() || !first?.startsWith(": ")) return
      for (const [tag, value] of [
        ["dt", term],
        ["dd", [first.slice(2), ...rest].join("\n")],
      ] as const) {
        children.push({
          type: "paragraph",
          data: { hName: tag },
          children: [{ type: "text", value }],
        })
      }
    }
    node.children = children as typeof node.children
    node.data = { ...node.data, hName: "dl" }
  })
}
