import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { features } from "@/config/features"
import { SearchDiagnostics } from "@/features/search/components/search-diagnostics"
import { executeServerSearch } from "@/lib/search/index.server"
import "@/app/search/search.css"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Search Diagnostics · Rabit Dev",
  robots: { index: false, follow: false },
}

export default function DevSearchPage() {
  if (!features.designPlaygrounds) {
    notFound()
  }

  const snapshot = executeServerSearch({
    query: "",
    mode: "all",
    limit: 1,
    authenticated: false,
  })

  return (
    <SearchDiagnostics
      indexStats={
        snapshot.stats ?? {
          docArticles: 0,
          docHeadings: 0,
          designEntries: 0,
          mcpCapabilities: 0,
        }
      }
    />
  )
}
