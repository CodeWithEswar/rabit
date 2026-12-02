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

  let state = outcome.trace.initialState
  for (const evt of outcome.trace.events) {
    state = applyUniversalEvent(state, evt)
    const isHighlight =
      evt.type === "element.swap" ||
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
      evt.type === "search.early_exit" ||
      evt.type === "search.element_visited" ||
      evt.type === "search.element_rejected" ||
      evt.type === "search.match_found" ||
      evt.type === "search.latest_match_updated" ||
      evt.type === "search.match_recorded" ||
      evt.type === "search.result_returned" ||
      evt.type === "execution.completed"
    if (isHighlight && rows.length < maxRows) {
      rows.push({
        step: evt.stepIndex + 1,
        type: evt.type,
        summary: evt.explanation.summary,
        arraySnapshot: `[${state.items.map((item) => item.value).join(", ")}]`,
        comparisons: state.metrics.comparisons,
        writes: state.metrics.writes,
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
                <TableCell header>Array Snapshot</TableCell>
                <TableCell header>Cmp / Writes</TableCell>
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
