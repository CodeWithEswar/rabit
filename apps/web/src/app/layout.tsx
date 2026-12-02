import { GeistMono } from "geist/font/mono"
import { GeistSans } from "geist/font/sans"
import type { Metadata, Viewport } from "next"
import Script from "next/script"
import type { ReactNode } from "react"

import { publicEnv } from "@/config/env"
import { defaultAppearance } from "@/config/theme"
import { RabitScroll } from "@/components/rabit-scroll"
import { getRabitAsset } from "@/lib/assets"
import { colorTokens, diagramTokens, syntaxScopes } from "@/lib/theme/contract"
import { AppProvider } from "@/providers/app-provider"
import "@/styles/globals.css"
import "@/styles/appearance.css"
import "@/styles/theme-studio-runtime.css"
import "@/styles/workspace.css"
import "@/styles/learning.css"

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.NEXT_PUBLIC_APP_URL),
  title: { default: "Rabit", template: "%s | Rabit" },
  description:
    "Rabit is a computer science documentation and learning platform.",
  applicationName: "Rabit",
  icons: {
    icon: [
      {
        url: getRabitAsset("favicon").path,
        type: "image/svg+xml",
        sizes: "any",
      },
      {
        url: getRabitAsset("app-icon").path,
        type: "image/svg+xml",
        sizes: "128x128",
      },
    ],
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html
      id="rabit-document"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      lang="en"
      data-theme={defaultAppearance}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body>
        <AppProvider>
          {children}
          <RabitScroll />
        </AppProvider>
        <Script
          src="/rabit-theme-init.js"
          strategy="beforeInteractive"
          data-tokens={[
            ...Object.values(colorTokens).map(([, variable]) => variable),
            ...Object.values(diagramTokens).map(([, variable]) => variable),
            ...Object.keys(syntaxScopes).map((key) => "--syntax-" + key),
            "--surface-shell",
            "--brand-ink",
            "--scrollbar-track",
            "--scrollbar-thumb",
            "--scrollbar-thumb-hover",
            "--scrollbar-thumb-active",
            "--studio-mascot-fill",
            "--studio-mascot-outline",
            "--studio-mascot-ear",
            "--studio-mascot-accessory",
            "--studio-mascot-environment",
            "--studio-mascot-shadow",
            "--studio-particle-background",
            "--studio-particle-primary",
            "--studio-particle-secondary",
            "--studio-particle-highlight",
          ].join(" ")}
        />
      </body>
    </html>
  )
}
