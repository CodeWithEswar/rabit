import type {
  CollectionItemRecord,
  CollectionRecord,
  KnowledgeLinkRecord,
  NotebookRecord,
  NoteSummaryRecord,
} from "./contracts"

export type PersonalGraphNodeType =
  | "notebook"
  | "note"
  | "article"
  | "collection"
  | "highlight"

export interface PersonalGraphNode {
  id: string
  resourceId: string
  type: PersonalGraphNodeType
  label: string
  href: string
  notebookId?: string | null
  degree: number
}

export interface PersonalGraphEdge {
  id: string
  source: string
  target: string
  label: string
}

export interface PersonalKnowledgeGraph {
  nodes: PersonalGraphNode[]
  edges: PersonalGraphEdge[]
  truncated: boolean
}

const DEFAULT_MAX_NODES = 120

/** Build deterministic owner-only personal knowledge graph from actual persisted relationships. */
export function buildPersonalKnowledgeGraph(options: {
  notebooks: readonly NotebookRecord[]
  notes: readonly NoteSummaryRecord[]
  collections: readonly CollectionRecord[]
  collectionItems: readonly CollectionItemRecord[]
  links: readonly KnowledgeLinkRecord[]
  articleTitles?: Readonly<Record<string, { title: string; href: string }>>
  maxNodes?: number
}): PersonalKnowledgeGraph {
  const maxNodes = Math.max(10, Math.min(options.maxNodes ?? DEFAULT_MAX_NODES, 250))
  const nodeMap = new Map<string, PersonalGraphNode>()
  const edgeMap = new Map<string, PersonalGraphEdge>()

  const addNode = (node: Omit<PersonalGraphNode, "degree">) => {
    if (nodeMap.has(node.id)) return true
    if (nodeMap.size >= maxNodes) return false
    nodeMap.set(node.id, { ...node, degree: 0 })
    return true
  }

  const addEdge = (source: string, target: string, label: string) => {
    if (source === target) return
    if (!nodeMap.has(source) || !nodeMap.has(target)) return
    const key = `${source}=>${label}=>${target}`
    if (edgeMap.has(key)) return
    edgeMap.set(key, { id: key, source, target, label })
    nodeMap.get(source)!.degree += 1
    nodeMap.get(target)!.degree += 1
  }

  for (const nb of options.notebooks) {
    if (nb.deletedAt) continue
    addNode({
      id: `notebook:${nb.id}`,
      resourceId: nb.id,
      type: "notebook",
      label: nb.name,
      href: `/workspace/notebooks/${nb.id}`,
      notebookId: nb.id,
    })
  }

  for (const note of options.notes) {
    if (note.deletedAt) continue
    const nodeId = `note:${note.id}`
    addNode({
      id: nodeId,
      resourceId: note.id,
      type: "note",
      label: note.title,
      href: `/workspace/notes/${note.id}`,
      notebookId: note.notebookId,
    })
    if (note.notebookId) {
      addEdge(`notebook:${note.notebookId}`, nodeId, "contains")
    }
  }

  for (const col of options.collections) {
    if (col.deletedAt) continue
    addNode({
      id: `collection:${col.id}`,
      resourceId: col.id,
      type: "collection",
      label: col.name,
      href: `/workspace/collections/${col.id}`,
    })
  }

  for (const item of options.collectionItems) {
    const colId = `collection:${item.collectionId}`
    let targetId = `${item.itemType}:${item.itemKey}`
    if (item.itemType === "article") {
      addNode({
        id: targetId,
        resourceId: item.itemKey,
        type: "article",
        label: options.articleTitles?.[item.itemKey]?.title ?? item.title,
        href: options.articleTitles?.[item.itemKey]?.href ?? item.href,
      })
    } else if (item.itemType === "highlight") {
      addNode({
        id: targetId,
        resourceId: item.itemKey,
        type: "highlight",
        label: item.title,
        href: item.href,
      })
    } else if (item.itemType === "note") {
      targetId = `note:${item.itemKey}`
    }
    addEdge(colId, targetId, "collects")
  }

  for (const link of options.links) {
    const srcId = `${link.sourceType}:${link.sourceId}`
    let tgtId = `${link.targetType}:${link.targetId}`
    if (link.targetType === "article") {
      const meta = options.articleTitles?.[link.targetId]
      addNode({
        id: tgtId,
        resourceId: link.targetId,
        type: "article",
        label: meta?.title ?? link.targetLabel,
        href:
          meta?.href ??
          (link.targetId.startsWith("/") ? link.targetId : `/docs`),
      })
    } else if (link.targetType === "note") {
      tgtId = `note:${link.targetId}`
    }
    addEdge(srcId, tgtId, "links_to")
  }

  return {
    nodes: Array.from(nodeMap.values()),
    edges: Array.from(edgeMap.values()),
    truncated: nodeMap.size >= maxNodes,
  }
}
