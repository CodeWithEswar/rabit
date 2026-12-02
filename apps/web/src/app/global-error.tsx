"use client"

import { GeistMono } from "geist/font/mono"
import { GeistSans } from "geist/font/sans"

import { defaultAppearance } from "@/config/theme"
import "@/styles/globals.css"
import ErrorBoundary from "./error"

export default function GlobalError({
  retry,
  error,
}: {
  retry: () => void
  error?: Error & { digest?: string }
}) {
  return (
    <html lang="en" data-theme={defaultAppearance} suppressHydrationWarning>
      <head>
        <title>Application error | Rabit</title>
      </head>
      <body className={`${GeistSans.variable} ${GeistMono.variable}`}>
        <ErrorBoundary retry={retry} error={error} standalone />
      </body>
    </html>
  )
}
