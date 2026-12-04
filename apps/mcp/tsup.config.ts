import { defineConfig } from "tsup"
import { landingAssetDefines } from "./src/landing/build"

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  target: "node24",
  platform: "node",
  bundle: true,
  clean: true,
  dts: false,
  noExternal: [/^@rabit\//],
  define: landingAssetDefines(),
})
