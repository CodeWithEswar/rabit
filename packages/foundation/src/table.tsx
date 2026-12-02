"use client"

import {
  Button,
  Checkbox,
  DropdownMenu,
  Input,
  SearchInput,
  SelectField,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import {
  flexRender,
  getCoreRowModel,
  getExpandedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnPinningState,
  type PaginationState,
  type SortingState,
  type Updater,
  type VisibilityState,
} from "@tanstack/react-table"
import { Fragment, useState, type CSSProperties, type ReactNode } from "react"
import { csv, downloadFile } from "./browser"

export type { ColumnDef }
export type TableState = {
  search: string
  sorting: SortingState
  pagination: PaginationState
  filters: ColumnFiltersState
}
export const defaultTableState: TableState = {
  search: "",
  sorting: [],
  pagination: { pageIndex: 0, pageSize: 12 },
  filters: [],
}
export type TableDensity = "compact" | "comfortable" | "spacious"
type ReadState = "ready" | "loading" | "refreshing" | "error" | "offline"
type ExportColumn<T> = {
  title: string
  value: (row: T) => string | number | boolean | null
}
function updated<T>(change: Updater<T>, previous: T) {
  return typeof change === "function"
    ? (change as (value: T) => T)(previous)
    : change
}
const defaultPageSizes = [12, 24, 48]
const densities = [
  { value: "compact", label: "Compact" },
  { value: "comfortable", label: "Comfortable" },
  { value: "spacious", label: "Spacious" },
] as const

export function DataTable<T>({
  title,
  data,
  columns,
  rowId,
  server,
  readState = "ready",
  onRetry,
  empty,
  actions,
  expand,
  bulk,
  exports,
  visibility,
  density = "comfortable",
  onDensityChange,
  filter,
  filterOptions,
  toolbar,
  pageSizes = defaultPageSizes,
  stackedOnNarrow,
}: {
  title: string
  data: T[]
  columns: ColumnDef<T>[]
  rowId: (row: T) => string
  server?: {
    rowCount: number
    state: TableState
    onChange: (state: TableState) => void
  }
  readState?: ReadState
  onRetry?: () => void
  empty?: ReactNode
  actions?: (row: T) => ReactNode
  expand?: (row: T) => ReactNode
  bulk?: (rows: T[]) => ReactNode
  exports?: readonly ExportColumn<T>[]
  visibility?: {
    value: VisibilityState
    onChange: (value: VisibilityState) => void
  }
  density?: TableDensity
  onDensityChange?: (value: TableDensity) => void
  filter?: { column: string; label: string }
  filterOptions?: readonly { value: string; label: string }[]
  toolbar?: ReactNode
  pageSizes?: readonly number[]
  stackedOnNarrow?: boolean
}) {
  const [local, setLocal] = useState(defaultTableState)
  const [internalVisibility, setVisibility] = useState<VisibilityState>({})
  const [pinning, setPinning] = useState<ColumnPinningState>({
    left: [],
    right: [],
  })
  const [selection, setSelection] = useState({})
  const [expanded, setExpanded] = useState({})
  const state = server?.state ?? local
  const setState = server?.onChange ?? setLocal
  const visible = visibility?.value ?? internalVisibility
  const setVisible = visibility?.onChange ?? setVisibility
  function change(update: Partial<TableState>) {
    setSelection({})
    setExpanded({})
    setState({
      ...state,
      pagination: { ...state.pagination, pageIndex: 0 },
      ...update,
    })
  }
  const table = useReactTable({
    data,
    columns,
    getRowId: rowId,
    state: {
      globalFilter: state.search,
      sorting: state.sorting,
      pagination: state.pagination,
      columnFilters: state.filters,
      columnVisibility: visible,
      rowSelection: selection,
      expanded,
      columnPinning: pinning,
    },
    rowCount: server?.rowCount,
    manualFiltering: !!server,
    manualSorting: !!server,
    enableMultiSort: !server,
    manualPagination: !!server,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    enableRowSelection: !!bulk,
    enableColumnResizing: true,
    columnResizeMode: "onChange",
    getRowCanExpand: () => !!expand,
    onGlobalFilterChange: (value) =>
      change({ search: updated(value, state.search) }),
    onSortingChange: (value) =>
      change({ sorting: updated(value, state.sorting) }),
    onPaginationChange: (value) =>
      change({ pagination: updated(value, state.pagination) }),
    onColumnFiltersChange: (value) =>
      change({ filters: updated(value, state.filters) }),
    onColumnVisibilityChange: (value) => setVisible(updated(value, visible)),
    onRowSelectionChange: setSelection,
    onExpandedChange: setExpanded,
    onColumnPinningChange: setPinning,
  })
  const rows = table.getRowModel().rows
  const selected = rows
    .filter((row) => row.getIsSelected())
    .map((row) => row.original)
  const count = table.getRowCount()
  const totalColumns =
    table.getVisibleLeafColumns().length +
    Number(!!bulk) +
    Number(!!(actions || expand))
  const filterColumn = filter && table.getColumn(filter.column)
  const filterValue = String(filterColumn?.getFilterValue() ?? "__all")

  function download(format: "csv" | "json") {
    if (!exports) return
    const list = selected.length ? selected : rows.map((row) => row.original)
    const records = list.map((row) =>
      exports.map((column) => column.value(row)),
    )
    const body =
      format === "csv"
        ? csv([exports.map((column) => column.title), ...records])
        : JSON.stringify(
            { columns: exports.map((column) => column.title), rows: records },
            null,
            2,
          )
    downloadFile(
      body,
      "rabit-table." + format,
      format === "csv" ? "text/csv" : "application/json",
    )
  }

  return (
    <section
      className="foundation-table"
      data-density={density}
      data-stacked-on-narrow={stackedOnNarrow || undefined}
      aria-label={title}
    >
      <div className="foundation-table-toolbar">
        {toolbar ?? (
          <SearchInput
            aria-label={"Search " + title}
            value={state.search}
            placeholder="Search records"
            onChange={(event) =>
              change({ search: event.target.value.slice(0, 120) })
            }
          />
        )}
        {filterColumn && filterOptions && (
          <SelectField
            size="sm"
            label={filter.label}
            value={filterValue}
            valueLabel={
              filterOptions.find((option) => option.value === filterValue)
                ?.label ?? "All categories"
            }
            options={[
              { value: "__all", label: "All categories" },
              ...filterOptions,
            ]}
            onValueChange={(value) =>
              filterColumn.setFilterValue(value === "__all" ? undefined : value)
            }
          />
        )}
        <DropdownMenu
          trigger={
            <Button size="sm" variant="secondary">
              Columns
            </Button>
          }
          actions={table.getAllLeafColumns().flatMap((column) => [
            {
              id: column.id,
              label:
                typeof column.columnDef.header === "string"
                  ? column.columnDef.header
                  : column.id,
              checked: column.getIsVisible(),
              disabled:
                column.getIsVisible() &&
                table.getVisibleLeafColumns().length <= 1,
              onSelect: () => column.toggleVisibility(),
            },
            ...(column.getCanPin()
              ? [
                  {
                    id: column.id + "-pin",
                    label:
                      (column.getIsPinned() ? "Unpin " : "Pin ") +
                      (typeof column.columnDef.header === "string"
                        ? column.columnDef.header
                        : column.id),
                    onSelect: () =>
                      column.pin(column.getIsPinned() ? false : "left"),
                  },
                ]
              : []),
          ])}
        />
        {onDensityChange && (
          <SelectField
            size="sm"
            label="Table density"
            options={densities}
            value={density}
            valueLabel={
              densities.find((option) => option.value === density)?.label
            }
            onValueChange={(value) => {
              const match = densities.find((option) => option.value === value)
              if (match) onDensityChange(match.value)
            }}
          />
        )}
        {exports && (
          <DropdownMenu
            trigger={
              <Button size="sm" variant="secondary" disabled={!rows.length}>
                {selected.length ? "Export selected" : "Export page"}
              </Button>
            }
            actions={[
              {
                id: "csv",
                label: "Download CSV",
                onSelect: () => download("csv"),
              },
              {
                id: "json",
                label: "Download JSON",
                onSelect: () => download("json"),
              },
            ]}
          />
        )}
      </div>
      {selected.length > 0 && (
        <div className="foundation-table-bulk" aria-live="polite">
          <span>{selected.length} selected</span>
          {bulk?.(selected)}
          <Button size="sm" variant="ghost" onClick={() => setSelection({})}>
            Clear selection
          </Button>
        </div>
      )}
      {readState !== "ready" && (
        <div
          className="foundation-table-notice"
          role={readState === "error" ? "alert" : "status"}
        >
          {
            {
              loading: "Loading records…",
              refreshing: "Refreshing records…",
              error: "Records could not be loaded.",
              offline: "Offline · showing available records",
            }[readState]
          }
          {onRetry && (readState === "error" || readState === "offline") && (
            <Button size="sm" variant="secondary" onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      )}
      <div
        className="foundation-table-scroll"
        data-native-scrollbar="compact"
        role="region"
        aria-label={title + " results"}
        tabIndex={0}
      >
        <table
          role={stackedOnNarrow ? "table" : undefined}
          style={{ minInlineSize: table.getTotalSize() + 64 }}
        >
          <caption className="sr-only">{title}</caption>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {bulk && (
                  <th scope="col" className="foundation-table-select">
                    <Checkbox
                      aria-label="Select this page"
                      disabled={!rows.length}
                      checked={
                        table.getIsAllPageRowsSelected()
                          ? true
                          : table.getIsSomePageRowsSelected()
                            ? "indeterminate"
                            : false
                      }
                      onCheckedChange={(checked) =>
                        table.toggleAllPageRowsSelected(checked === true)
                      }
                    />
                  </th>
                )}
                {group.headers.map((header) => {
                  const sort = header.column.getIsSorted()
                  const pin = header.column.getIsPinned()
                  const label =
                    typeof header.column.columnDef.header === "string"
                      ? header.column.columnDef.header
                      : header.column.id
                  const style: CSSProperties = {
                    width: header.getSize(),
                    ...(pin
                      ? {
                          position: "sticky",
                          insetInlineStart:
                            header.column.getStart("left") + (bulk ? 42 : 0),
                        }
                      : {}),
                  }
                  return (
                    <th
                      scope={header.colSpan > 1 ? "colgroup" : "col"}
                      colSpan={header.colSpan}
                      aria-sort={
                        sort === "asc"
                          ? "ascending"
                          : sort === "desc"
                            ? "descending"
                            : undefined
                      }
                      key={header.id}
                      style={style}
                      data-pinned={pin || undefined}
                    >
                      {!header.isPlaceholder &&
                        (header.column.getCanSort() ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                            {sort && (
                              <Icon
                                name="chevron"
                                size={12}
                                className={
                                  sort === "asc"
                                    ? "foundation-sort-up"
                                    : undefined
                                }
                              />
                            )}
                          </Button>
                        ) : (
                          flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )
                        ))}
                      {header.column.getCanResize() && (
                        <button
                          type="button"
                          className="foundation-column-resize"
                          aria-label={"Resize " + label}
                          onMouseDown={header.getResizeHandler()}
                          onTouchStart={header.getResizeHandler()}
                          onDoubleClick={() => header.column.resetSize()}
                          onKeyDown={(event) => {
                            if (
                              event.key !== "ArrowLeft" &&
                              event.key !== "ArrowRight"
                            )
                              return
                            event.preventDefault()
                            const min = header.column.columnDef.minSize ?? 40
                            const max = header.column.columnDef.maxSize ?? 800
                            const next =
                              header.getSize() +
                              (event.key === "ArrowLeft" ? -12 : 12)
                            table.setColumnSizing((current) => ({
                              ...current,
                              [header.column.id]: Math.max(
                                min,
                                Math.min(max, next),
                              ),
                            }))
                          }}
                        />
                      )}
                    </th>
                  )
                })}
                {(actions || expand) && (
                  <th scope="col" className="foundation-table-row-actions">
                    Actions
                  </th>
                )}
              </tr>
            ))}
          </thead>
          <tbody role={stackedOnNarrow ? "rowgroup" : undefined}>
            {!rows.length && (
              <tr role={stackedOnNarrow ? "row" : undefined}>
                <td
                  role={stackedOnNarrow ? "cell" : undefined}
                  colSpan={totalColumns}
                  className="foundation-table-empty"
                >
                  {readState === "loading"
                    ? Array.from({ length: 3 }, (_, index) => (
                        <span className="foundation-skeleton" key={index} />
                      ))
                    : readState === "error"
                      ? "Try loading the table again."
                      : (empty ?? "No matching records.")}
                </td>
              </tr>
            )}
            {rows.map((row) => (
              <Fragment key={row.id}>
                <tr
                  role={stackedOnNarrow ? "row" : undefined}
                  data-selected={row.getIsSelected() || undefined}
                >
                  {bulk && (
                    <td className="foundation-table-select">
                      <Checkbox
                        aria-label={"Select row " + row.id}
                        checked={row.getIsSelected()}
                        onCheckedChange={(checked) =>
                          row.toggleSelected(checked === true)
                        }
                      />
                    </td>
                  )}
                  {row.getVisibleCells().map((cell) => {
                    const pin = cell.column.getIsPinned()
                    return (
                      <td
                        key={cell.id}
                        role={stackedOnNarrow ? "cell" : undefined}
                        data-pinned={pin || undefined}
                        style={
                          pin
                            ? {
                                position: "sticky",
                                insetInlineStart:
                                  cell.column.getStart("left") +
                                  (bulk ? 42 : 0),
                              }
                            : undefined
                        }
                      >
                        {stackedOnNarrow && (
                          <span className="foundation-table-cell-label">
                            {typeof cell.column.columnDef.header === "string"
                              ? cell.column.columnDef.header
                              : cell.column.id}
                          </span>
                        )}
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    )
                  })}
                  {(actions || expand) && (
                    <td
                      role={stackedOnNarrow ? "cell" : undefined}
                      className="foundation-table-row-actions"
                    >
                      {expand && (
                        <Button
                          size="xs"
                          variant="ghost"
                          aria-expanded={row.getIsExpanded()}
                          onClick={() => row.toggleExpanded()}
                        >
                          {row.getIsExpanded() ? "Hide details" : "Details"}
                        </Button>
                      )}
                      {actions?.(row.original)}
                    </td>
                  )}
                </tr>
                {expand && row.getIsExpanded() && (
                  <tr>
                    <td colSpan={totalColumns}>{expand(row.original)}</td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <div className="foundation-table-footer">
        <span aria-live="polite">
          {count
            ? `Page ${state.pagination.pageIndex + 1} of ${Math.max(1, table.getPageCount())} · ${count} ${count === 1 ? "record" : "records"}`
            : "0 records"}
        </span>
        <div
          className="foundation-table-pagination"
          role="group"
          aria-label="Table pagination"
        >
          <SelectField
            size="sm"
            label="Rows per page"
            options={pageSizes.map((size) => ({
              value: String(size),
              label: size + " rows",
            }))}
            value={String(state.pagination.pageSize)}
            valueLabel={state.pagination.pageSize + " rows"}
            onValueChange={(value) => table.setPageSize(Number(value))}
          />
          <Button
            size="sm"
            variant="ghost"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            Previous
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            Next
          </Button>
        </div>
      </div>
    </section>
  )
}

export function CollectionSearch({
  query,
  onQueryChange,
  view,
  onViewChange,
}: {
  query: string
  onQueryChange: (query: string) => void
  view: "grid" | "list"
  onViewChange: (view: "grid" | "list") => void
}) {
  return (
    <div className="foundation-table-toolbar">
      <Input
        type="search"
        aria-label="Search collection"
        placeholder="Search collection"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
      />
      <div
        className="foundation-inline"
        role="group"
        aria-label="Collection view"
      >
        {(["grid", "list"] as const).map((mode) => (
          <Button
            key={mode}
            size="sm"
            variant={mode === view ? "secondary" : "ghost"}
            aria-pressed={mode === view}
            onClick={() => onViewChange(mode)}
          >
            {mode === "grid" ? "Grid" : "List"}
          </Button>
        ))}
      </div>
    </div>
  )
}
