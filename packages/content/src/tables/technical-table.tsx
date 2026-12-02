"use client"

import {
  BevelFrame,
  Button,
  Checkbox,
  CodeHeader,
  CopyButton,
  DropdownMenu,
  ExpandButton,
  FullscreenContainer,
  Label,
  Popover,
  SearchInput,
  TableCell,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useId, useState } from "react"
import { downloadContent } from "../download"
import { StaticTechnicalTable, type TechnicalTableProps } from "./static-table"
import { formatTable, type Column, type Row } from "./table-data"

type InteractiveTableProps = TechnicalTableProps & {
  columns: readonly Column[]
  rows: readonly Row[]
  interactive?: boolean
}

export function TechnicalTable({
  columns,
  rows,
  title = "Technical reference",
  caption,
  interactive = false,
  striped,
  stickyHeader,
  stickyFirstColumn,
}: InteractiveTableProps) {
  const id = useId()
  const [hidden, setHidden] = useState<string[]>([])
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<{
    key: string
    direction: "ascending" | "descending"
  }>()
  const shown = columns.filter((column) => !hidden.includes(column.key))
  const matches = rows.filter(
    (row) =>
      !query.trim() ||
      shown.some((column) =>
        String(row[column.key] ?? "")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      ),
  )
  const sorting = shown.find((column) => column.key === sort?.key)
  if (sorting && sort) {
    matches.sort((left, right) => {
      const a = left[sorting.key] ?? ""
      const b = right[sorting.key] ?? ""
      const compare = sorting.compare
        ? sorting.compare(a, b)
        : sorting.sort === "number"
          ? Number(a) - Number(b)
          : String(a).localeCompare(String(b))
      return sort.direction === "ascending" ? compare : -compare
    })
  }

  function renderTable(allowSorting: boolean) {
    return (
      <StaticTechnicalTable
        caption={caption}
        striped={striped}
        stickyHeader={stickyHeader}
        stickyFirstColumn={stickyFirstColumn}
      >
        <thead>
          <tr>
            {shown.map(({ key, label, numeric, sort: sortable, compare }) => (
              <TableCell
                key={key}
                header
                numeric={numeric}
                aria-sort={sort?.key === key ? sort.direction : undefined}
              >
                {allowSorting && (sortable || compare) ? (
                  <button
                    type="button"
                    className="rc-table-sort"
                    onClick={() =>
                      setSort({
                        key,
                        direction:
                          sort?.key === key && sort.direction === "ascending"
                            ? "descending"
                            : "ascending",
                      })
                    }
                  >
                    {label}
                    <Icon name="sort" size={16} />
                  </button>
                ) : (
                  label
                )}
              </TableCell>
            ))}
          </tr>
        </thead>
        <tbody>
          {matches.length ? (
            matches.map((row, index) => (
              <tr key={index}>
                {shown.map(({ key, numeric }) => (
                  <TableCell key={key} numeric={numeric}>
                    {row[key]}
                  </TableCell>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={Math.max(1, shown.length)}>No matching rows.</td>
            </tr>
          )}
        </tbody>
      </StaticTechnicalTable>
    )
  }

  if (!interactive)
    return (
      <div className="rc-static-data">
        <strong>{title}</strong>
        {renderTable(false)}
      </div>
    )
  const markdown = formatTable(shown, matches, "markdown")
  return (
    <BevelFrame as="section" className="rc-technical-data" aria-label={title}>
      <CodeHeader label={title}>
        <CopyButton value={markdown} label="Copy table" />
        <DropdownMenu
          trigger={
            <Button variant="ghost" size="xs" aria-label="Export table">
              <Icon name="download" size={16} />
            </Button>
          }
          actions={[
            {
              id: "csv",
              label: "Download CSV",
              onSelect: () =>
                downloadContent(
                  formatTable(shown, matches, "csv"),
                  "table.csv",
                  "text/csv;charset=utf-8",
                ),
            },
            {
              id: "markdown",
              label: "Download Markdown",
              onSelect: () =>
                downloadContent(
                  markdown,
                  "table.md",
                  "text/markdown;charset=utf-8",
                ),
            },
          ]}
        />
        <FullscreenContainer
          title={title}
          trigger={<ExpandButton label="Fullscreen table" />}
        >
          {renderTable(true)}
        </FullscreenContainer>
      </CodeHeader>
      <div className="rc-table-tools">
        <SearchInput
          aria-label="Filter table"
          value={query}
          placeholder="Filter rows…"
          onChange={(event) => setQuery(event.target.value)}
        />
        <Popover
          trigger={
            <Button
              variant="outline"
              size="sm"
              leading={<Icon name="filter" size={16} />}
            >
              Columns
            </Button>
          }
        >
          {columns.map(({ key, label }, index) => (
            <Label
              key={key}
              htmlFor={id + "-" + index}
              className="rc-column-option"
            >
              <Checkbox
                id={id + "-" + index}
                checked={!hidden.includes(key)}
                disabled={shown.length === 1 && !hidden.includes(key)}
                onCheckedChange={(checked) => {
                  setHidden(
                    checked
                      ? hidden.filter((entry) => entry !== key)
                      : [...hidden, key],
                  )
                  if (!checked && sort?.key === key) setSort(undefined)
                }}
              />
              {label}
            </Label>
          ))}
        </Popover>
        <Button
          size="sm"
          variant="ghost"
          disabled={!query && !sort && !hidden.length}
          onClick={() => {
            setQuery("")
            setSort(undefined)
            setHidden([])
          }}
        >
          Reset
        </Button>
      </div>
      {renderTable(true)}
      <p className="rc-table-count" role="status">
        {matches.length} of {rows.length} rows
      </p>
    </BevelFrame>
  )
}
