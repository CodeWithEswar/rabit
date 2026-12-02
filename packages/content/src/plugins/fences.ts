import type { Root } from "mdast"
import type { Plugin } from "unified"
import { SKIP, visit } from "unist-util-visit"

export const remarkFenceMetadata: Plugin<[], Root> = () => (tree) => {
  visit(tree, "code", (node) => {
    if (!node.meta) return
    node.data = {
      ...node.data,
      hProperties: { dataFenceMeta: node.meta.slice(0, 500) },
    }
  })
}

export const remarkTrustedFences: Plugin<[], Root> = () => async (tree) => {
  const { highlightCode } = await import("../code/highlighter.ts")
  const pending: Promise<void>[] = []
  visit(tree, "code", (node, index, parent) => {
    if (index === undefined || !parent) return
    pending.push(
      (async () => {
        const language = node.lang ?? ""
        const tokens =
          language.toLowerCase() === "mermaid"
            ? undefined
            : await highlightCode(node.value, language)
        const attributes = [
          { name: "code", value: node.value },
          { name: "language", value: language },
          { name: "meta", value: node.meta ?? "" },
        ]
        if (tokens)
          attributes.push({ name: "tokenData", value: JSON.stringify(tokens) })
        // MDX receives serialized props rather than expressions generated from fence text.
        const replacement = {
          type: "mdxJsxFlowElement" as const,
          name: "RabitFence",
          attributes: attributes.map(({ name, value }) => ({
            type: "mdxJsxAttribute",
            name,
            value,
          })),
          children: [],
        }
        parent.children[index] = replacement as unknown as typeof node
      })(),
    )
    return SKIP
  })
  await Promise.all(pending)
}
