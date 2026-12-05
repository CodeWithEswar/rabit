import {
  applyUniversalEvent,
  generateExecutionTrace,
} from "@rabit/algorithm-engine"
import {
  Card,
  CardContent,
  CardHeader,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
  Text,
} from "@rabit/ui"
import { buildAlgorithmInputForDoc, resolveValidatedAlgorithm } from "./helpers"

export function ExecutionTraceTable({
  algorithmId,
  preset = "classic",
  maxRows = 14,
}: {
  algorithmId: string
  preset?: string
  maxRows?: number
}) {
  const def = resolveValidatedAlgorithm({ algorithmId, preset })
  const input = buildAlgorithmInputForDoc(def, preset)
  const outcome = generateExecutionTrace(def, input, {
    limits: { maxTraceEvents: 2000 },
  })
  if (!outcome.ok) {
    throw new Error(
      `Failed to build execution trace for "${algorithmId}": ${outcome.message}`,
    )
  }

  const rows: {
    step: number
    type: string
    summary: string
    arraySnapshot: string
    comparisons: number
    writes: number
  }[] = []
  const isHashSearch = def.id === "hash-based-search"

  let state = outcome.trace.initialState
  for (const evt of outcome.trace.events) {
    state = applyUniversalEvent(state, evt)
    const isLinkedList = def.category === "linked-lists"
    const isLinkedListMilestone =
      isLinkedList &&
      (evt.type.startsWith("ll.") ||
        evt.type.startsWith("linked-list.") ||
        evt.type.includes("pointer") ||
        evt.type.includes("cycle") ||
        evt.type.includes("merge") ||
        evt.type.includes("nth") ||
        evt.type.includes("intersection") ||
        evt.type.includes("reverse") ||
        evt.type.includes("insert") ||
        evt.type.includes("delete") ||
        evt.type.includes("node"))
    const isHighlight =
      isLinkedListMilestone ||
      evt.type === "element.swap" ||
      evt.type === "element.swap.completed" ||
      evt.type === "rotation.normalized" ||
      evt.type === "rotation.no-op" ||
      evt.type === "rotation.result" ||
      evt.type === "rotation.phase.started" ||
      evt.type === "rotation.phase.completed" ||
      evt.type === "math.gcd.completed" ||
      evt.type === "rotation.cycle.started" ||
      evt.type === "rotation.cycle.closed" ||
      evt.type === "reversal.output.allocated" ||
      evt.type === "rotation.mapping.calculated" ||
      evt.type === "rotation.shift.completed" ||
      evt.type === "reversal.center.finalized" ||
      evt.type === "reversal.output.written" ||
      evt.type === "reversal.result" ||
      evt.type === "element.shift" ||
      evt.type === "key.inserted" ||
      evt.type === "pass.completed" ||
      evt.type === "merge.completed" ||
      evt.type === "partition.completed" ||
      evt.type === "heap.root_extracted" ||
      evt.type === "counting.prefix_completed" ||
      evt.type === "radix.pass_completed" ||
      evt.type === "bucket.collection_completed" ||
      evt.type === "gap.changed" ||
      evt.type === "direction.changed" ||
      evt.type === "search.midpoint_calculated" ||
      evt.type === "search.direction_selected" ||
      evt.type === "search.range_eliminated" ||
      evt.type === "search.candidate_updated" ||
      evt.type === "search.insertion_position_found" ||
      evt.type === "search.output_index_recorded" ||
      evt.type === "jump.size_calculated" ||
      evt.type === "jump.endpoint_selected" ||
      evt.type === "jump.block_eliminated" ||
      evt.type === "jump.candidate_block_found" ||
      evt.type === "jump.scan_started" ||
      evt.type === "interpolation.position_calculated" ||
      evt.type === "exponential.bound_doubled" ||
      evt.type === "exponential.candidate_range_calculated" ||
      evt.type === "fibonacci.window_updated" ||
      evt.type === "fibonacci.final_candidate_selected" ||
      evt.type === "ternary.midpoints_calculated" ||
      evt.type === "ternary.partition_selected" ||
      evt.type === "hash.table_initialized" ||
      evt.type === "hash.entry_inserted" ||
      evt.type === "hash.lookup_started" ||
      evt.type === "hash.bucket_probed" ||
      evt.type === "hash.lookup_completed" ||
      evt.type === "search.early_exit" ||
      evt.type === "search.element_visited" ||
      evt.type === "search.element_rejected" ||
      evt.type === "search.match_found" ||
      evt.type === "search.latest_match_updated" ||
      evt.type === "search.match_recorded" ||
      evt.type === "search.result_returned" ||
      evt.type === "traversal.initialized" ||
      evt.type === "deletion.initialized" ||
      evt.type === "deletion.target.found" ||
      evt.type === "deletion.element.removed" ||
      evt.type === "element.compacted" ||
      evt.type === "slot.cleared" ||
      evt.type === "deletion.result" ||
      evt.type === "element.read" ||
      evt.type === "accumulator.updated" ||
      evt.type === "traversal.result" ||
      evt.type === "capacity.checked" ||
      evt.type === "memory.allocated" ||
      evt.type === "element.relocated" ||
      evt.type === "storage.committed" ||
      evt.type === "element.shifted" ||
      evt.type === "insertion.value.written" ||
      evt.type === "array.length.updated" ||
      evt.type === "insertion.result" ||
      evt.type === "prefix.initialized" ||
      evt.type === "prefix.value.computed" ||
      evt.type === "prefix.construction.completed" ||
      evt.type === "prefix.query.completed" ||
      evt.type === "suffix.initialized" ||
      evt.type === "suffix.value.computed" ||
      evt.type === "suffix.construction.completed" ||
      evt.type === "suffix.query.completed" ||
      evt.type === "equilibrium.index.found" ||
      evt.type === "partition.difference.computed" ||
      evt.type === "product.suffix.updated" ||
      evt.type === "suffix.result" ||
      evt.type === "difference.construction.completed" ||
      evt.type === "difference.update.completed" ||
      evt.type === "difference.reconstruction.completed" ||
      evt.type === "difference.matrix.rectangle.completed" ||
      evt.type === "difference.result" ||
      evt.type === "execution.completed"
    if (isHighlight && rows.length < maxRows) {
      const hs = state.hashSearchState
      const ll = state.linkedListState
      const isLL = def.category === "linked-lists"
      const llNodes: string[] = []
      if (isLL && ll?.list) {
        let cur = ll.list.head
        const seen = new Set<string>()
        while (cur && !seen.has(cur) && llNodes.length < 8) {
          seen.add(cur)
          const node = ll.list.nodes[cur]
          if (!node) break
          llNodes.push(`${node.id}(${node.value})`)
          cur = node.next
        }
      }
      const snapshotStr =
        isHashSearch && hs
          ? `m=${hs.capacity}, α=${hs.loadFactor.toFixed(2)}, B=${hs.activeBucketIndex ?? "—"}`
          : isLL && ll?.list
            ? llNodes.length > 0
              ? `${llNodes.join(" → ")}${ll.list.size > llNodes.length ? " → …" : ""}`
              : "empty (head = null)"
            : `[${state.items.map((item) => item.value).join(", ")}]`
      rows.push({
        step: evt.stepIndex + 1,
        type: evt.type,
        summary: evt.explanation.summary,
        arraySnapshot: snapshotStr,
        comparisons: isHashSearch
          ? state.metrics.hashEvaluations
          : isLL
            ? (state.metrics.referenceReads || state.metrics.comparisons)
            : state.metrics.comparisons,
        writes: isHashSearch
          ? state.metrics.bucketInspections
          : isLL
            ? (state.metrics.referenceWrites || state.metrics.writes)
            : state.metrics.writes,
      })
    }
  }

  return (
    <Card variant="framed" style={{ marginBlock: "1rem" }}>
      <CardHeader>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem",
            width: "100%",
          }}
        >
          <strong style={{ fontSize: "0.96rem" }}>
            {def.name} — Key Trace Checkpoints
          </strong>
          <Text
            variant="caption"
            as="span"
            style={{ color: "var(--text-secondary)" }}
          >
            {rows.length} milestone steps
          </Text>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rabit-algo-matrix-scroll">
          <Table
            label={`${def.name} execution trace table`}
            className="rabit-algo-matrix-table rabit-algo-trace-table"
          >
            <TableHeader>
              <TableRow>
                <TableCell header>Step</TableCell>
                <TableCell header>Event</TableCell>
                <TableCell header>Operation Summary</TableCell>
                <TableCell header>{isHashSearch ? "Hash Table State" : def.category === "linked-lists" ? "Chain Snapshot" : "Array Snapshot"}</TableCell>
                <TableCell header>{isHashSearch ? "Hash / Probes" : def.category === "linked-lists" ? "Link Reads / Ref Writes" : "Cmp / Writes"}</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.step}>
                  <TableCell>
                    <strong>#{row.step}</strong>
                  </TableCell>
                  <TableCell>
                    <code style={{ fontSize: "0.74rem" }}>{row.type}</code>
                  </TableCell>
                  <TableCell>{row.summary}</TableCell>
                  <TableCell>
                    <code style={{ fontSize: "0.74rem" }}>
                      {row.arraySnapshot}
                    </code>
                  </TableCell>
                  <TableCell>
                    {row.comparisons} / {row.writes}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <Text
          variant="caption"
          as="p"
          style={{ margin: "0.55rem 0 0", color: "var(--text-secondary)" }}
        >
          Generated directly from canonical <code>{def.id}</code> execution
          events.
        </Text>
      </CardContent>
    </Card>
  )
}
