import { notFound } from "next/navigation"
import { features } from "@/config/features"
import { QueryProvider } from "@/providers/query-provider"
import { FoundationFrame } from "./frame"
import type { StudioPanel } from "../studio-state"
import "../foundation.css"

const sections = new Set<StudioPanel>([
  "overview",
  "surfaces",
  "forms",
  "tables",
  "collections",
  "files",
  "feedback",
  "storage",
])

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ panel?: string }>
}) {
  if (!features.designPlaygrounds) notFound()
  const { panel = "overview" } = await searchParams
  if (!sections.has(panel as StudioPanel)) notFound()
  return (
    <QueryProvider>
      <FoundationFrame panel={panel as StudioPanel} />
    </QueryProvider>
  )
}
