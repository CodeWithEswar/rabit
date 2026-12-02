import { notFound, redirect } from "next/navigation"
import { features } from "@/config/features"

export default function DevMcpPage() {
  if (!features.designPlaygrounds) notFound()
  redirect("/design-system/playgrounds/mcp")
}
