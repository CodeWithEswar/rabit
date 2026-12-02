"use client"

import { createApiClient } from "@rabit/foundation/api"
import { copyText } from "@rabit/foundation/browser"
import { notify } from "@rabit/foundation/interactions"
import {
  CollectionSearch,
  DataTable,
  defaultTableState,
  type ColumnDef,
  type TableState,
} from "@rabit/foundation/table"
import { Button, SelectField } from "@rabit/ui"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useDeferredValue, useState } from "react"
import { AssetImage } from "@/components/illustrations/illustration-frame"
import { assetCategories, rabitAssets } from "@/lib/assets"
import { queryPolicies } from "@/providers/query-provider"
import { catalogCategories, catalogResult, type CatalogAsset } from "./catalog"
import {
  updatePreferences,
  useStudioPreferences,
  type PreviewConfig,
} from "./studio-state"

const categories = catalogCategories.map((value) => ({
  value,
  label: assetCategories[value],
}))
const columns: ColumnDef<CatalogAsset>[] = [
  {
    accessorKey: "title",
    header: "Asset",
    size: 170,
    minSize: 110,
    maxSize: 450,
    cell: ({ row }) => <strong>{row.original.title}</strong>,
  },
  {
    accessorKey: "category",
    header: "Category",
    size: 132,
    minSize: 90,
    maxSize: 280,
    cell: ({ row }) => assetCategories[row.original.category],
  },
  {
    accessorKey: "width",
    header: "Dimensions",
    size: 96,
    minSize: 80,
    maxSize: 220,
    cell: ({ row }) => `${row.original.width} × ${row.original.height}`,
  },
]
const exports = [
  { title: "Asset", value: (asset: CatalogAsset) => asset.title },
  {
    title: "Category",
    value: (asset: CatalogAsset) => assetCategories[asset.category],
  },
  { title: "Path", value: (asset: CatalogAsset) => asset.path },
]
const noAssets: CatalogAsset[] = []

function useCatalog(state: TableState) {
  const search = useDeferredValue(state.search)
  const sort = state.sorting[0]
  const query = {
    page: state.pagination.pageIndex + 1,
    limit: state.pagination.pageSize,
    search,
    category: state.filters.find((item) => item.id === "category")?.value as
      string | undefined,
    sort: sort?.id,
    direction: sort?.desc ? "desc" : "asc",
  }
  return useQuery({
    queryKey: ["foundation", "assets", query],
    queryFn: async ({ signal }) => {
      const request = createApiClient(window.location.origin)
      const result = await request({
        path: "/dev/foundation/assets",
        schema: catalogResult,
        query,
        signal,
        retries: 1,
      })
      signal.throwIfAborted()
      if (!result.ok) throw new Error(result.error.message)
      return result.data
    },
    ...queryPolicies.reference,
    placeholderData: keepPreviousData,
  })
}

async function copyPaths(assets: CatalogAsset[]) {
  try {
    await copyText(assets.map((asset) => asset.path).join("\n"))
    notify({
      id: "foundation-asset-copy",
      status: "success",
      title: assets.length === 1 ? "Asset path copied" : "Asset paths copied",
    })
  } catch {
    notify({
      id: "foundation-asset-copy",
      status: "error",
      title: "Clipboard unavailable",
    })
  }
}

function AssetPreview({ asset }: { asset: CatalogAsset }) {
  const entry = rabitAssets.find((item) => item.id === asset.id)
  return (
    <div className="foundation-asset-sample">
      {entry && <AssetImage name={entry.id} decorative />}
    </div>
  )
}

function EmptyCatalog() {
  return (
    <div className="foundation-empty">
      <AssetImage name="no-search-results" decorative />
      <p>No assets match the current filters.</p>
    </div>
  )
}

