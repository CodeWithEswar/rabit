import {
  createRecursionFrameId,
  type RecursionBranchSide,
  type RecursionNodeState,
} from "./call-frame"

export interface PositionedRecursionNode extends RecursionNodeState {
  x: number
  y: number
  nodeWidth: number
}

export interface RecursionTreeEdge {
  fromId: string
  toId: string
  fromX: number
  fromY: number
  toX: number
  toY: number
  branch: "left" | "right"
}

export interface RecursionTreeLayout {
  nodes: PositionedRecursionNode[]
  edges: RecursionTreeEdge[]
  viewWidth: number
  viewHeight: number
}

/**
 * Computes the complete top-down binary split structure `[lo, hi)` for structural overview
 * mode while marking nodes as `pending` until canonical execution visits them.
 */
export function buildStructuralRecursionTree(
  values: readonly number[],
  functionName = "mergeSort",
): Record<string, RecursionNodeState> {
  const nodes: Record<string, RecursionNodeState> = {}

  function visit(
    lo: number,
    hi: number,
    depth: number,
    parentId: string | null,
    side: RecursionBranchSide,
  ): string {
    const id = createRecursionFrameId(functionName, depth, lo, hi, side)
    const length = hi - lo
    const mid = length > 1 ? lo + Math.floor(length / 2) : null
    const childIds: string[] = []

    nodes[id] = {
      id,
      parentId,
      childIds,
      lo,
      hi,
      mid,
      depth,
      status: "pending",
      values: values.slice(lo, hi),
      side,
    }

    if (mid !== null) {
      const leftId = visit(lo, mid, depth + 1, id, "left")
      const rightId = visit(mid, hi, depth + 1, id, "right")
      childIds.push(leftId, rightId)
    }

    return id
  }

  if (values.length === 0) {
    visit(0, 0, 0, null, "root")
  } else {
    visit(0, values.length, 0, null, "root")
  }

  return nodes
}

/**
 * Assigns deterministic horizontal (leaf-weighted) and depth-tier vertical coordinates
 * so node positions stay stable as progressive disclosure reveals children.
 */
export function layoutRecursionTree(
  nodeMap: Readonly<Record<string, RecursionNodeState>>,
  rootId: string | null,
): RecursionTreeLayout {
  const allNodes = Object.values(nodeMap)
  if (allNodes.length === 0) {
    return { nodes: [], edges: [], viewWidth: 420, viewHeight: 220 }
  }

  const effectiveRoot =
    rootId && nodeMap[rootId]
      ? nodeMap[rootId]
      : allNodes.find((n) => n.parentId === null) ?? allNodes[0]!

  const leafCountCache = new Map<string, number>()
  const visitedForCount = new Set<string>()

  function countLeaves(nodeId: string): number {
    const cached = leafCountCache.get(nodeId)
    if (cached !== undefined) return cached
    if (visitedForCount.has(nodeId)) return 1
    visitedForCount.add(nodeId)
    const node = nodeMap[nodeId]
    if (!node) return 1
    const existingChildren = node.childIds.filter((cid) => Boolean(nodeMap[cid]))
    const total =
      existingChildren.length === 0
        ? Math.max(1, Math.min(2.2, (node.hi - node.lo) * 0.45))
        : existingChildren.reduce((sum, cid) => sum + countLeaves(cid), 0)
    leafCountCache.set(nodeId, total)
    return total
  }

  const totalUnits = Math.max(1, countLeaves(effectiveRoot.id))
  const unitWidth = totalUnits <= 4 ? 120 : totalUnits <= 10 ? 86 : 64
  const padX = 28
  const padY = 34
  const levelGapY = 88
  const maxDepth = allNodes.reduce((m, n) => Math.max(m, n.depth), 0)

  const positioned: PositionedRecursionNode[] = []
  const posById = new Map<string, PositionedRecursionNode>()

  function assign(nodeId: string, leftUnit: number, spanUnits: number) {
    const node = nodeMap[nodeId]
    if (!node) return
    const existingChildren = node.childIds.filter((cid) => Boolean(nodeMap[cid]))
    const centerX = padX + (leftUnit + spanUnits / 2) * unitWidth
    const centerY = padY + node.depth * levelGapY
    const elementCount = node.hi - node.lo
    const nodeWidth = Math.max(
      68,
      Math.min(188, elementCount <= 2 ? 78 : elementCount <= 4 ? 116 : 156),
    )

    const pNode: PositionedRecursionNode = {
      ...node,
      x: Math.round(centerX),
      y: Math.round(centerY),
      nodeWidth,
    }
    positioned.push(pNode)
    posById.set(node.id, pNode)

    if (existingChildren.length === 1) {
      assign(existingChildren[0]!, leftUnit, spanUnits)
    } else if (existingChildren.length >= 2) {
      let cursor = leftUnit
      const totalChildUnits = existingChildren.reduce(
        (sum, cid) => sum + countLeaves(cid),
        0,
      )
      for (const cid of existingChildren) {
        const share = (countLeaves(cid) / Math.max(1, totalChildUnits)) * spanUnits
        assign(cid, cursor, share)
        cursor += share
      }
    }
  }

  assign(effectiveRoot.id, 0, totalUnits)

  const edges: RecursionTreeEdge[] = []
  for (const node of positioned) {
    for (let idx = 0; idx < node.childIds.length; idx++) {
      const cid = node.childIds[idx]!
      const child = posById.get(cid)
      if (!child) continue
      edges.push({
        fromId: node.id,
        toId: child.id,
        fromX: node.x,
        fromY: node.y + 24,
        toX: child.x,
        toY: child.y - 24,
        branch: child.side === "right" ? "right" : "left",
      })
    }
  }

  return {
    nodes: positioned,
    edges,
    viewWidth: Math.max(480, Math.round(padX * 2 + totalUnits * unitWidth)),
    viewHeight: Math.max(220, Math.round(padY * 2 + (maxDepth + 1) * levelGapY)),
  }
}
