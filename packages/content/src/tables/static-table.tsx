import { Table, TableCaption } from "@rabit/ui"
import type { ReactNode } from "react"

export type TechnicalTableProps = {
  title?: string
  caption?: ReactNode
  striped?: boolean
  stickyHeader?: boolean
  stickyFirstColumn?: boolean
}

export function StaticTechnicalTable({
  title,
  caption,
  children,
  striped,
  stickyHeader,
  stickyFirstColumn,
}: TechnicalTableProps & { children: ReactNode }) {
  return (
    <figure
      className="rc-table"
      data-first-column={stickyFirstColumn || undefined}
      data-bounded={stickyHeader || undefined}
    >
      {title && <figcaption>{title}</figcaption>}
      <Table
        label={title ?? "Technical table"}
        striped={striped}
        stickyHeader={stickyHeader}
        className="rc-table-data"
      >
        {caption && <TableCaption>{caption}</TableCaption>}
        {children}
      </Table>
    </figure>
  )
}
