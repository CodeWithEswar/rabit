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
  Input,
  InsetPanel,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Text,
} from "@rabit/ui"
import { useMemo, useState } from "react"
export { LinkedListsDirectory } from "./linked-list-category-hub"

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
  const [valueBytes, setValueBytes] = useState<4 | 8 | 16>(4)
  const [refBytes, setRefBytes] = useState<4 | 8>(8)
  const [overheadBytes, setOverheadBytes] = useState<0 | 8 | 16>(0)
  const [alignMode, setAlignMode] = useState<"auto" | "compact">("auto")

  const breakdown = useMemo(
    () =>
      computeIllustrativeLinkedListMemory(kind, nodeCount, {
        valueBytes,
        referenceBytes: refBytes,
        alignmentBytes: alignMode === "auto" ? refBytes : 1,
      }),
    [alignMode, kind, nodeCount, refBytes, valueBytes],
  )

  const overheadTotalBytes = nodeCount * overheadBytes
  const totalBytes = breakdown.totalNodeStorageBytes + overheadTotalBytes
  const arrayBytes = nodeCount * valueBytes
  const nonPayloadBytes = Math.max(0, totalBytes - breakdown.valueStorageBytes)
  const overheadSharePct = totalBytes > 0 ? Math.round((nonPayloadBytes / totalBytes) * 100) : 0

  return (
    <Card data-testid="linked-list-memory-calculator">
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <div>
            <Text as="h3" variant="card">
              Illustrative Node Memory Layout Calculator
            </Text>
            <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
              Explore educational payload, reference, metadata, and alignment bytes vs. contiguous arrays.
            </Text>
          </div>
          <Badge tone="note">Theoretical Model</Badge>
        </div>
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

            <div className="rabit-ll-seg" role="group" aria-label="Payload width">
              {([4, 8, 16] as const).map((v) => (
                <Button
                  key={v}
                  size="xs"
                  variant={valueBytes === v ? "primary" : "ghost"}
                  onClick={() => setValueBytes(v)}
                >
                  Val {v}B
                </Button>
              ))}
            </div>

            <div className="rabit-ll-seg" role="group" aria-label="Per-node metadata overhead">
              {([0, 8, 16] as const).map((h) => (
                <Button
                  key={h}
                  size="xs"
                  variant={overheadBytes === h ? "primary" : "ghost"}
                  onClick={() => setOverheadBytes(h)}
                >
                  Header {h}B
                </Button>
              ))}
            </div>

            <div className="rabit-ll-seg" role="group" aria-label="Alignment padding rule">
              <Button
                size="xs"
                variant={alignMode === "auto" ? "primary" : "ghost"}
                onClick={() => setAlignMode("auto")}
              >
                Aligned ({refBytes}B)
              </Button>
              <Button
                size="xs"
                variant={alignMode === "compact" ? "primary" : "ghost"}
                onClick={() => setAlignMode("compact")}
              >
                Packed (0B pad)
              </Button>
            </div>

            <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap", alignItems: "center" }}>
              {[8, 32, 100].map((presetN) => (
                <Button
                  key={presetN}
                  size="xs"
                  variant={nodeCount === presetN ? "primary" : "outline"}
                  onClick={() => setNodeCount(presetN)}
                >
                  n = {presetN}
                </Button>
              ))}
            </div>

            <label className="rabit-ll-slider-label">
              <span>Nodes (n = {nodeCount})</span>
              <input
                type="range"
                min={0}
                max={100}
                value={nodeCount}
                onChange={(e) => setNodeCount(Number(e.target.value))}
              />
            </label>
          </div>

          <div className="rabit-ll-calc-kpis">
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Per-node layout</span>
              <strong className="rabit-ll-kpi-value">{breakdown.bytesPerNode + overheadBytes} B</strong>
            </div>
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Payload / Refs / Header / Pad</span>
              <strong className="rabit-ll-kpi-value">
                {breakdown.valueStorageBytes}B / {breakdown.referenceStorageBytes}B /{" "}
                {overheadTotalBytes}B / {breakdown.paddingStorageBytes}B
              </strong>
            </div>
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Total node bytes</span>
              <strong className="rabit-ll-kpi-value">{totalBytes} B</strong>
            </div>
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">Non-payload overhead</span>
              <strong className="rabit-ll-kpi-value">{overheadSharePct}%</strong>
            </div>
            <div className="rabit-ll-kpi-card">
              <span className="rabit-ll-kpi-label">vs. Array ({valueBytes}B/item)</span>
              <strong className="rabit-ll-kpi-value">
                {arrayBytes} B ({arrayBytes > 0 ? (totalBytes / arrayBytes).toFixed(1) : "0"}×)
              </strong>
            </div>
          </div>

          <InlineMessage variant="note">
            Theoretical model only — illustrates struct field alignment, pointer ratio, and optional allocator header cost without measuring VM runtime JS/JVM heap objects.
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

interface MemoryDiagramRow {
  id: string
  value: number
  address: string
  next: string
  prev: string
  status: "active" | "allocated" | "detached" | "released" | "shared"
  role?: string
}

const MEMORY_DIAGRAM_SCENARIOS: Readonly<
  Record<
    "linear" | "noncontiguous" | "spliced" | "detached-released" | "shared-alias",
    { label: string; description: string; rows: readonly MemoryDiagramRow[] }
  >
> = {
  linear: {
    label: "1. Linear Allocation",
    description: "Four singly linked nodes reachable via head = N1 and tail = N4 -> null.",
    rows: [
      { id: "N1", value: 10, address: "0x1040", next: "N2", prev: "—", status: "active", role: "head" },
      { id: "N2", value: 20, address: "0x1088", next: "N3", prev: "—", status: "active" },
      { id: "N3", value: 30, address: "0x10C0", next: "N4", prev: "—", status: "active" },
      { id: "N4", value: 40, address: "0x1108", next: "null", prev: "—", status: "active", role: "tail" },
    ],
  },
  noncontiguous: {
    label: "2. Noncontiguous Heap",
    description: "Logical sequence N1 → N2 → N3 → N4 traverses backward & jumping simulated heap blocks.",
    rows: [
      { id: "N3", value: 30, address: "0x1018", next: "N4", prev: "—", status: "active" },
      { id: "N1", value: 10, address: "0x1090", next: "N2", prev: "—", status: "active", role: "head" },
      { id: "N4", value: 40, address: "0x1148", next: "null", prev: "—", status: "active", role: "tail" },
      { id: "N2", value: 20, address: "0x12A0", next: "N3", prev: "—", status: "active" },
    ],
  },
  spliced: {
    label: "3. Inserted Node Splice",
    description: "New node N5 (25) enters at fresh address 0x1300; N1..N4 keep original IDs and addresses unchanged.",
    rows: [
      { id: "N1", value: 10, address: "0x1040", next: "N2", prev: "—", status: "active", role: "head" },
      { id: "N2", value: 20, address: "0x1088", next: "N5", prev: "—", status: "active" },
      { id: "N5", value: 25, address: "0x1300", next: "N3", prev: "—", status: "allocated", role: "inserted" },
      { id: "N3", value: 30, address: "0x10C0", next: "N4", prev: "—", status: "active" },
      { id: "N4", value: 40, address: "0x1108", next: "null", prev: "—", status: "active", role: "tail" },
    ],
  },
  "detached-released": {
    label: "4. Detached & Released",
    description: "N2 was unlinked (N1.next = N3) and moved to simulated release history while N1, N3 retain identities.",
    rows: [
      { id: "N1", value: 10, address: "0x1040", next: "N3", prev: "—", status: "active", role: "head" },
      { id: "N2", value: 20, address: "0x1088", next: "null", prev: "—", status: "released", role: "released" },
      { id: "N3", value: 30, address: "0x10C0", next: "null", prev: "—", status: "active", role: "tail" },
    ],
  },
  "shared-alias": {
    label: "5. Y-Shared Aliasing",
    description: "Exclusive prefixes A (A1) and B (B1, B2) share common node identities C1 (8) → C2 (9) downstream.",
    rows: [
      { id: "A1", value: 4, address: "0x1040", next: "C1", prev: "—", status: "active", role: "headA" },
      { id: "B1", value: 5, address: "0x1120", next: "B2", prev: "—", status: "active", role: "headB" },
      { id: "B2", value: 6, address: "0x1188", next: "C1", prev: "—", status: "active" },
      { id: "C1", value: 8, address: "0x1240", next: "C2", prev: "—", status: "shared", role: "intersection" },
      { id: "C2", value: 9, address: "0x1298", next: "null", prev: "—", status: "shared", role: "shared tail" },
    ],
  },
}

export function LinkedListMemoryDiagram() {
  const [scenario, setScenario] =
    useState<keyof typeof MEMORY_DIAGRAM_SCENARIOS>("noncontiguous")
  const [selectedId, setSelectedId] = useState<string>("N2")
  const active = MEMORY_DIAGRAM_SCENARIOS[scenario]

  return (
    <Card variant="framed" data-testid="linked-list-memory-diagram">
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "1rem" }}>
            Logical Chain ↔ Simulated Memory Inspector
          </strong>
          <Badge tone="information">Identity &amp; Address Sync</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
            {(Object.keys(MEMORY_DIAGRAM_SCENARIOS) as (keyof typeof MEMORY_DIAGRAM_SCENARIOS)[]).map(
              (key) => (
                <Button
                  key={key}
                  size="xs"
                  variant={scenario === key ? "primary" : "outline"}
                  onClick={() => {
                    setScenario(key)
                    setSelectedId(MEMORY_DIAGRAM_SCENARIOS[key].rows[0]?.id ?? "N1")
                  }}
                >
                  {MEMORY_DIAGRAM_SCENARIOS[key].label}
                </Button>
              ),
            )}
          </div>

          <Text variant="caption" style={{ color: "var(--text-secondary)" }}>
            {active.description} Click any logical node or physical row to synchronize selection.
          </Text>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.5rem",
              alignItems: "center",
              padding: "0.75rem",
              borderRadius: 10,
              border: "1px solid var(--border)",
            }}
          >
            {active.rows.map((row) => (
              <Button
                key={`logical-${row.id}`}
                size="sm"
                variant={selectedId === row.id ? "primary" : "outline"}
                onClick={() => setSelectedId(row.id)}
                style={{
                  borderStyle: row.status === "released" ? "dashed" : "solid",
                  opacity: row.status === "released" ? 0.72 : 1,
                }}
              >
                {row.id} ({row.value}) → {row.next}
              </Button>
            ))}
          </div>

          <div className="rabit-algo-matrix-scroll">
            <Table label="Synchronized simulated heap node table">
              <TableHeader>
                <TableRow>
                  <TableCell header>NodeId</TableCell>
                  <TableCell header>Address</TableCell>
                  <TableCell header>Payload</TableCell>
                  <TableCell header>next ref</TableCell>
                  <TableCell header>Status / Role</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {active.rows.map((row) => {
                  const isSel = selectedId === row.id
                  return (
                    <TableRow
                      key={`mem-${row.id}`}
                      onClick={() => setSelectedId(row.id)}
                      style={{
                        cursor: "pointer",
                        background: isSel ? "var(--surface-elevated)" : undefined,
                      }}
                    >
                      <TableCell>
                        <strong>{row.id}</strong>
                      </TableCell>
                      <TableCell>
                        <code>{row.address}</code>
                      </TableCell>
                      <TableCell>{row.value}</TableCell>
                      <TableCell>
                        <code>{row.next}</code>
                      </TableCell>
                      <TableCell>
                        <Badge
                          tone={
                            row.status === "shared" || row.status === "allocated"
                              ? "success"
                              : row.status === "released"
                                ? "warning"
                                : "note"
                          }
                        >
                          {row.role ?? row.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </Stack>
      </CardContent>
    </Card>
  )
}

function buildTopologyPreview(draftValues: string, kind: LinkedListKind) {
  const tokens = draftValues
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
  if (tokens.length === 0) {
    return {
      parsed: { ok: true as const, values: [] as number[] },
      preview: createLinkedListState({ values: [], kind, seed: 20411 }),
    }
  }
  if (tokens.length > 10) {
    return {
      parsed: { ok: false as const, error: "Preview supports up to 10 integers cleanly." },
      preview: null,
    }
  }
  const nums: number[] = []
  for (const tok of tokens) {
    if (!/^-?\d+$/.test(tok)) {
      return {
        parsed: { ok: false as const, error: `Invalid integer token "${tok}".` },
        preview: null,
      }
    }
    const n = Number(tok)
    if (n < -999 || n > 999) {
      return {
        parsed: { ok: false as const, error: `Value ${n} must stay between -999 and 999.` },
        preview: null,
      }
    }
    nums.push(n)
  }
  return {
    parsed: { ok: true as const, values: nums },
    preview: createLinkedListState({ values: nums, kind, seed: 20411 }),
  }
}

export function LinkedListTopologyExplorer() {
  const [kind, setKind] = useState<LinkedListKind>("singly")
  const [draftValues, setDraftValues] = useState("10, 20, 30, 40")

  const { parsed, preview } = useMemo(
    () => buildTopologyPreview(draftValues, kind),
    [draftValues, kind],
  )

  const supportsPrev = kind === "doubly" || kind === "circular-doubly"
  const isCircular = kind === "circular-singly" || kind === "circular-doubly"

  return (
    <Card variant="framed" data-testid="linked-list-topology-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "1rem" }}>
            Linked List Topology &amp; Invariant Explorer
          </strong>
          <Badge tone="note">Immutable preview builder</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {LINKED_LIST_KINDS.map((k) => (
              <Button
                key={k.id}
                size="xs"
                variant={kind === k.id ? "primary" : "outline"}
                onClick={() => setKind(k.id)}
              >
                {k.label}
              </Button>
            ))}
          </div>

          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
            <Input
              aria-label="Custom preview integer list"
              value={draftValues}
              onChange={(e) => setDraftValues(e.target.value)}
              placeholder="e.g. 10, 20, 30, 40"
              style={{ flex: "1 1 220px" }}
            />
            <Button size="xs" variant="outline" onClick={() => setDraftValues("42")}>
              Singleton [42]
            </Button>
            <Button size="xs" variant="outline" onClick={() => setDraftValues("")}>
              Empty []
            </Button>
          </div>

          {!parsed.ok && (
            <InlineMessage variant="warning">{parsed.error}</InlineMessage>
          )}

          <div className="rabit-algo-stat-grid">
            <div className="rabit-algo-stat-card">
              <span className="rabit-algo-kicker">Tail termination</span>
              <strong>{isCircular ? "tail.next === head" : "tail.next === null"}</strong>
            </div>
            <div className="rabit-algo-stat-card">
              <span className="rabit-algo-kicker">Backward prev links</span>
              <strong>{supportsPrev ? (isCircular ? "head.prev === tail" : "head.prev === null") : "Unsupported"}</strong>
            </div>
            <div className="rabit-algo-stat-card">
              <span className="rabit-algo-kicker">Traversal loop</span>
              <strong>{isCircular ? "do ... while (c !== entry)" : "while (c !== null)"}</strong>
            </div>
          </div>

          {preview && (
            <div className="rabit-algo-matrix-scroll">
              <Table label="Live topology node reference table">
                <TableHeader>
                  <TableRow>
                    <TableCell header>NodeId</TableCell>
                    <TableCell header>Value</TableCell>
                    <TableCell header>Address</TableCell>
                    <TableCell header>next</TableCell>
                    {supportsPrev && <TableCell header>prev</TableCell>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.orderedNodeIds.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={supportsPrev ? 5 : 4}>
                        Empty list: <code>head = null</code>, <code>tail = null</code>, <code>size = 0</code>
                      </TableCell>
                    </TableRow>
                  ) : (
                    preview.orderedNodeIds.map((id) => {
                      const node = preview.state.nodes[id]!
                      return (
                        <TableRow key={id}>
                          <TableCell><strong>{node.id}</strong></TableCell>
                          <TableCell>{node.value}</TableCell>
                          <TableCell><code>{formatSimulatedAddress(node.simulatedAddress)}</code></TableCell>
                          <TableCell><code>{node.next ?? "null"}</code></TableCell>
                          {supportsPrev && (
                            <TableCell><code>{node.prev ?? "null"}</code></TableCell>
                          )}
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

const POINTER_PATTERNS = [
  {
    id: "single",
    label: "1. Single Cursor",
    pointers: "current",
    invariant: "Reads current.value BEFORE assigning current = current.next",
    guard: "while (current !== null) on linear; do ... while (current !== entry) on circular",
    pitfall: "Running null-only loop on circular list hangs infinitely.",
  },
  {
    id: "prev-cur-next",
    label: "2. Prev / Cur / Next",
    pointers: "previous, current, nextNode",
    invariant: "Caches nextNode = cur.next BEFORE setting cur.next = previous",
    guard: "Returns previous as new head once current === null",
    pitfall: "Overwriting cur.next first drops the entire suffix chain.",
  },
  {
    id: "slow-fast",
    label: "3. Slow (1x) / Fast (2x)",
    pointers: "slow (+1), fast (+2 via cached fast.next)",
    invariant: "After step k: d_fast = 2 * d_slow",
    guard: "Upper middle: fast && fast.next; Lower middle: fast.next && fast.next.next",
    pitfall: "Calling fast.next.next without confirming fast !== null crashes on even lengths.",
  },
  {
    id: "floyd",
    label: "4. Floyd Seeker",
    pointers: "slow, fast, seeker",
    invariant: "μ + (t - μ) ≡ 0 (mod λ) aligns seeker@head with slow@meeting at entry",
    guard: "Phase 1 stops on slow === fast; Phase 2 steps seeker & slow 1x until identical NodeId",
    pitfall: "Assuming Phase 1 meeting node equals cycle entry or closing predecessor.",
  },
  {
    id: "fixed-gap",
    label: "5. Fixed-Gap (N+1)",
    pointers: "dummy, slow, fast",
    invariant: "distance(slow, fast) === N + 1 keeps slow directly on target predecessor",
    guard: "Validate premature fast === null during setup to reject N > length safely",
    pitfall: "Starting without dummy sentinel breaks head removal when N === L.",
  },
  {
    id: "dual-merge",
    label: "6. Dual-List Merge",
    pointers: "dummy, tail, curA, curB",
    invariant: "Pick A when curA.value <= curB.value; sorted merged prefix ends at tail",
    guard: "Loop while (curA && curB); tail.next = curA ?? curB finishes suffix in Θ(1)",
    pitfall: "Using strict < drops duplicate A-before-B tie stability.",
  },
  {
    id: "switching",
    label: "7. Pointer Switching",
    pointers: "ptrA, ptrB",
    invariant: "Total steps equalizes p + s + q (+1 null switch); meets at C1 or null",
    guard: "ptrA = ptrA === null ? headB : ptrA.next (MUST visit null first!)",
    pitfall: "Matching equal values or skipping null turns disjoint chains infinite.",
  },
] as const

export function LinkedListPointerTechniqueExplorer() {
  const [selectedId, setSelectedId] = useState<string>("floyd")
  const active = POINTER_PATTERNS.find((p) => p.id === selectedId) ?? POINTER_PATTERNS[0]

  return (
    <Card variant="framed" data-testid="linked-list-pointer-technique-explorer">
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "1rem" }}>
            7 Core Linked List Pointer Invariant Patterns
          </strong>
          <Badge tone="note">Pattern taxonomy</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Stack gap={12}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
            {POINTER_PATTERNS.map((p) => (
              <Button
                key={p.id}
                size="xs"
                variant={selectedId === p.id ? "primary" : "outline"}
                onClick={() => setSelectedId(p.id)}
              >
                {p.label}
              </Button>
            ))}
          </div>

          <InsetPanel style={{ padding: "0.85rem" }}>
            <Stack gap={8}>
              <Text variant="small" style={{ margin: 0 }}>
                <strong>Pointers:</strong> <code>{active.pointers}</code>
              </Text>
              <Text variant="small" style={{ margin: 0 }}>
                <strong>Invariant:</strong> {active.invariant}
              </Text>
              <Text variant="small" style={{ margin: 0 }}>
                <strong>Termination &amp; Bounds Guard:</strong> {active.guard}
              </Text>
              <Text variant="caption" style={{ margin: 0, color: "var(--text-secondary)" }}>
                <strong>Classic Bug Trap:</strong> {active.pitfall}
              </Text>
            </Stack>
          </InsetPanel>
        </Stack>
      </CardContent>
    </Card>
  )
}
