import { isMfaGateState } from "@rabit/auth"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { AccountSettingsPanel } from "@/features/identity/components/account-settings-panel"
import { IdentityShell } from "@/features/identity/components/identity-shell"
import { getServerIdentityContext } from "@/features/identity/identity.server"
import "@/features/identity/identity.css"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Account settings",
  description:
    "Manage your Rabit profile, learning preferences, theme sync, and account lifecycle.",
}

export default async function AccountSettingsPage() {
  const identity = await getServerIdentityContext()

  if (identity.state === "anonymous" || identity.state === "session_expired") {
    redirect(`/auth?next=${encodeURIComponent("/settings/account")}`)
  }

  if (isMfaGateState(identity.state)) {
    redirect(`/auth/verify?next=${encodeURIComponent("/settings/account")}`)
  }

  if (identity.state === "onboarding_required") {
    redirect(`/onboarding?next=${encodeURIComponent("/settings/account")}`)
  }

  const dailyStudy = identity.preferences?.daily_study_minutes
  const initialDailyStudyMinutes =
    dailyStudy === 0 ||
    dailyStudy === 15 ||
    dailyStudy === 30 ||
    dailyStudy === 60
      ? dailyStudy
      : null

  return (
    <IdentityShell authenticated showSettingsNav>
      <AccountSettingsPanel
        email={identity.user?.email ?? null}
        createdAt={identity.user?.createdAt ?? new Date().toISOString()}
        factors={identity.factors}
        profile={identity.profile}
        initialInterests={identity.interests}
        initialGoals={identity.goals}
        initialDailyStudyMinutes={initialDailyStudyMinutes}
        cloudAppearance={identity.appearance}
        cloudThemes={identity.customThemes}
        favoriteBuiltinThemes={identity.favoriteThemes.builtin}
      />
    </IdentityShell>
  )
}
