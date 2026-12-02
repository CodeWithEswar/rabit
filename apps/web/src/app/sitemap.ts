import type { MetadataRoute } from "next"
import { publicEnv } from "@/config/env"
import { publishedDocsPages } from "@/lib/docs/source"

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) =>
    new URL(path, publicEnv.NEXT_PUBLIC_APP_URL).href
  return [
    { url: url("/") },
    { url: url("/docs") },
    ...publishedDocsPages
      .filter((page) => page.url !== "/docs")
      .map((page) => ({
        url: url(page.url),
        lastModified: page.data.updated,
      })),
  ]
}
