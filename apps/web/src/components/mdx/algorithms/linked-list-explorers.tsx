"use client"

import {
  computeIllustrativeLinkedListMemory,
  computeModularCycleMath,
  createLinkedListState,
  CYCLE_DETECTION_KNOWLEDGE_CHECKS,
  CYCLE_REMOVAL_KNOWLEDGE_CHECKS,
  FIND_MIDDLE_NODE_KNOWLEDGE_CHECKS,
  formatSimulatedAddress,
  LINKED_LIST_DELETION_KNOWLEDGE_CHECKS,
  LINKED_LIST_INSERTION_KNOWLEDGE_CHECKS,
  LINKED_LIST_KINDS,
  LINKED_LIST_REVERSAL_KNOWLEDGE_CHECKS,
  LINKED_LIST_TRAVERSAL_KNOWLEDGE_CHECKS,
  MERGE_SORTED_KNOWLEDGE_CHECKS,
  REMOVE_NTH_KNOWLEDGE_CHECKS,
  INTERSECTION_KNOWLEDGE_CHECKS,
  type LinkedListKind,
} from "@rabit/algorithm-engine"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  InlineMessage,
  InsetPanel,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Text,
} from "@rabit/ui"
import Link from "next/link"
import { useMemo, useState } from "react"

export function LinkedListsDirectory() {
  return (
    <Stack gap={16}>
      <Card>
        <CardHeader>
          <Text as="h3" variant="card">
            Linked Lists Curriculum Roadmap
          </Text>
          <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
            Only implemented topics and playgrounds are active. Upcoming phases remain locked until full deterministic traces and visualizers land.
          </Text>
        </CardHeader>
        <CardContent>
          <Stack gap={12}>
            <div className="rabit-ll-invariant-list">
              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="success">Available · Foundation</Badge>
                  <strong>Nodes &amp; References</strong>
                  <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                    Stable node identity, noncontiguous simulated memory, and dereferencing semantics.
                  </Text>
                  <Button asChild size="xs" variant="outline">
                    <Link href="/docs/algorithms/linked-lists/nodes-and-references">
                      Read chapter
                    </Link>
                  </Button>
                </Stack>
              </InsetPanel>

              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="success">Available · Foundation</Badge>
                  <strong>Singly Linked Lists</strong>
                  <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                    Forward-only chains, tail.next === null termination, and single-reference nodes.
                  </Text>
                  <Button asChild size="xs" variant="outline">
                    <Link href="/docs/algorithms/linked-lists/singly-linked-list">
                      Read chapter
                    </Link>
                  </Button>
                </Stack>
              </InsetPanel>

              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="success">Available · Foundation</Badge>
                  <strong>Doubly Linked Lists</strong>
                  <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                    Reciprocal prev/next invariants, head.prev === null, and bidirectional walks.
                  </Text>
                  <Button asChild size="xs" variant="outline">
                    <Link href="/docs/algorithms/linked-lists/doubly-linked-list">
                      Read chapter
                    </Link>
                  </Button>
                </Stack>
              </InsetPanel>

              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="success">Available · Foundation</Badge>
                  <strong>Circular Linked Lists</strong>
                  <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                    Closed-ring tail.next === head topology, singleton self-loops, and stop-on-head termination.
                  </Text>
                  <Button asChild size="xs" variant="outline">
                    <Link href="/docs/algorithms/linked-lists/circular-linked-list">
                      Read chapter
                    </Link>
                  </Button>
                </Stack>
              </InsetPanel>

              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="note">Available · Playground + Guide</Badge>
                  <strong>Linked List Traversal</strong>
                  <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                    Forward, backward, bounded, aggregation, and target frequency/search walks.
                  </Text>
                  <div className="rabit-algo-row">
                    <Button asChild size="xs" variant="primary">
                      <Link href="/algorithms/linked-lists/linked-list-traversal">
                        Open playground
                      </Link>
                    </Button>
                    <Button asChild size="xs" variant="outline">
                      <Link href="/docs/algorithms/linked-lists/linked-list-traversal">
                        Read guide
                      </Link>
                    </Button>
                  </div>
                </Stack>
              </InsetPanel>

              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="note">Available · Playground + Guide</Badge>
                  <strong>Linked List Insertion</strong>
                  <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                    Head, tail, indexed, node-relative, value-relative, and sorted insertion with detached allocation lane.
                  </Text>
                  <div className="rabit-algo-row">
                    <Button asChild size="xs" variant="primary">
                      <Link href="/algorithms/linked-lists/linked-list-insertion">
                        Open playground
                      </Link>
                    </Button>
                    <Button asChild size="xs" variant="outline">
                      <Link href="/docs/algorithms/linked-lists/linked-list-insertion">
                        Read guide
                      </Link>
                    </Button>
                  </div>
                </Stack>
              </InsetPanel>

              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="note">Available · Playground + Guide</Badge>
                  <strong>Linked List Deletion</strong>
                  <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                    Head, tail, indexed, selected-node, first-match, and single-pass delete-all with simulated release log.
                  </Text>
                  <div className="rabit-algo-row">
                    <Button asChild size="xs" variant="primary">
                      <Link href="/algorithms/linked-lists/linked-list-deletion">
                        Open playground
                      </Link>
                    </Button>
                    <Button asChild size="xs" variant="outline">
                      <Link href="/docs/algorithms/linked-lists/linked-list-deletion">
                        Read guide
                      </Link>
                    </Button>
                  </div>
                </Stack>
              </InsetPanel>

              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="note">Available · Playground + Guide</Badge>
                  <strong>Linked List Reversal</strong>
                  <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                    Iterative, recursive call stack, doubly, circular, and half-open sublist [start, end) pointer reversal.
                  </Text>
                  <div className="rabit-algo-row">
                    <Button asChild size="xs" variant="primary">
                      <Link href="/algorithms/linked-lists/linked-list-reversal">
                        Open playground
                      </Link>
                    </Button>
                    <Button asChild size="xs" variant="outline">
                      <Link href="/docs/algorithms/linked-lists/linked-list-reversal">
                        Read guide
                      </Link>
                    </Button>
                  </div>
                </Stack>
              </InsetPanel>

              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="note">Available · Playground + Guide</Badge>
                  <strong>Find Middle Node</strong>
                  <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                    Fast (2×) &amp; Slow (1×) pointers, Two-Pass counting, and explicit second vs first even-length policy.
                  </Text>
                  <div className="rabit-algo-row">
                    <Button asChild size="xs" variant="primary">
                      <Link href="/algorithms/linked-lists/find-middle-node">
                        Open playground
                      </Link>
                    </Button>
                    <Button asChild size="xs" variant="outline">
                      <Link href="/docs/algorithms/linked-lists/find-middle-node">
                        Read guide
                      </Link>
                    </Button>
                  </div>
                </Stack>
              </InsetPanel>

              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="note">Available · Playground + Guide</Badge>
                  <strong>Floyd&apos;s Cycle Detection</strong>
                  <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                    Tortoise &amp; Hare rendezvous, Phase-2 entry discovery, cycle length λ measurement, and Θ(n) Visited Map comparison.
                  </Text>
                  <div className="rabit-algo-row">
                    <Button asChild size="xs" variant="primary">
                      <Link href="/algorithms/linked-lists/cycle-detection">
                        Open playground
                      </Link>
                    </Button>
                    <Button asChild size="xs" variant="outline">
                      <Link href="/docs/algorithms/linked-lists/cycle-detection">
                        Read guide
                      </Link>
                    </Button>
                  </div>
                </Stack>
              </InsetPanel>

              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="note">Available · Playground + Guide</Badge>
                  <strong>Cycle Removal</strong>
                  <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                    Predecessor discovery and single-write predecessor.next = null repair with isolated transactional confirmation.
                  </Text>
                  <div className="rabit-algo-row">
                    <Button asChild size="xs" variant="primary">
                      <Link href="/algorithms/linked-lists/cycle-removal">
                        Open playground
                      </Link>
                    </Button>
                    <Button asChild size="xs" variant="outline">
                      <Link href="/docs/algorithms/linked-lists/cycle-removal">
                        Read guide
                      </Link>
                    </Button>
                  </div>
                </Stack>
              </InsetPanel>

              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="success">Available · Playground + Guide</Badge>
                  <strong>Merge Sorted Linked Lists</strong>
                  <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                    Stable iterative reference rewiring, recursive stack unwinding, and copy-based provenance comparison.
                  </Text>
                  <div className="rabit-algo-row">
                    <Button asChild size="xs" variant="primary">
                      <Link href="/algorithms/linked-lists/merge-sorted-linked-lists">
                        Open playground
                      </Link>
                    </Button>
                    <Button asChild size="xs" variant="outline">
                      <Link href="/docs/algorithms/linked-lists/merge-sorted-linked-lists">
                        Read guide
                      </Link>
                    </Button>
                  </div>
                </Stack>
              </InsetPanel>

              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="success">Available · Playground + Guide</Badge>
                  <strong>Remove Nth Node from End</strong>
                  <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                    One-pass fixed-gap fast/slow pointers, Two-Pass counting, head boundary (N=L), and release log.
                  </Text>
                  <div className="rabit-algo-row">
                    <Button asChild size="xs" variant="primary">
                      <Link href="/algorithms/linked-lists/remove-nth-node-from-end">
                        Open playground
                      </Link>
                    </Button>
                    <Button asChild size="xs" variant="outline">
                      <Link href="/docs/algorithms/linked-lists/remove-nth-node-from-end">
                        Read guide
                      </Link>
                    </Button>
                  </div>
                </Stack>
              </InsetPanel>

              <InsetPanel>
                <Stack gap={8}>
                  <Badge tone="success">Available · Playground + Guide</Badge>
                  <strong>Intersection of Linked Lists</strong>
                  <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
                    Read-only Y-shape shared suffix convergence via pointer switching, length alignment, and identity set.
                  </Text>
                  <div className="rabit-algo-row">
                    <Button asChild size="xs" variant="primary">
                      <Link href="/algorithms/linked-lists/intersection-of-linked-lists">
                        Open playground
                      </Link>
                    </Button>
                    <Button asChild size="xs" variant="outline">
                      <Link href="/docs/algorithms/linked-lists/intersection-of-linked-lists">
                        Read guide
                      </Link>
                    </Button>
                  </div>
                </Stack>
              </InsetPanel>
            </div>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}

export function ArrayVsLinkedListExplorer() {
  const [focus, setFocus] = useState<"access" | "memory" | "mutation">("access")

  return (
    <Card>
      <CardHeader>
        <div className="rabit-ll-stage-bar">
          <div>
            <Text as="h3" variant="card">
              Contiguous Arrays vs. Node-Based Linked Lists
            </Text>
            <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
              Compare addressing, pointer overhead, traversal cost, and mutation trade-offs.
            </Text>
          </div>
          <div className="rabit-ll-seg" role="group" aria-label="Comparison lens">
            {(
              [
                { id: "access", label: "Access & Traversal" },
                { id: "memory", label: "Memory & Cache" },
                { id: "mutation", label: "Insert / Delete" },
              ] as const
            ).map((tab) => (
              <Button
                key={tab.id}
                size="xs"
                variant={focus === tab.id ? "primary" : "ghost"}
                onClick={() => setFocus(tab.id)}
              >
                {tab.label}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rabit-ll-comparison-wrap">
          <Table className="rabit-ll-comparison-table" label="Arrays vs Linked Lists">
            <TableHeader>
              <TableRow>
                <TableCell header>Dimension</TableCell>
                <TableCell header>Contiguous Array</TableCell>
                <TableCell header>Singly Linked List</TableCell>
                <TableCell header>Doubly Linked List</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {focus === "access" && (
                <>
                  <TableRow>
                    <TableCell>Read index k</TableCell>
                    <TableCell>O(1) via B + k·w</TableCell>
                    <TableCell>Θ(k + 1) hops</TableCell>
                    <TableCell>Θ(min(k, n - 1 - k) + 1)*</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Forward traversal</TableCell>
                    <TableCell>Θ(n) sequential</TableCell>
                    <TableCell>Θ(n) via next</TableCell>
                    <TableCell>Θ(n) via next</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Backward traversal</TableCell>
                    <TableCell>Θ(n) index i--</TableCell>
                    <TableCell>O(n²) naive / O(n) aux stack</TableCell>
                    <TableCell>Θ(n) via tail.prev (O(1)/hop)</TableCell>
                  </TableRow>
                </>
              )}
              {focus === "memory" && (
                <>
                  <TableRow>
                    <TableCell>Placement</TableCell>
                    <TableCell>Single contiguous block</TableCell>
                    <TableCell>Noncontiguous heap nodes</TableCell>
                    <TableCell>Noncontiguous heap nodes</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Illustrative node bytes (4B int, 8B ref)</TableCell>
                    <TableCell>4 B/item + slack</TableCell>
                    <TableCell>16 B/node (4B pad + 8B ref)</TableCell>
                    <TableCell>24 B/node (4B pad + 16B refs)</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>CPU cache locality</TableCell>
                    <TableCell>High (prefetch friendly)</TableCell>
                    <TableCell>Low (pointer chasing)</TableCell>
                    <TableCell>Low (pointer chasing)</TableCell>
                  </TableRow>
                </>
              )}
              {focus === "mutation" && (
                <>
                  <TableRow>
                    <TableCell>Prepend at head</TableCell>
                    <TableCell>Θ(n) right shifts</TableCell>
                    <TableCell>O(1) head rewire</TableCell>
                    <TableCell>O(1) head &amp; prev rewire</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Delete given node ref</TableCell>
                    <TableCell>Θ(n - k) left shifts</TableCell>
                    <TableCell>Requires predecessor (Θ(n) unless known)</TableCell>
                    <TableCell>O(1) using node.prev &amp; node.next</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Dynamic resize</TableCell>
                    <TableCell>Amortized O(1), worst Θ(n)</TableCell>
                    <TableCell>O(1) per node allocation</TableCell>
                    <TableCell>O(1) per node allocation</TableCell>
                  </TableRow>
                </>
              )}
            </TableBody>
          </Table>
        </div>
        <Text
          variant="caption"
          style={{ marginTop: "0.55rem", display: "block", color: "var(--text-secondary)" }}
        >
          * Bidirectional min-hop lookup assumes both <code>head</code> and <code>tail</code> metadata plus known <code>size</code>.
        </Text>
      </CardContent>
    </Card>
  )
}

export function LinkedListMemoryCalculator() {
  const [kind, setKind] = useState<LinkedListKind>("singly")
  const [nodeCount, setNodeCount] = useState(8)
  const [refBytes, setRefBytes] = useState<4 | 8>(8)

  const breakdown = useMemo(
    () =>
      computeIllustrativeLinkedListMemory(kind, nodeCount, {
        valueBytes: 4,
        referenceBytes: refBytes,
        alignmentBytes: refBytes,
      }),
    [kind, nodeCount, refBytes],
  )

  const arrayBytes = nodeCount * 4

  return (
    <Card>
      <CardHeader>
        <Text as="h3" variant="card">
          Illustrative Node Memory Layout Calculator
        </Text>
        <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
          Explore educational struct sizing versus contiguous 4-byte integer arrays.
        </Text>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div className="rabit-ll-calc-controls">
            <div className="rabit-ll-seg" role="group" aria-label="Topology selector">
              {LINKED_LIST_KINDS.map((k) => (
                <Button
                  key={k.id}
                  size="xs"
                  variant={kind === k.id ? "primary" : "ghost"}
                  onClick={() => setKind(k.id)}
                >
                  {k.shortLabel}
                </Button>
              ))}
            </div>

            <div className="rabit-ll-seg" role="group" aria-label="Pointer architecture">
              <Button
                size="xs"
                variant={refBytes === 8 ? "primary" : "ghost"}
                onClick={() => setRefBytes(8)}
              >
                64-bit ptr (8B)
              </Button>
              <Button
                size="xs"
                variant={refBytes === 4 ? "primary" : "ghost"}
                onClick={() => setRefBytes(4)}
              >
                32-bit ptr (4B)
              </Button>
            </div>

            <label className="rabit-ll-slider-label">
              <span>Nodes (n = {nodeCount})</span>
              <input
                type="range"
                min={0}
                max={64}
                value={nodeCount}
                onChange={(e) => setNodeCount(Number(e.target.value))}
              />
            </label>
          </div>

          <div className="rabit-ll-calc-kpis">
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Per-node layout</span>
              <strong className="rabit-ll-kpi-value">{breakdown.bytesPerNode} B</strong>
            </div>
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Value / Padding / Refs</span>
              <strong className="rabit-ll-kpi-value">
                {breakdown.valueStorageBytes}B / {breakdown.paddingStorageBytes}B /{" "}
                {breakdown.referenceStorageBytes}B
              </strong>
            </div>
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Total node bytes</span>
              <strong className="rabit-ll-kpi-value">{breakdown.totalNodeStorageBytes} B</strong>
            </div>
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">vs. Array (4B int)</span>
              <strong className="rabit-ll-kpi-value">{arrayBytes} B</strong>
            </div>
          </div>

          <InlineMessage variant="note">
            Illustrative educational model only — excludes VM object headers, heap allocator headers,
            fragmentation, and runtime GC metadata.
          </InlineMessage>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function LinkedListIndexedAccessExplorer() {
  const [targetIndex, setTargetIndex] = useState(3)
  const list = useMemo(
    () =>
      createLinkedListState({
        values: [14, 27, 42, 58, 73, 91],
        kind: "singly",
        seed: 20401,
      }).state,
    [],
  )

  const chain: { id: string; value: number; address: number }[] = []
  let cursor = list.head
  while (cursor && chain.length < 16) {
    const node = list.nodes[cursor]
    if (!node) break
    chain.push({
      id: node.id,
      value: node.value,
      address: node.simulatedAddress,
    })
    cursor = node.next
  }

  const clampedK = Math.min(Math.max(0, targetIndex), chain.length - 1)
  const targetNode = chain[clampedK]
  const hopsRequired = clampedK
  const baseArrayAddr = 0x1000
  const computedArrayAddr = baseArrayAddr + clampedK * 4

  return (
    <Card>
      <CardHeader>
        <Text as="h3" variant="card">
          Why Linked Lists Lack O(1) Indexed Access
        </Text>
        <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
          Select target position k to compare arithmetic address computation with pointer hopping.
        </Text>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div className="rabit-ll-seg" role="group" aria-label="Target index k">
            {chain.map((node, idx) => (
              <Button
                key={node.id}
                size="xs"
                variant={clampedK === idx ? "primary" : "ghost"}
                onClick={() => setTargetIndex(idx)}
              >
                k = {idx} ({node.id}: {node.value})
              </Button>
            ))}
          </div>

          <div className="rabit-ll-calc-kpis">
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Array address formula</span>
              <strong className="rabit-ll-kpi-value">
                {formatSimulatedAddress(baseArrayAddr)} + {clampedK}·4 ={" "}
                {formatSimulatedAddress(computedArrayAddr)}
              </strong>
            </div>
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Simulated node address</span>
              <strong className="rabit-ll-kpi-value">
                {targetNode ? formatSimulatedAddress(targetNode.address) : "null"}
              </strong>
            </div>
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Pointer hops needed</span>
              <strong className="rabit-ll-kpi-value">
                {hopsRequired} hops ({clampedK + 1} node visits)
              </strong>
            </div>
          </div>

          <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
            Path from head:{" "}
            <code>
              {chain
                .slice(0, clampedK + 1)
                .map((n) => `${n.id}(${formatSimulatedAddress(n.address)})`)
                .join(" -> ")}
            </code>
          </Text>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function LinkedListKnowledgeChecks() {
  const [selected, setSelected] = useState<Record<string, number>>({})

  return (
    <Stack gap={12}>
      {LINKED_LIST_TRAVERSAL_KNOWLEDGE_CHECKS.map((q, idx) => {
        const chosen = selected[q.id]
        const answered = chosen !== undefined
        const isCorrect = chosen === q.correctIndex

        return (
          <Card key={q.id}>
            <CardHeader>
              <Text as="h4" variant="subsection">
                Check {idx + 1}: {q.prompt}
              </Text>
            </CardHeader>
            <CardContent>
              <Stack gap={8}>
                <div className="rabit-ll-quiz-options">
                  {q.options.map((option, optIdx) => {
                    const isPicked = chosen === optIdx
                    return (
                      <Button
                        key={option}
                        size="sm"
                        variant={isPicked ? "primary" : "outline"}
                        onClick={() =>
                          setSelected((prev) => ({ ...prev, [q.id]: optIdx }))
                        }
                      >
                        {option}
                      </Button>
                    )
                  })}
                </div>
                {answered && (
                  <InlineMessage variant={isCorrect ? "success" : "warning"}>
                    <strong>{isCorrect ? "Correct:" : "Review:"}</strong> {q.explanation}
                  </InlineMessage>
                )}
              </Stack>
            </CardContent>
          </Card>
        )
      })}
    </Stack>
  )
}

export function LinkedListOperationsComparison() {
  return (
    <Card>
      <CardHeader>
        <Text as="h3" variant="card">
          Linked List Operations Comparison (Singly vs. Doubly)
        </Text>
        <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
          Bounds assume validated input with maintained head and tail metadata, separate from trace construction.
        </Text>
      </CardHeader>
      <CardContent>
        <div className="rabit-ll-comparison-wrap">
          <Table className="rabit-ll-comparison-table" label="Linked list operations compared">
            <TableHeader>
              <TableRow>
                <TableCell header>Operation</TableCell>
                <TableCell header>Singly Linked</TableCell>
                <TableCell header>Doubly Linked</TableCell>
                <TableCell header>Alloc / Release</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>Insert at head</TableCell>
                <TableCell>Θ(1)</TableCell>
                <TableCell>Θ(1)</TableCell>
                <TableCell>+1 alloc / 0 release</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Insert at tail</TableCell>
                <TableCell>Θ(1)*</TableCell>
                <TableCell>Θ(1)</TableCell>
                <TableCell>+1 alloc / 0 release</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Insert after / before known node</TableCell>
                <TableCell>Θ(1) / O(n)</TableCell>
                <TableCell>Θ(1) / Θ(1)</TableCell>
                <TableCell>+1 alloc / 0 release</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Delete head / tail</TableCell>
                <TableCell>Θ(1) / Θ(n)</TableCell>
                <TableCell>Θ(1) / Θ(1)</TableCell>
                <TableCell>0 alloc / +1 release</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Delete known node / all matches</TableCell>
                <TableCell>O(n) / Θ(n)</TableCell>
                <TableCell>Θ(1) / Θ(n)</TableCell>
                <TableCell>0 alloc / +m release</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Iterative reversal</TableCell>
                <TableCell>Θ(n) · Θ(1) aux</TableCell>
                <TableCell>Θ(n) · Θ(1) aux</TableCell>
                <TableCell>0 alloc / 0 release</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Recursive singly reversal</TableCell>
                <TableCell>Θ(n) · Θ(n) stack</TableCell>
                <TableCell>— (linear singly)</TableCell>
                <TableCell>0 alloc / 0 release</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Find middle node</TableCell>
                <TableCell>Θ(n) · Θ(1) aux</TableCell>
                <TableCell>Θ(n) · Θ(1) aux</TableCell>
                <TableCell>0 alloc / 0 write</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Floyd cycle detection</TableCell>
                <TableCell>Θ(μ + λ) · Θ(1) aux</TableCell>
                <TableCell>Θ(μ + λ) · Θ(1) aux</TableCell>
                <TableCell>0 alloc / 0 write</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Cycle removal repair</TableCell>
                <TableCell>Θ(μ + λ) · Θ(1) aux</TableCell>
                <TableCell>Rejected cleanly</TableCell>
                <TableCell>0 alloc / 1 write</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Merge sorted lists</TableCell>
                <TableCell>Θ(m + n) · Θ(1) iter</TableCell>
                <TableCell>Linear singly only</TableCell>
                <TableCell>0 alloc / c writes</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Remove Nth from end</TableCell>
                <TableCell>Θ(L + 1) · Θ(1) aux</TableCell>
                <TableCell>Linear singly only</TableCell>
                <TableCell>1 release / 0–1 write</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Intersection detection</TableCell>
                <TableCell>Θ(m + n) · Θ(1) switch</TableCell>
                <TableCell>Linear singly only</TableCell>
                <TableCell>0 alloc / 0 writes</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}

export function LinkedListMutationKnowledgeChecks({
  algorithmKind,
}: {
  algorithmKind: "insertion" | "deletion" | "reversal"
}) {
  const [selected, setSelected] = useState<Record<string, number>>({})
  const questions =
    algorithmKind === "insertion"
      ? LINKED_LIST_INSERTION_KNOWLEDGE_CHECKS
      : algorithmKind === "deletion"
        ? LINKED_LIST_DELETION_KNOWLEDGE_CHECKS
        : LINKED_LIST_REVERSAL_KNOWLEDGE_CHECKS

  return (
    <Stack gap={12}>
      {questions.map((q, idx) => {
        const chosen = selected[q.id]
        const answered = chosen !== undefined
        const isCorrect = chosen === q.correctIndex

        return (
          <Card key={q.id}>
            <CardHeader>
              <Text as="h4" variant="subsection">
                Check {idx + 1}: {q.prompt}
              </Text>
            </CardHeader>
            <CardContent>
              <Stack gap={8}>
                <div className="rabit-ll-quiz-options">
                  {q.options.map((option, optIdx) => (
                    <Button
                      key={option}
                      size="sm"
                      variant={chosen === optIdx ? "primary" : "outline"}
                      onClick={() => setSelected((prev) => ({ ...prev, [q.id]: optIdx }))}
                    >
                      {option}
                    </Button>
                  ))}
                </div>
                {answered && (
                  <InlineMessage variant={isCorrect ? "success" : "warning"}>
                    <strong>{isCorrect ? "Correct:" : "Review:"}</strong> {q.explanation}
                  </InlineMessage>
                )}
              </Stack>
            </CardContent>
          </Card>
        )
      })}
    </Stack>
  )
}

export function LinkedListModularArithmeticExplorer() {
  const [mu, setMu] = useState(2)
  const [lambda, setLambda] = useState(4)
  const math = useMemo(() => computeModularCycleMath(mu, lambda), [lambda, mu])

  return (
    <Card>
      <CardHeader>
        <Text as="h3" variant="card">
          Interactive Modular Rendezvous Calculator (μ = {mu}, λ = {lambda})
        </Text>
        <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
          Observe why the meeting step t = ceil(μ / λ)·λ guarantees μ + (t − μ) ≡ 0 (mod λ).
        </Text>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div className="rabit-ll-lab-controls">
            <label className="rabit-ll-slider-label">
              <span>Prefix length μ = {mu}</span>
              <input
                type="range"
                min={0}
                max={12}
                value={mu}
                onChange={(e) => setMu(Number(e.target.value))}
              />
            </label>
            <label className="rabit-ll-slider-label">
              <span>Cycle length λ = {lambda}</span>
              <input
                type="range"
                min={1}
                max={12}
                value={lambda}
                onChange={(e) => setLambda(Number(e.target.value))}
              />
            </label>
          </div>
          <div className="rabit-ll-kpi-strip">
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Meeting step t</span>
              <strong className="rabit-ll-kpi-value">{math.firstMeetingIteration}</strong>
            </div>
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Slow / Fast distance</span>
              <strong className="rabit-ll-kpi-value">
                {math.slowDistanceAtMeeting} / {math.fastDistanceAtMeeting}
              </strong>
            </div>
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Cycle offset (t - μ) mod λ</span>
              <strong className="rabit-ll-kpi-value">{math.meetingOffset}</strong>
            </div>
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function LinkedListPointerAnalysisKnowledgeChecks({
  algorithmKind,
}: {
  algorithmKind: "find-middle-node" | "cycle-detection" | "cycle-removal"
}) {
  const [selected, setSelected] = useState<Record<string, number>>({})
  const questions =
    algorithmKind === "find-middle-node"
      ? FIND_MIDDLE_NODE_KNOWLEDGE_CHECKS
      : algorithmKind === "cycle-detection"
        ? CYCLE_DETECTION_KNOWLEDGE_CHECKS
        : CYCLE_REMOVAL_KNOWLEDGE_CHECKS

  return (
    <Stack gap={12}>
      {questions.map((q, idx) => {
        const chosen = selected[q.id]
        const answered = chosen !== undefined
        const isCorrect = chosen === q.correctIndex

        return (
          <Card key={q.id}>
            <CardHeader>
              <Text as="h4" variant="subsection">
                Check {idx + 1}: {q.prompt}
              </Text>
            </CardHeader>
            <CardContent>
              <Stack gap={8}>
                <div className="rabit-ll-quiz-options">
                  {q.options.map((option, optIdx) => (
                    <Button
                      key={option}
                      size="sm"
                      variant={chosen === optIdx ? "primary" : "outline"}
                      onClick={() => setSelected((prev) => ({ ...prev, [q.id]: optIdx }))}
                    >
                      {option}
                    </Button>
                  ))}
                </div>
                {answered && (
                  <InlineMessage variant={isCorrect ? "success" : "warning"}>
                    <strong>{isCorrect ? "Correct:" : "Review:"}</strong> {q.explanation}
                  </InlineMessage>
                )}
              </Stack>
            </CardContent>
          </Card>
        )
      })}
    </Stack>
  )
}

export function LinkedListIntersectionExplorer() {
  const [pLen, setPLen] = useState(2)
  const [qLen, setQLen] = useState(3)
  const [sLen, setSLen] = useState(2)
  const equalPrefix = pLen === qLen
  const iterations = equalPrefix ? pLen : pLen + qLen + sLen + 1
  const switches = equalPrefix ? 0 : 2
  const reads = equalPrefix ? 2 * pLen : 2 * iterations - 2

  return (
    <Card>
      <CardHeader>
        <Text as="h3" variant="card">
          Interactive Distance Equalization Lab (p = {pLen}, q = {qLen}, s = {sLen})
        </Text>
        <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
          Explore exact pointer-switching iteration, comparison, and next-read counts across equal, unequal, and disjoint branches.
        </Text>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div className="rabit-ll-lab-controls">
            <label className="rabit-ll-slider-label">
              <span>Exclusive prefix p = {pLen}</span>
              <input
                type="range"
                min={0}
                max={16}
                value={pLen}
                onChange={(e) => setPLen(Number(e.target.value))}
              />
            </label>
            <label className="rabit-ll-slider-label">
              <span>Exclusive prefix q = {qLen}</span>
              <input
                type="range"
                min={0}
                max={16}
                value={qLen}
                onChange={(e) => setQLen(Number(e.target.value))}
              />
            </label>
            <label className="rabit-ll-slider-label">
              <span>Shared suffix s = {sLen}</span>
              <input
                type="range"
                min={0}
                max={16}
                value={sLen}
                onChange={(e) => setSLen(Number(e.target.value))}
              />
            </label>
          </div>
          <div className="rabit-ll-kpi-strip">
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Loop iterations t</span>
              <strong className="rabit-ll-kpi-value">{iterations}</strong>
            </div>
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Identity cmps</span>
              <strong className="rabit-ll-kpi-value">{iterations + 1}</strong>
            </div>
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Switches / Reads</span>
              <strong className="rabit-ll-kpi-value">
                {switches} sw · {reads} reads
              </strong>
            </div>
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

export function LinkedListMultiListKnowledgeChecks({
  algorithmKind,
}: {
  algorithmKind:
    | "merge-sorted-linked-lists"
    | "remove-nth-node-from-end"
    | "intersection-of-linked-lists"
}) {
  const [selected, setSelected] = useState<Record<string, number>>({})
  const questions =
    algorithmKind === "merge-sorted-linked-lists"
      ? MERGE_SORTED_KNOWLEDGE_CHECKS
      : algorithmKind === "remove-nth-node-from-end"
        ? REMOVE_NTH_KNOWLEDGE_CHECKS
        : INTERSECTION_KNOWLEDGE_CHECKS

  return (
    <Stack gap={12}>
      {questions.map((q, idx) => {
        const chosen = selected[q.id]
        const answered = chosen !== undefined
        const isCorrect = chosen === q.correctIndex

        return (
          <Card key={q.id}>
            <CardHeader>
              <Text as="h4" variant="subsection">
                Check {idx + 1}: {q.prompt}
              </Text>
            </CardHeader>
            <CardContent>
              <Stack gap={8}>
                <div className="rabit-ll-quiz-options">
                  {q.options.map((option, optIdx) => (
                    <Button
                      key={option}
                      size="sm"
                      variant={chosen === optIdx ? "primary" : "outline"}
                      onClick={() => setSelected((prev) => ({ ...prev, [q.id]: optIdx }))}
                    >
                      {option}
                    </Button>
                  ))}
                </div>
                {answered && (
                  <InlineMessage variant={isCorrect ? "success" : "warning"}>
                    <strong>{isCorrect ? "Correct:" : "Review:"}</strong> {q.explanation}
                  </InlineMessage>
                )}
              </Stack>
            </CardContent>
          </Card>
        )
      })}
    </Stack>
  )
}
