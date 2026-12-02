import { StaticTechnicalTable } from "./static-table"

export type ComplexityRow = {
  algorithm: string
  best: string
  average: string
  worst: string
  space: string
  stable?: boolean
  inPlace?: boolean
  notes?: string
}

export function ComplexityTable({
  rows,
  title = "Algorithm complexity",
  caption,
}: {
  rows: readonly ComplexityRow[]
  title?: string
  caption?: string
}) {
  const stability = rows.some((row) => row.stable !== undefined)
  const inPlace = rows.some((row) => row.inPlace !== undefined)
  const notes = rows.some((row) => row.notes)
  const boolean = (value?: boolean) =>
    value === undefined ? "—" : value ? "Yes" : "No"
  return (
    <StaticTechnicalTable
      title={title}
      caption={caption}
      striped
      stickyFirstColumn
    >
      <thead>
        <tr>
          {[
            "Algorithm",
            "Best",
            "Average",
            "Worst",
            "Space",
            ...(stability ? ["Stable"] : []),
            ...(inPlace ? ["In place"] : []),
            ...(notes ? ["Notes"] : []),
          ].map((label) => (
            <th scope="col" key={label}>
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={index}>
            <th scope="row">{row.algorithm}</th>
            {[row.best, row.average, row.worst, row.space].map(
              (value, column) => (
                <td key={column} className="rc-complexity">
                  <code>{value}</code>
                </td>
              ),
            )}
            {stability && <td>{boolean(row.stable)}</td>}
            {inPlace && <td>{boolean(row.inPlace)}</td>}
            {notes && <td>{row.notes || "—"}</td>}
          </tr>
        ))}
      </tbody>
    </StaticTechnicalTable>
  )
}
