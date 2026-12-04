import type { IncomingMessage, ServerResponse } from "node:http"
import type { McpConfig } from "../config"
import { rabitFavicon, renderMcpLanding } from "./page"

type LandingAssets = { script: string; styles: string }
declare const RABIT_LANDING_SCRIPT: string
declare const RABIT_LANDING_STYLES: string

let developmentAssets: Promise<LandingAssets> | undefined
const loadAssets =
  typeof RABIT_LANDING_SCRIPT === "string"
    ? () => ({ script: RABIT_LANDING_SCRIPT, styles: RABIT_LANDING_STYLES })
    : () =>
        (developmentAssets ??= import("./build").then(
          ({ buildLandingAssets }) => buildLandingAssets(),
        ))

export async function serveLanding(
  req: IncomingMessage,
  res: ServerResponse,
  pathname: string,
  config: McpConfig,
  docsReady: () => boolean,
): Promise<boolean> {
  if (req.method !== "GET" && req.method !== "HEAD") return false

  let content: string
  let type: string
  switch (pathname) {
    case "/":
      content = renderMcpLanding({
        appUrl: config.appUrl,
        endpoint: config.resourceUrl,
        ready: docsReady(),
      })
      type = "text/html; charset=utf-8"
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
      )
      break
    case "/rabit.svg":
      content = rabitFavicon
      type = "image/svg+xml"
      break
    case "/landing.css":
    case "/galaxy.js":
      try {
        const assets = await loadAssets()
        const stylesheet = pathname.endsWith(".css")
        content = stylesheet ? assets.styles : assets.script
        type = stylesheet
          ? "text/css; charset=utf-8"
          : "text/javascript; charset=utf-8"
      } catch {
        developmentAssets = undefined
        res.writeHead(503, { "Cache-Control": "no-store" }).end()
        return true
      }
      break
    default:
      return false
  }

  res.writeHead(200, {
    "Content-Type": type,
    "Cache-Control": pathname === "/" ? "no-store" : "public, max-age=300",
    "X-Content-Type-Options": "nosniff",
  })
  res.end(req.method === "HEAD" ? undefined : content)
  return true
}
