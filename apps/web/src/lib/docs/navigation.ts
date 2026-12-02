import type { DocsNavNode } from "./types"

export function containsDocument(node: DocsNavNode, pathname: string): boolean {
  return (
    node.href === pathname ||
    Boolean(node.children?.some((child) => containsDocument(child, pathname)))
  )
}

export function filterDocumentationTree(
  nodes: readonly DocsNavNode[],
  query: string,
): readonly DocsNavNode[] {
  const term = query.trim().toLowerCase()
  if (!term) return nodes
  return nodes.flatMap((node) => {
    if (node.title.toLowerCase().includes(term)) return [node]
    const children =
      node.children && filterDocumentationTree(node.children, term)
    return children?.length ? [{ ...node, children }] : []
  })
}
