import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ThemeStudio } from "@/components/theme-studio/studio"
import "@/styles/theme-studio.css"

export const metadata: Metadata = {
  title: "Theme Studio",
  description:
    "Create and preview themes for Rabit’s interface, documentation, and code.",
}

const sections = [
  [],
  ["themes"],
  ["themes", "editor"],
  ["fonts"],
  ["accessibility"],
  ["mcp"],
  ["proposals"],
  ["revisions"],
] as const

export function generateStaticParams() {
  return sections.map((section) => ({ section: [...section] }))
}

export default async function AppearancePage({
  params,
}: {
  params: Promise<{ section?: string[] }>
}) {
  const { section = [] } = await params
  const path = section.join("/")
  if (!sections.some((section) => section.join("/") === path)) notFound()
  return (
    <ThemeStudio
      initial={
        path === "fonts"
          ? "fonts"
          : path === "accessibility"
            ? "accessibility"
            : "overview"
      }
      showLibrary={path === "themes"}
      initialAutomationSection={
        path === "mcp" || path === "proposals" || path === "revisions"
          ? path
          : undefined
      }
    />
  )
}
