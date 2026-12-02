import { stat } from "node:fs/promises"
import { join } from "node:path"
import { Suspense } from "react"

import { LoadingState } from "@/components/feedback"
import { rabitAssets } from "@/lib/assets"

import AssetGallery from "./gallery"

async function DevelopmentGallery() {
  const assets = await Promise.all(
    rabitAssets.map(async (asset) => ({
      ...asset,
      bytes: (await stat(join(process.cwd(), "public", asset.path.slice(1))))
        .size,
    })),
  )

  return <AssetGallery assets={assets} />
}

export function AssetWorkspace() {
  return (
    <Suspense
      fallback={<LoadingState layout="compact" title="Loading assets" />}
    >
      <DevelopmentGallery />
    </Suspense>
  )
}
