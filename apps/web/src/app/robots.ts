import type { MetadataRoute } from "next"
import { docsOrigin } from "@/lib/docs/site"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dev/", "/content-runtime/"],
    },
    sitemap: docsOrigin ? new URL("/sitemap.xml", docsOrigin).href : undefined,
  }
}
