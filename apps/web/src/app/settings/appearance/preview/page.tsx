import type { Metadata } from "next"
import { ThemePreviewPage } from "@/components/theme-studio/preview-page"
import "@rabit/content/styles.css"
import "@/styles/theme-studio.css"

export const metadata: Metadata = {
  title: "Theme preview",
  robots: { index: false, follow: false },
}

export default function PreviewPage() {
  return <ThemePreviewPage />
}
