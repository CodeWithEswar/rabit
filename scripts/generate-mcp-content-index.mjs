import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { buildDocsManifestFromDirectory } from "../packages/mcp-core/src/content-index.ts"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const docsDir = path.join(root, "apps/web/content/docs")
const outputDir = path.join(root, "apps/mcp/.generated")
const outputFile = path.join(outputDir, "docs-manifest.json")

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000"

const manifest = buildDocsManifestFromDirectory(docsDir, appUrl)
mkdirSync(outputDir, { recursive: true })
writeFileSync(outputFile, JSON.stringify(manifest, null, 2), "utf8")

console.log(
  `Generated MCP docs manifest (${manifest.subjects.length} subjects, ${manifest.articles.length} articles) at apps/mcp/.generated/docs-manifest.json`,
)