export function TablePreview({ config }: { config: PreviewConfig }) {
  const [state, setState] = useState(defaultTableState)
  const preference = useStudioPreferences()
  const result = useCatalog(state)
  const readState = result.isPaused
    ? "offline"
    : result.isError
      ? "error"
      : result.isPending
        ? "loading"
        : result.isFetching
          ? "refreshing"
          : "ready"
  return (
    <>
      <div className="foundation-panel-heading">
        <h2>Asset registry</h2>
        <p>
          Sort, search, and page through the registered SVGs with server-side
          queries.
        </p>
      </div>
      <DataTable
        title="Rabit assets"
        data={result.data?.assets ?? noAssets}
        columns={columns}
        rowId={(row) => row.id}
        server={{
          rowCount: result.data?.count ?? 0,
          state,
          onChange: setState,
        }}
        filter={{ column: "category", label: "Filter asset category" }}
        filterOptions={categories}
        readState={readState}
        onRetry={() => void result.refetch()}
        density={config.density}
        visibility={{
          value: preference.value.columns,
          onChange: (columns) =>
            updatePreferences((current) => ({ ...current, columns })),
        }}
        empty={<EmptyCatalog />}
        exports={exports}
        bulk={(rows) => (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => void copyPaths(rows)}
          >
            Copy paths
          </Button>
        )}
        expand={(asset) => (
          <div className="foundation-asset-detail">
            <AssetPreview asset={asset} />
            <div>
              <code>{asset.path}</code>
              {asset.description && <p>{asset.description}</p>}
            </div>
          </div>
        )}
        actions={(asset) => (
          <Button
            size="xs"
            variant="ghost"
            onClick={() => void copyPaths([asset])}
            aria-label={"Copy " + asset.title + " path"}
          >
            Copy
          </Button>
        )}
      />
    </>
  )
}

export function CollectionPreview() {
  const [state, setState] = useState(defaultTableState)
  const preference = useStudioPreferences()
  const result = useCatalog(state)
  const page = state.pagination.pageIndex
  const next =
    (result.data?.count ?? 0) > (page + 1) * state.pagination.pageSize
  return (
    <>
      <div className="foundation-panel-heading">
        <h2>Illustration collection</h2>
        <p>
          Browse the same registry as a list or a grid. Your layout choice is
          saved on this device.
        </p>
      </div>
      <CollectionSearch
        query={state.search}
        view={preference.value.view}
        onQueryChange={(search) =>
          setState({ ...defaultTableState, search: search.slice(0, 120) })
        }
        onViewChange={(view) =>
          updatePreferences((current) => ({ ...current, view }))
        }
      />
      <SelectField
        size="sm"
        label="Illustration category"
        value={String(state.filters[0]?.value ?? "all")}
        valueLabel={
          categories.find((item) => item.value === state.filters[0]?.value)
            ?.label ?? "All categories"
        }
        options={[{ value: "all", label: "All categories" }, ...categories]}
        onValueChange={(value) =>
          setState((current) => ({
            ...current,
            filters: value === "all" ? [] : [{ id: "category", value }],
            pagination: { ...current.pagination, pageIndex: 0 },
          }))
        }
      />
      {result.isFetching && (
        <p className="foundation-muted" role="status">
          Loading illustrations…
        </p>
      )}
      {result.isError && (
        <div role="alert">
          <p>{result.error.message}</p>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => void result.refetch()}
          >
            Retry
          </Button>
        </div>
      )}
      {result.data?.assets.length === 0 && <EmptyCatalog />}
      <ul className="foundation-collection" data-view={preference.value.view}>
        {result.data?.assets.map((asset) => (
          <li key={asset.id}>
            <AssetPreview asset={asset} />
            <div>
              <strong>{asset.title}</strong>
              <small>{assetCategories[asset.category]}</small>
            </div>
            <Button
              size="xs"
              variant="ghost"
              aria-label={"Copy " + asset.title + " path"}
              onClick={() => void copyPaths([asset])}
            >
              Copy path
            </Button>
          </li>
        ))}
      </ul>
      <div className="foundation-table-footer">
        <span>{result.data?.count ?? 0} assets</span>
        <div className="foundation-inline">
          <Button
            variant="ghost"
            size="sm"
            disabled={page === 0}
            onClick={() =>
              setState({
                ...state,
                pagination: { ...state.pagination, pageIndex: page - 1 },
              })
            }
          >
            Previous
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={!next}
            onClick={() =>
              setState({
                ...state,
                pagination: { ...state.pagination, pageIndex: page + 1 },
              })
            }
          >
            Next
          </Button>
        </div>
      </div>
    </>
  )
}
