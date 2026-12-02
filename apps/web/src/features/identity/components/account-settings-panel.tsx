"use client"

import {
  generateAvatar,
  renderAvatarSvg,
  resolveSafeAvatarPalette,
} from "@rabit/avatar"
import {
  accountPreferencesUpdateSchema,
  accountProfileUpdateSchema,
  experienceLevels,
  interestCatalog,
  learningGoalsCatalog,
  studyTargetOptions,
  type VerificationChallenge,
} from "@rabit/auth"
import { downloadFile } from "@rabit/foundation/browser"
import { useConfirmation } from "@rabit/foundation/interactions"
import {
  Avatar,
  Badge,
  Button,
  DisabledTooltip,
  FormField,
  HelpTooltip,
  InlineMessage,
  Input,
  Loader,
  SelectField,
  SettingsCard,
  SettingsCardContent,
  SettingsCardFooter,
  SettingsCardHeader,
  SettingsRow,
  Textarea,
  Tooltip,
  TruncatedTooltip,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useQueryClient } from "@tanstack/react-query"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  applyCloudAppearanceToStudio,
  buildCloudAppearanceSyncPayload,
  hasGuestAppearanceConflict,
} from "@/features/identity/appearance-sync"
import { signOutIdentity } from "@/features/identity/auth.service"
import { useIdentityVerificationDialog } from "@/features/identity/components/identity-verification"
import type {
  AppearancePreferencesRow,
  MfaFactorSummary,
  ProfileRow,
  UserThemeRow,
} from "@/features/identity/types"
import { useAppearance } from "@/hooks/use-appearance"
import { useThemeStudio } from "@/lib/theme/store"

const experienceSelectOptions = experienceLevels.map((item) => ({
  value: item.value,
  label: item.label,
  description: item.description,
}))

type DensityOption = "compact" | "comfortable" | "spacious"
type ExperienceOption = "beginner" | "intermediate" | "advanced" | null

type ProfileSnapshot = {
  displayName: string
  username: string
  bio: string
  experience: ExperienceOption
}

type PreferencesSnapshot = {
  interests: string[]
  goals: string[]
  dailyStudyMinutes: 0 | 15 | 30 | 60 | null
}

function normalizeExperience(value: unknown): ExperienceOption {
  return value === "beginner" ||
    value === "intermediate" ||
    value === "advanced"
    ? value
    : null
}

function sameStringSet(a: readonly string[], b: readonly string[]) {
  if (a.length !== b.length) return false
  const sortedA = [...a].sort()
  const sortedB = [...b].sort()
  return sortedA.every((item, idx) => item === sortedB[idx])
}

