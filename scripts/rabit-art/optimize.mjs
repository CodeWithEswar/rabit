import { readFile, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { rabitAssets } from "../../apps/web/src/lib/assets/registry.ts"
import { assetFile, optimizeSvg } from "./files.mjs"

let before = 0
let after = 0

for (const asset of rabitAssets) {
  const file = assetFile(asset)
  const original = await readFile(file, "utf8")
  const optimized = optimizeSvg(original, fileURLToPath(file))
  before += Buffer.byteLength(original)
  after += Buffer.byteLength(optimized)
  if (original !== optimized) await writeFile(file, optimized, "utf8")
}

console.log(
  `Optimized ${rabitAssets.length} SVGs · ${before} → ${after} bytes.`,
)
