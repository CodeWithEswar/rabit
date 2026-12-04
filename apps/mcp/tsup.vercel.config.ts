import { defineConfig } from "tsup"

export default defineConfig({
  entry: { index: "server.ts" },
  outDir: "dist/vercel",
  format: ["cjs"],
  outExtension: () => ({ js: ".cjs" }),
  target: "node24",
  platform: "node",
  bundle: true,
  noExternal: [/.*/],
  define: { "import.meta.main": "false" },
  clean: true,
})
