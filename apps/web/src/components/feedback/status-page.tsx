import type { ReactNode } from "react"
import { AppearanceSwitch } from "@/components/appearance-switch"
import { RabitBrand } from "@/components/brand"

export function StatusPage({
  children,
  standalone = false,
}: {
  children: ReactNode
  standalone?: boolean
}) {
  return (
    <main className="rabit-status-page">
      <div className="rabit-status-header">
        <RabitBrand home className="rabit-status-brand" />
        {!standalone && <AppearanceSwitch />}
      </div>
      <div className="rabit-status-main">{children}</div>
    </main>
  )
}