export function AccountSettingsPanel({
  email,
  factors,
  profile,
  initialInterests,
  initialGoals,
  initialDailyStudyMinutes,
  cloudAppearance,
  cloudThemes,
  favoriteBuiltinThemes,
}: {
  email: string | null
  createdAt?: string
  factors: MfaFactorSummary[]
  profile: ProfileRow | null
  initialInterests: string[]
  initialGoals: string[]
  initialDailyStudyMinutes: 0 | 15 | 30 | 60 | null
  cloudAppearance: AppearancePreferencesRow | null
  cloudThemes: UserThemeRow[]
  favoriteBuiltinThemes: string[]
}) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { confirm, dialog } = useConfirmation()
  const { openVerification, dialog: verificationDialog } =
    useIdentityVerificationDialog(factors)
  const { preference, resolved, setPreference } = useAppearance()
  const library = useThemeStudio((state) => state.library)

  const [savedProfile, setSavedProfile] = useState<ProfileSnapshot>(() => ({
    displayName: profile?.display_name ?? "",
    username: profile?.username ?? "",
    bio: profile?.bio ?? "",
    experience: normalizeExperience(profile?.experience),
  }))

  const [displayName, setDisplayName] = useState(savedProfile.displayName)
  const [username, setUsername] = useState(savedProfile.username)
  const [bio, setBio] = useState(savedProfile.bio)
  const [experience, setExperience] = useState<ExperienceOption>(
    savedProfile.experience,
  )

  const [savedPreferences, setSavedPreferences] = useState<PreferencesSnapshot>(
    () => ({
      interests: initialInterests,
      goals: initialGoals,
      dailyStudyMinutes: initialDailyStudyMinutes,
    }),
  )

  const [interests, setInterests] = useState<string[]>(initialInterests)
  const [goals, setGoals] = useState<string[]>(initialGoals)
  const [dailyStudyMinutes, setDailyStudyMinutes] = useState<
    0 | 15 | 30 | 60 | null
  >(initialDailyStudyMinutes)

  const rawDensity = cloudAppearance?.density
  const [density, setDensity] = useState<DensityOption>(
    rawDensity === "compact" ||
      rawDensity === "comfortable" ||
      rawDensity === "spacious"
      ? rawDensity
      : "comfortable",
  )

  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({})
  const [usernameStatus, setUsernameStatus] = useState<
    "idle" | "checking" | "available" | "unavailable"
  >("idle")
  const [usernameHint, setUsernameHint] = useState("")
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPrefs, setSavingPrefs] = useState(false)
  const [syncingAppearance, setSyncingAppearance] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [actionError, setActionError] = useState("")

  const checkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const usernameAbortRef = useRef<AbortController | null>(null)
  const displayNameInputRef = useRef<HTMLInputElement>(null)
  const [revision, setRevision] = useState(cloudAppearance?.revision ?? 1)

  const isProfileDirty =
    displayName !== savedProfile.displayName ||
    username !== savedProfile.username ||
    bio !== savedProfile.bio ||
    experience !== savedProfile.experience

  const isPreferencesDirty =
    !sameStringSet(interests, savedPreferences.interests) ||
    !sameStringSet(goals, savedPreferences.goals) ||
    dailyStudyMinutes !== savedPreferences.dailyStudyMinutes

  const hasUnsavedChanges = isProfileDirty || isPreferencesDirty

  useEffect(() => {
    return () => {
      if (checkTimerRef.current) clearTimeout(checkTimerRef.current)
      usernameAbortRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (!hasUnsavedChanges) return
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [hasUnsavedChanges])

  const guestDiverged = useMemo(
    () =>
      hasGuestAppearanceConflict({
        cloudAppearance,
        cloudThemes,
        localPreference: preference,
        localLibrary: library,
      }),
    [cloudAppearance, cloudThemes, preference, library],
  )

  const verifiedFactorsCount = useMemo(
    () => factors.filter((factor) => factor.status === "verified").length,
    [factors],
  )

  function scheduleUsernameCheck(candidate: string) {
    if (checkTimerRef.current) clearTimeout(checkTimerRef.current)
    usernameAbortRef.current?.abort()

    const normalized = candidate.trim().toLowerCase()
    if (!normalized || normalized === savedProfile.username) {
      setUsernameStatus("idle")
      setUsernameHint("")
      return
    }

    setUsernameStatus("checking")
    setUsernameHint("Checking availability…")

    checkTimerRef.current = setTimeout(async () => {
      const controller = new AbortController()
      usernameAbortRef.current = controller
      try {
        const res = await fetch(
          `/api/identity/username?candidate=${encodeURIComponent(normalized)}`,
          { cache: "no-store", signal: controller.signal },
        )
        const payload = (await res.json()) as {
          valid?: boolean
          available?: boolean
          reason?: string
        }
        if (controller.signal.aborted) return
        if (!payload.valid || !payload.available) {
          setUsernameStatus("unavailable")
          setUsernameHint(payload.reason ?? "That username is unavailable.")
          return
        }
        setUsernameStatus("available")
        setUsernameHint("Username is available.")
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return
        setUsernameStatus("idle")
        setUsernameHint("")
      }
    }, 280)
  }

  function handleCancelProfile() {
    if (checkTimerRef.current) clearTimeout(checkTimerRef.current)
    usernameAbortRef.current?.abort()
    setDisplayName(savedProfile.displayName)
    setUsername(savedProfile.username)
    setBio(savedProfile.bio)
    setExperience(savedProfile.experience)
    setProfileErrors({})
    setUsernameStatus("idle")
    setUsernameHint("")
  }

  function handleCancelPreferences() {
    setInterests(savedPreferences.interests)
    setGoals(savedPreferences.goals)
    setDailyStudyMinutes(savedPreferences.dailyStudyMinutes)
  }

  async function handleSaveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (savingProfile || !isProfileDirty) return
    setActionError("")

    const parsed = accountProfileUpdateSchema.safeParse({
      displayName,
      username,
      bio,
      experience,
    })
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "root")
        if (!nextErrors[key]) nextErrors[key] = issue.message
      }
      setProfileErrors(nextErrors)
      return
    }

    setProfileErrors({})
    setSavingProfile(true)
    try {
      const res = await fetch("/api/identity/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: parsed.data }),
      })
      const payload = (await res.json().catch(() => null)) as {
        error?: {
          message?: string
          fieldErrors?: Record<string, string[]>
        }
      } | null
      if (!res.ok) {
        const usernameErr = payload?.error?.fieldErrors?.username?.[0]
        if (usernameErr) {
          setProfileErrors({ username: usernameErr })
          setUsernameStatus("unavailable")
        }
        setActionError(
          payload?.error?.message ?? "Unable to save profile updates.",
        )
        return
      }

      setSavedProfile({
        displayName: parsed.data.displayName,
        username: parsed.data.username,
        bio: parsed.data.bio ?? "",
        experience: normalizeExperience(parsed.data.experience),
      })
      setUsernameStatus("idle")
      setUsernameHint("")
      toast.success("Profile updated.")
      window.dispatchEvent(new CustomEvent("rabit:account-updated"))
      router.refresh()
    } catch {
      setActionError("Unable to save profile updates.")
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleSavePreferences() {
    if (savingPrefs || !isPreferencesDirty) return
    setActionError("")

    const parsed = accountPreferencesUpdateSchema.safeParse({
      interests,
      goals,
      dailyStudyMinutes,
    })
    if (!parsed.success) {
      setActionError("Review your learning preference selections.")
      return
    }

    setSavingPrefs(true)
    try {
      const res = await fetch("/api/identity/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferences: parsed.data }),
      })
      if (!res.ok) {
        setActionError("Unable to save learning preferences.")
        return
      }
      setSavedPreferences({
        interests: parsed.data.interests ?? interests,
        goals: parsed.data.goals ?? goals,
        dailyStudyMinutes: parsed.data.dailyStudyMinutes ?? dailyStudyMinutes,
      })
      toast.success("Learning preferences saved.")
      router.refresh()
    } catch {
      setActionError("Unable to save learning preferences.")
    } finally {
      setSavingPrefs(false)
    }
  }

  async function handleSyncAppearanceToCloud(force = false) {
    if (syncingAppearance) return
    setSyncingAppearance(true)
    setActionError("")
    try {
      const syncBody = buildCloudAppearanceSyncPayload({
        preference,
        library,
        density,
        expectedRevision: revision,
        force,
      })
      const res = await fetch("/api/identity/appearance", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(syncBody),
      })

      if (res.status === 409) {
        const conflict = (await res.json().catch(() => null)) as {
          serverRevision?: number
        } | null
        if (conflict?.serverRevision) setRevision(conflict.serverRevision)
        setActionError(
          "Account appearance changed in another session. Review or force overwrite below.",
        )
        return
      }

      if (!res.ok) {
        setActionError("Unable to sync appearance settings.")
        return
      }

      const data = (await res.json()) as {
        preferences?: AppearancePreferencesRow
      }
      if (data.preferences?.revision) {
        setRevision(data.preferences.revision)
      }
      toast.success("Appearance settings synced to your account.")
      router.refresh()
    } catch {
      setActionError("Unable to sync appearance settings.")
    } finally {
      setSyncingAppearance(false)
    }
  }

  function handleApplyCloudAppearance() {
    if (!cloudAppearance) return
    applyCloudAppearanceToStudio({
      cloudAppearance,
      cloudThemes,
      favoriteBuiltins: favoriteBuiltinThemes,
      setPreference,
    })
    toast.success("Applied your saved account theme settings.")
  }

  async function handleExportAccountData() {
    setActionError("")
    try {
      const res = await fetch("/api/identity/account/export", {
        cache: "no-store",
      })
      if (res.status === 428) {
        const payload = (await res.json().catch(() => null)) as {
          verificationRequired?: VerificationChallenge
        } | null
        if (payload?.verificationRequired) {
          openVerification({
            ...payload.verificationRequired,
            reauthNextPath: "/settings/account",
            onVerified: () => handleExportAccountData(),
          })
          return
        }
      }
      if (!res.ok) {
        setActionError("Unable to export account data.")
        return
      }
      const jsonText = await res.text()
      downloadFile(jsonText, "rabit-account-export.json", "application/json")
      toast.success("Account export downloaded.")
    } catch {
      setActionError("Unable to export account data.")
    }
  }

  async function submitAccountDeletion() {
    setDeleting(true)
    setActionError("")
    try {
      const res = await fetch("/api/identity/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: "DELETE" }),
      })
      const payload = (await res.json().catch(() => null)) as {
        error?: { message?: string }
        verificationRequired?: VerificationChallenge
      } | null

      if (res.status === 428 && payload?.verificationRequired) {
        setDeleting(false)
        openVerification({
          ...payload.verificationRequired,
          reauthNextPath: "/settings/account",
          onVerified: () => submitAccountDeletion(),
        })
        return
      }

      if (!res.ok) {
        setActionError(
          payload?.error?.message ?? "Unable to delete your account.",
        )
        setDeleting(false)
        return
      }

      queryClient.clear()
      toast.success("Your account has been permanently deleted.")
      router.replace("/auth")
      router.refresh()
    } catch {
      setActionError("Unable to delete your account.")
      setDeleting(false)
    }
  }

  async function handleDeleteAccount() {
    const confirmed = await confirm({
      title: "Delete your Rabit account?",
      description:
        "This permanently removes your profile, onboarding records, custom themes, and authentication credentials. This cannot be undone.",
      confirmLabel: "Permanently delete account",
      destructive: true,
      match: "DELETE",
    })
    if (!confirmed) return
    await submitAccountDeletion()
  }

  async function handleSignOut() {
    if (signingOut) return
    setSigningOut(true)
    const result = await signOutIdentity(queryClient, "local")
    setSigningOut(false)
    if (!result.ok) {
      toast.error(result.error.message)
      return
    }
    router.replace("/auth")
    router.refresh()
  }

  function toggleSelection(
    list: string[],
    setter: (next: string[]) => void,
    key: string,
  ) {
    setter(
      list.includes(key) ? list.filter((item) => item !== key) : [...list, key],
    )
  }

  function handleDownloadAvatar() {
    if (!profile?.avatar_seed) return
    const mode = resolved === "light" ? "light" : "dark"
    const styles =
      typeof window !== "undefined"
        ? getComputedStyle(document.documentElement)
        : null
    const palette = resolveSafeAvatarPalette({
      seed: profile.avatar_seed,
      mode,
      background: styles?.getPropertyValue("--surface-elevated").trim(),
      foreground: styles?.getPropertyValue("--foreground").trim(),
    })
    const geometry = generateAvatar({
      seed: profile.avatar_seed,
      version: profile.avatar_version ?? 1,
      palette,
    })
    const svg = renderAvatarSvg(geometry, { size: 160 })
    downloadFile(svg, "rabit-avatar.svg", "image/svg+xml")
    toast.success("Avatar SVG downloaded.")
  }

  const profileSaveDisabled =
    !isProfileDirty ||
    savingProfile ||
    usernameStatus === "checking" ||
    usernameStatus === "unavailable"

  const profileSaveDisabledReason = savingProfile
    ? "Saving profile updates…"
    : usernameStatus === "checking"
      ? "Wait for username availability verification"
      : usernameStatus === "unavailable"
        ? "Resolve the unavailable username before saving"
        : !isProfileDirty
          ? "No unsaved profile changes"
          : undefined

  const effectiveTitle = savedProfile.displayName || displayName || "Account"
  const effectiveHandle = savedProfile.username || username

  return (
    <main className="identity-settings-main identity-account-settings">
      <header className="identity-settings-page-head">
        <h1>Account settings</h1>
        <p>Manage your profile, sign-in, and preferences.</p>
      </header>

      {actionError && (
        <InlineMessage variant="danger" role="alert">
          {actionError}
        </InlineMessage>
      )}

      <div className="identity-account-grid">
        {/* 1. Profile Overview Card */}
        <SettingsCard
          variant="profile"
          className="identity-account-span-full"
          aria-labelledby="acc-overview-heading"
        >
          <div className="identity-profile-banner-inner">
            <div className="identity-profile-summary">
              <div className="identity-profile-avatar-wrap">
                <Avatar
                  seed={profile?.avatar_seed}
                  version={profile?.avatar_version ?? 1}
                  name={effectiveTitle || effectiveHandle || email || "Rabit"}
                  size="2xl"
                  shape="rounded"
                  decorative
                />
              </div>
              <div className="identity-profile-summary-copy">
                <h2 id="acc-overview-heading">
                  <TruncatedTooltip text={effectiveTitle} />
                </h2>
                <p className="identity-profile-identity-line">
                  <TruncatedTooltip
                    className="identity-profile-handle"
                    text={
                      effectiveHandle ? `@${effectiveHandle}` : "No handle yet"
                    }
                  />
                  {email && (
                    <TruncatedTooltip
                      className="identity-profile-email"
                      text={email}
                    />
                  )}
                </p>
                {savedProfile.bio && (
                  <p className="identity-profile-bio">{savedProfile.bio}</p>
                )}
                <div className="identity-profile-summary-meta">
                  <Badge tone="note">Google</Badge>
                  <Badge
                    tone={verifiedFactorsCount > 0 ? "success" : "warning"}
                  >
                    {verifiedFactorsCount > 0 ? "2FA active" : "2FA required"}
                  </Badge>
                </div>
              </div>
            </div>
            <div className="identity-profile-actions">
              {profile?.avatar_seed && (
                <Tooltip
                  label="Download avatar SVG"
                  description="Export your deterministic geometric avatar"
                  side="bottom"
                >
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label="Download avatar"
                    leading={<Icon name="download" size={16} />}
                    onClick={handleDownloadAvatar}
                  >
                    Download
                  </Button>
                </Tooltip>
              )}
              <Button
                type="button"
                size="sm"
                variant="secondary"
                leading={<Icon name="user" size={16} />}
                onClick={() => {
                  displayNameInputRef.current?.focus()
                  displayNameInputRef.current?.scrollIntoView({
                    block: "center",
                    behavior: "smooth",
                  })
                }}
              >
                Edit profile
              </Button>
            </div>
          </div>
        </SettingsCard>

        {/* 2. Personal Information Card */}
        <SettingsCard
          variant="form"
          className="identity-account-span-full"
          aria-labelledby="acc-profile-heading"
        >
          <SettingsCardHeader
            icon="user"
            titleId="acc-profile-heading"
            title="Personal information"
            description="Update your name, username, bio, and experience."
          />
          <form onSubmit={handleSaveProfile}>
            <SettingsCardContent>
              <div className="identity-form-fields-two">
                <FormField
                  id="account-display-name"
                  label="Display name"
                  required
                  error={profileErrors.displayName}
                  labelHelp={
                    <HelpTooltip
                      title="Display name"
                      description="Your display name appears in your workspace header and account overview. Up to 80 characters."
                    />
                  }
                >
                  {(props) => (
                    <Input
                      {...props}
                      ref={displayNameInputRef}
                      value={displayName}
                      maxLength={80}
                      placeholder="Your display name"
                      onChange={(event) => setDisplayName(event.target.value)}
                    />
                  )}
                </FormField>

                <FormField
                  id="account-username"
                  label="Username"
                  required
                  error={profileErrors.username}
                  labelHelp={
                    <HelpTooltip
                      title="Your public identity"
                      description="Your username identifies your profile across Rabit. It must be unique and use 3–30 lowercase letters, numbers, or underscores."
                    />
                  }
                >
                  {(props) => (
                    <Input
                      {...props}
                      value={username}
                      maxLength={30}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      placeholder="username"
                      onChange={(event) => {
                        const next = event.target.value
                          .toLowerCase()
                          .replace(/\s+/g, "")
                        setProfileErrors((prev) => {
                          const copy = { ...prev }
                          delete copy.username
                          return copy
                        })
                        setUsername(next)
                        scheduleUsernameCheck(next)
                      }}
                    />
                  )}
                </FormField>
              </div>

              {(usernameHint || usernameStatus === "checking") && (
                <div
                  className="identity-username-status"
                  role="status"
                  aria-live="polite"
                >
                  {usernameStatus === "checking" && <Loader size="xs" />}
                  {usernameStatus === "available" && (
                    <Icon name="check" size={12} />
                  )}
                  <span>{usernameHint}</span>
                </div>
              )}

              <FormField
                id="account-bio"
                label="Bio"
                error={profileErrors.bio}
                labelHelp={
                  <HelpTooltip
                    title="Profile bio"
                    description="Short plain-text engineering bio up to 280 characters. Formatting scripts or markup are not executed."
                  />
                }
              >
                {(props) => (
                  <Textarea
                    {...props}
                    rows={3}
                    maxLength={280}
                    showCount
                    placeholder="Tell others about your engineering interests"
                    value={bio}
                    onChange={(event) => setBio(event.target.value)}
                  />
                )}
              </FormField>

              <FormField id="account-experience" label="Experience level">
                {(props) => (
                  <SelectField
                    id={props.id}
                    label="Experience level"
                    options={experienceSelectOptions}
                    value={experience ?? undefined}
                    placeholder="Select experience"
                    onValueChange={(nextValue) =>
                      setExperience(
                        nextValue as "beginner" | "intermediate" | "advanced",
                      )
                    }
                  />
                )}
              </FormField>
            </SettingsCardContent>

            <SettingsCardFooter>
              <Button
                type="button"
                variant="secondary"
                disabled={!isProfileDirty || savingProfile}
                onClick={handleCancelProfile}
              >
                Cancel
              </Button>
              <DisabledTooltip
                disabled={profileSaveDisabled}
                reason={profileSaveDisabledReason}
              >
                <Button
                  type="submit"
                  variant="primary"
                  loading={savingProfile}
                  loadingText="Saving…"
                  disabled={profileSaveDisabled}
                >
                  Save changes
                </Button>
              </DisabledTooltip>
            </SettingsCardFooter>
          </form>
        </SettingsCard>

        {/* 3. Connected Identity Card */}
        <SettingsCard variant="readonly" aria-labelledby="acc-identity-heading">
          <SettingsCardHeader
            icon="google"
            titleId="acc-identity-heading"
            title="Connected identity"
            description="Authentication provider linked to your Rabit account."
          />
          <SettingsCardContent>
            <div className="ui-settings-rows-group">
              <SettingsRow
                icon="google"
                label="Google account"
                description={email ?? "Authenticated Google identity"}
                value={<Badge tone="success">Connected</Badge>}
              />
            </div>
          </SettingsCardContent>
        </SettingsCard>

        {/* 4. Security Overview Card */}
        <SettingsCard variant="standard" aria-labelledby="acc-security-heading">
          <SettingsCardHeader
            icon="shield"
            titleId="acc-security-heading"
            title="Account security"
            description="Manage verification, authenticators, and active session access."
          />
          <SettingsCardContent>
            <div className="ui-settings-rows-group">
              <SettingsRow
                icon="key"
                label="Mandatory two-factor authentication"
                description="Compulsory TOTP authenticator protection for every Rabit account"
                value={
                  <Badge
                    tone={verifiedFactorsCount > 0 ? "success" : "warning"}
                  >
                    {verifiedFactorsCount > 0
                      ? `${verifiedFactorsCount} verified`
                      : "Setup required"}
                  </Badge>
                }
              />
              <SettingsRow
                icon="help"
                label="Recovery readiness"
                description="Enroll a backup authenticator in Security settings to prevent device lockout"
                value={<Badge tone="note">TOTP enforced</Badge>}
              />
              <SettingsRow
                asChild
                disclosure
                icon="shield"
                label="Security settings"
                description="Manage verification, authenticators, replacement, and active sessions"
              >
                <Link href="/settings/security" />
              </SettingsRow>
            </div>
          </SettingsCardContent>
        </SettingsCard>

        {/* 5. Account Preferences Card */}
        <SettingsCard
          variant="form"
          className="identity-account-span-full"
          aria-labelledby="acc-preferences-heading"
        >
          <SettingsCardHeader
            icon="settings"
            titleId="acc-preferences-heading"
            title="Preferences & sync"
            description="Manage workspace reading density, cloud theme sync, and learning preferences."
          />
          <SettingsCardContent>
            <div className="ui-settings-rows-group">
              <SettingsRow
                icon="settings"
                label="Reading density"
                description="Applied when syncing workspace appearance preferences"
                control={
                  <div className="identity-action-group">
                    {(["compact", "comfortable", "spacious"] as const).map(
                      (item) => (
                        <Button
                          key={item}
                          type="button"
                          size="sm"
                          variant={density === item ? "primary" : "outline"}
                          onClick={() => setDensity(item)}
                        >
                          {item.charAt(0).toUpperCase() + item.slice(1)}
                        </Button>
                      ),
                    )}
                  </div>
                }
              />

              <SettingsRow
                icon="sun"
                label="Theme Studio sync"
                description={`Mode: ${preference ?? "dark"} · Custom themes stored locally: ${library.themes.length}`}
                control={
                  <div className="identity-action-group">
                    {guestDiverged && cloudAppearance && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={syncingAppearance}
                        onClick={handleApplyCloudAppearance}
                      >
                        Load cloud theme
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      loading={syncingAppearance}
                      loadingText="Syncing…"
                      disabled={syncingAppearance}
                      onClick={() => void handleSyncAppearanceToCloud(false)}
                    >
                      Save to account
                    </Button>
                  </div>
                }
              />

              <SettingsRow
                asChild
                disclosure
                icon="sun"
                label="Appearance & Typography"
                description="Customize themes, surface depth, and reading fonts in Theme Studio"
              >
                <Link href="/settings/appearance" />
              </SettingsRow>
            </div>

            {guestDiverged && cloudAppearance && (
              <InlineMessage variant="warning">
                This browser has theme settings that differ from your saved
                account settings.
              </InlineMessage>
            )}

            <div className="identity-form-stack">
              <div className="identity-form-stack">
                <span className="ui-label">Topics of interest</span>
                <div className="identity-selection-grid">
                  {interestCatalog.map((topic) => {
                    const selected = interests.includes(topic.key)
                    return (
                      <button
                        key={topic.key}
                        type="button"
                        className="identity-grid-option"
                        aria-pressed={selected}
                        onClick={() =>
                          toggleSelection(interests, setInterests, topic.key)
                        }
                      >
                        <span>{topic.label}</span>
                        {topic.published && <Badge tone="success">Docs</Badge>}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="identity-form-stack">
                <span className="ui-label">Learning goals</span>
                <div className="identity-selection-grid">
                  {learningGoalsCatalog.map((goal) => {
                    const selected = goals.includes(goal.key)
                    return (
                      <button
                        key={goal.key}
                        type="button"
                        className="identity-grid-option"
                        aria-pressed={selected}
                        onClick={() =>
                          toggleSelection(goals, setGoals, goal.key)
                        }
                      >
                        <span>{goal.label}</span>
                        {selected && <Icon name="check" size={16} />}
                      </button>
                    )
                  })}
                </div>
              </div>

              <FormField id="account-study-target" label="Daily study target">
                {(props) => (
                  <SelectField
                    id={props.id}
                    label="Daily study target"
                    options={studyTargetOptions}
                    value={
                      dailyStudyMinutes !== null
                        ? String(dailyStudyMinutes)
                        : undefined
                    }
                    placeholder="Select a target"
                    onValueChange={(nextValue) =>
                      setDailyStudyMinutes(
                        Number(nextValue) as 0 | 15 | 30 | 60,
                      )
                    }
                  />
                )}
              </FormField>
            </div>
          </SettingsCardContent>

          <SettingsCardFooter>
            <Button
              type="button"
              variant="secondary"
              disabled={!isPreferencesDirty || savingPrefs}
              onClick={handleCancelPreferences}
            >
              Cancel
            </Button>
            <DisabledTooltip
              disabled={!isPreferencesDirty || savingPrefs}
              reason={
                savingPrefs
                  ? "Saving learning preferences…"
                  : "No unsaved preference changes"
              }
            >
              <Button
                type="button"
                variant="primary"
                loading={savingPrefs}
                loadingText="Saving…"
                disabled={!isPreferencesDirty || savingPrefs}
                onClick={() => void handleSavePreferences()}
              >
                Save preferences
              </Button>
            </DisabledTooltip>
          </SettingsCardFooter>
        </SettingsCard>

        {/* 6. Data & Privacy Card */}
        <SettingsCard variant="standard" aria-labelledby="acc-privacy-heading">
          <SettingsCardHeader
            icon="download"
            titleId="acc-privacy-heading"
            title="Data & privacy"
            description="Export your stored account records or inspect authorized MCP applications."
          />
          <SettingsCardContent>
            <div className="ui-settings-rows-group">
              <SettingsRow
                icon="download"
                label="Export account data"
                description="Download your profile, preferences, and saved themes as JSON"
                control={
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    leading={<Icon name="download" size={16} />}
                    onClick={() => void handleExportAccountData()}
                  >
                    Export data
                  </Button>
                }
              />
              <SettingsRow
                asChild
                disclosure
                icon="share"
                label="Connected MCP applications"
                description="Review and revoke external AI tool permissions"
              >
                <Link href="/settings/mcp/connections" />
              </SettingsRow>
            </div>
          </SettingsCardContent>
        </SettingsCard>

        {/* 7. Account Management Card */}
        <SettingsCard
          variant="destructive"
          aria-labelledby="acc-manage-heading"
        >
          <SettingsCardHeader
            icon="alert"
            titleId="acc-manage-heading"
            title="Account management"
            description="Sign out of this device or permanently delete your account."
          />
          <SettingsCardContent>
            <div className="ui-settings-rows-group">
              <SettingsRow
                icon="logout"
                label="Sign out"
                description="Sign out of your current Rabit session on this browser"
                control={
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    loading={signingOut}
                    loadingText="Signing out…"
                    onClick={() => void handleSignOut()}
                  >
                    Sign out
                  </Button>
                }
              />
              <SettingsRow
                destructive
                icon="alert"
                label="Delete Rabit account"
                description="Permanently remove your profile, preferences, and synced themes"
                control={
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    loading={deleting}
                    loadingText="Deleting…"
                    onClick={() => void handleDeleteAccount()}
                  >
                    Delete account
                  </Button>
                }
              />
            </div>
          </SettingsCardContent>
        </SettingsCard>

        {/* Mobile Settings Directory (< 64rem) */}
        <SettingsCard
          variant="compact"
          className="identity-account-span-full identity-mobile-settings-directory"
          aria-labelledby="acc-mobile-dir-heading"
        >
          <SettingsCardHeader
            icon="folder"
            titleId="acc-mobile-dir-heading"
            title="All settings"
            description="Navigate across Personal, Customization, and Developer settings."
          />
          <SettingsCardContent>
            <div className="ui-settings-rows-group">
              <SettingsRow
                asChild
                disclosure
                icon="shield"
                label="Security"
                description="MFA authenticators & active sessions"
              >
                <Link href="/settings/security" />
              </SettingsRow>
              <SettingsRow
                asChild
                disclosure
                icon="sun"
                label="Appearance"
                description="Themes, colors & surface tokens"
              >
                <Link href="/settings/appearance" />
              </SettingsRow>
              <SettingsRow
                asChild
                disclosure
                icon="wrap-text"
                label="Typography"
                description="Interface, reading & code fonts"
              >
                <Link href="/settings/appearance/fonts" />
              </SettingsRow>
              <SettingsRow
                asChild
                disclosure
                icon="share"
                label="MCP Connections"
                description="Authorized clients & scopes"
              >
                <Link href="/settings/mcp/connections" />
              </SettingsRow>
              <SettingsRow
                asChild
                disclosure
                icon="lock"
                label="MCP Permissions"
                description="Server scope access & defaults"
              >
                <Link href="/settings/mcp/permissions" />
              </SettingsRow>
            </div>
          </SettingsCardContent>
        </SettingsCard>
      </div>

      {verificationDialog}
      {dialog}
    </main>
  )
}
