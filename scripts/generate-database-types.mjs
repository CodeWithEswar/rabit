import { spawnSync } from "node:child_process"
import { mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"

const require = createRequire(import.meta.url)
const workspace = new URL("../", import.meta.url)
const outputDirectory = new URL("packages/database/src/", workspace)
const output = new URL("database.types.ts", outputDirectory)
const temporary = new URL(`.database.types.${process.pid}.tmp`, outputDirectory)
const cli = require.resolve("supabase/dist/supabase.js")

const generation = spawnSync(
  process.execPath,
  [cli, "gen", "types", "--lang", "typescript", "--schema", "public"],
  {
    cwd: workspace,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
    stdio: ["ignore", "pipe", "inherit"],
  },
)

if (generation.error) throw generation.error
if (generation.status !== 0) {
  console.error(
    "Type generation failed. Verify that the local Supabase stack is running.",
  )
  process.exit(generation.status ?? 1)
}

const types = generation.stdout
if (!types.includes("export type Database")) {
  throw new Error("Supabase did not return a TypeScript database definition.")
}

mkdirSync(outputDirectory, { recursive: true })
try {
  writeFileSync(temporary, types, "utf8")
  renameSync(temporary, output)
} finally {
  rmSync(temporary, { force: true })
}

console.log("Generated packages/database/src/database.types.ts")
