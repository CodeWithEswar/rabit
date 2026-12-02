import { expect, it } from "vitest"
import {
  containsDocument,
  filterDocumentationTree,
} from "@/lib/docs/navigation"
import type { DocsNavNode } from "@/lib/docs/types"

const nodes: DocsNavNode[] = [
  {
    id: "/docs/authoring",
    href: "/docs/authoring",
    title: "Content authoring",
    children: [
      {
        id: "/docs/authoring/syntax",
        title: "Syntax reference",
        children: [
          {
            id: "/docs/authoring/syntax/code",
            href: "/docs/authoring/syntax/code",
            title: "Code examples",
          },
          {
            id: "/docs/authoring/syntax/math",
            href: "/docs/authoring/syntax/math",
            title: "Math notation",
          },
        ],
      },
    ],
  },
]

it("keeps ancestors and matches page or module names case-insensitively", () => {
  const match = filterDocumentationTree(nodes, "  CODE  ")
  expect(match[0]?.children?.[0]?.children?.map(({ title }) => title)).toEqual([
    "Code examples",
  ])
  expect(
    filterDocumentationTree(nodes, "Syntax")[0]?.children?.[0]?.children,
  ).toHaveLength(2)
  expect(filterDocumentationTree(nodes, "not published")).toEqual([])
  expect(filterDocumentationTree(nodes, " ")).toBe(nodes)
})

it("finds published descendants without treating path prefixes as pages", () => {
  expect(containsDocument(nodes[0]!, "/docs/authoring/syntax/code")).toBe(true)
  expect(containsDocument(nodes[0]!, "/docs/authoring/syntax")).toBe(false)
  expect(containsDocument(nodes[0]!, "/docs/authoring/other")).toBe(false)
})
