import { readFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import {
  diagramHostDocument,
  diagramHostModule,
} from "@rabit/content/diagram-host"

const entry = "mermaid.esm.min.mjs"
const scriptHeaders = {
  "Content-Type": "text/javascript; charset=utf-8",
  "Access-Control-Allow-Origin": "null",
  "X-Content-Type-Options": "nosniff",
}
const policy = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'unsafe-inline'",
  "frame-ancestors 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ")

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ asset?: string[] }> },
) {
  const path = (await params).asset?.join("/")
  if (!path)
    return new Response(diagramHostDocument, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": policy,
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex",
      },
    })
  if (path === "bootstrap.mjs")
    return new Response(diagramHostModule, { headers: scriptHeaders })
  if (
    path !== entry &&
    !/^chunks\/mermaid\.esm\.min\/[a-z\d_-]+\.mjs$/i.test(path)
  ) {
    return new Response(null, { status: 404 })
  }
  const nodeModule = process.getBuiltinModule("node:module")
  if (!nodeModule) throw new Error("Node module resolution is unavailable.")
  const resolveDependency = nodeModule.createRequire(
    join(process.cwd(), "package.json"),
  )
  const directory = dirname(
    resolveDependency.resolve("mermaid/dist/mermaid.esm.min.mjs"),
  )
  try {
    const javascript = await readFile(join(directory, path), "utf8")
    return new Response(javascript, {
      headers: {
        ...scriptHeaders,
        "Cache-Control":
          path === entry
            ? "public, max-age=3600"
            : "public, max-age=31536000, immutable",
      },
    })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error
    return new Response(null, { status: 404 })
  }
}
