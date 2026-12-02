import type { ReactNode } from "react"
import { Toast, TooltipProvider } from "@rabit/ui"
import { ConnectionFeedback } from "@/components/feedback/connection-feedback"
import { AssetImage } from "@/components/illustrations/illustration-frame"
import { AppearanceRealtimeBridge } from "@/features/identity/components/appearance-realtime-bridge"
import { RewardPresentationProvider } from "@/features/learning/rewards/reward-provider"
import { CommandCenter } from "@/features/search/components/command-center"
import "@/features/search/components/command-center.css"
import { CommandCenterProvider } from "@/features/search/context"

import { QueryProvider } from "./query-provider"
import { ThemeProvider } from "./theme-provider"

const toastIcons = {
  success: <AssetImage name="success" decorative priority />,
  error: <AssetImage name="failed" decorative priority />,
  warning: <AssetImage name="maintenance" decorative priority />,
  info: <AssetImage name="coming-soon" decorative priority />,
  loading: <AssetImage name="loading" decorative priority />,
}

export function AppProvider({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <ThemeProvider>
        <TooltipProvider delayDuration={350} skipDelayDuration={300}>
          <CommandCenterProvider>
            <RewardPresentationProvider>
              {children}
              <AppearanceRealtimeBridge />
              <CommandCenter />
              <Toast icons={toastIcons} />
              <ConnectionFeedback />
            </RewardPresentationProvider>
          </CommandCenterProvider>
        </TooltipProvider>
      </ThemeProvider>
    </QueryProvider>
  )
}
