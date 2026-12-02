import "server-only"

import { appError, log, safeRequestId } from "@rabit/foundation/contracts"
import { features } from "@/config/features"
import { rabitAssets } from "@/lib/assets"
import { catalogQuery } from "../catalog"

export function GET(request: Request) {
  if (!features.designPlaygrounds) return new Response(null, { status: 404 })
  const requestId =
    safeRequestId(request.headers.get("x-request-id")) ?? crypto.randomUUID()
  const headers = { "x-request-id": requestId, "cache-control": "no-store" }
  const query = catalogQuery.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  )
  if (!query.success) {
    log({
      level: "warn",
      module: "foundation",
      operation: "catalog.read",
      requestId,
      code: "VALIDATION_ERROR",
    })
    return Response.json(appError("VALIDATION_ERROR", { requestId }), {
      status: 422,
      headers,
    })
  }
  const { page, limit, search, sort, direction, category } = query.data
  const needle = search.toLowerCase()
  const assets = rabitAssets
    .filter(
      (asset) =>
        (!category || asset.category === category) &&
        [asset.title, asset.id, asset.description].some((value) =>
          value.toLowerCase().includes(needle),
        ),
    )
    .sort((a, b) => {
      const order =
        sort === "width" ? a.width - b.width : a[sort].localeCompare(b[sort])
      return (direction === "desc" ? -order : order) || a.id.localeCompare(b.id)
    })
  const offset = (page - 1) * limit
  return Response.json(
    {
      count: assets.length,
      assets: assets
        .slice(offset, offset + limit)
        .map(({ id, title, category, width, height, path, description }) => ({
          id,
          title,
          category,
          width,
          height,
          path,
          description,
        })),
    },
    { headers },
  )
}
