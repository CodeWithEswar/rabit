import { buildSync } from "esbuild"
import { existsSync } from "node:fs"
import { resolve } from "node:path"

export function buildLandingAssets() {
  const relativeEntry = "src/landing/client.mjs"
  const entry = existsSync(relativeEntry)
    ? relativeEntry
    : `apps/mcp/${relativeEntry}`
  const result = buildSync({
    entryPoints: [resolve(entry)],
    bundle: true,
    platform: "browser",
    format: "esm",
    target: "es2022",
    minify: true,
    legalComments: "inline",
    outdir: "landing",
    write: false,
  })
  const script = result.outputFiles.find((file) => file.path.endsWith(".js"))
  const styles = result.outputFiles.find((file) => file.path.endsWith(".css"))
  if (!script || !styles) {
    throw new Error("MCP landing build did not emit both browser assets.")
  }
  return { script: script.text, styles: styles.text }
}

export function landingAssetDefines() {
  const assets = buildLandingAssets()
  return {
    RABIT_LANDING_SCRIPT: JSON.stringify(assets.script),
    RABIT_LANDING_STYLES: JSON.stringify(assets.styles),
  }
}
