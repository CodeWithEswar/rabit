import { fileURLToPath } from "node:url"
import { createMDX } from "fumadocs-mdx/next"
import type { NextConfig } from "next"
import { parsePublicEnv } from "./src/config/env-schema.ts"
import { parseServerEnv } from "./src/config/env-schema.server.ts"
import {
  playgroundHref,
  playgrounds,
} from "./src/lib/design-system/playgrounds.ts"

parsePublicEnv(process.env)
parseServerEnv(process.env)

const workspaceRoot = fileURLToPath(new URL("../../", import.meta.url))
const development = process.env.NODE_ENV === "development"

const nextConfig: NextConfig = {
  devIndicators: false,
  async redirects() {
    if (!development) return []
    return [
      ...playgrounds.map(({ id }) => ({
        source: `/dev/${id}`,
        destination: playgroundHref(id),
        permanent: false,
      })),
      {
        source: "/dev/ui/:slug*",
        destination: "/design-system/:slug*",
        permanent: false,
      },
    ]
  },
  pageExtensions: [
    // Route files ending in .dev.tsx are only compiled in development.
    ...(development ? ["dev.tsx"] : []),
    "mdx",
    "md",
    "tsx",
    "ts",
    "jsx",
    "js",
  ],
  outputFileTracingRoot: workspaceRoot,
  outputFileTracingIncludes: {
    "/content-runtime/diagram/**": [
      "./node_modules/mermaid/package.json",
      "./node_modules/mermaid/dist/mermaid.esm.min.mjs",
      "./node_modules/mermaid/dist/chunks/mermaid.esm.min/*.mjs",
    ],
  },
  reactStrictMode: true,
  transpilePackages: [
    "@rabit/auth",
    "@rabit/content",
    "@rabit/database",
    "@rabit/foundation",
    "@rabit/theme",
    "@rabit/ui",
  ],
}

export default createMDX()(nextConfig)
