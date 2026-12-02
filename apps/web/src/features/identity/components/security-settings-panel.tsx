"use client"

import {
  securityPolicy,
  type AssuranceLevel,
  type SessionDeviceSummary,
  type VerificationChallenge,
} from "@rabit/auth"
import { downloadFile } from "@rabit/foundation/browser"
import { useConfirmation } from "@rabit/foundation/interactions"
import {
  Badge,
  Button,
  HelpTooltip,
  InlineMessage,
  SettingsCard,
  SettingsCardContent,
  SettingsCardFooter,
  SettingsCardHeader,
  SettingsRow,
  Tooltip,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { useQueryClient } from "@tanstack/react-query"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useSyncExternalStore } from "react"
import {
  signOutIdentity,
  startGoogleOAuth,
} from "@/features/identity/auth.service"
import {
  MfaEnrollmentFlow,
  useIdentityVerificationDialog,
} from "@/features/identity/components/identity-verification"
import { identityKeys } from "@/features/identity/query-keys"
import type {
  MfaFactorSummary,
  SecurityEventRecord,
} from "@/features/identity/types"
import { SecurityActivityTimeline } from "./security-activity-timeline"

const emptySubscription = () => () => {}
const clientTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone
const serverTimeZone = () => "UTC"

function formatTimestamp(iso: string | null, timeZone: string): string {
  if (!iso) return "Unavailable"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "Unavailable"
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(date)
}

export function SecuritySettingsPanel({
  email,
  lastSignInAt,
  currentAssurance,
  sessionSummary,
  lastVerifiedAt,
  factors,
  events,
}: {
  email: string | null
  lastSignInAt: string | null
  currentAssurance: AssuranceLevel | null
  sessionSummary: SessionDeviceSummary | null
  lastVerifiedAt: string | null
  factors: MfaFactorSummary[]
  events: SecurityEventRecord[]
}) {
  const timeZone = useSyncExternalStore(
    emptySubscription,
    clientTimeZone,
    serverTimeZone,
  )
  const router = useRouter()
  const queryClient = useQueryClient()
  const { confirm, dialog: confirmDialog } = useConfirmation()
  const { openVerification, dialog: verificationDialog } =
    useIdentityVerificationDialog(factors)

  const [enrollOpen, setEnrollOpen] = useState(false)
  const [replaceTarget, setReplaceTarget] = useState<MfaFactorSummary | null>(
    null,
  )
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [actionError, setActionError] = useState("")

  const verifiedFactors = factors.filter(
    (factor) => factor.status === "verified",
  )

  async function handleReauthenticate() {
    setBusyAction("reauth")
    setActionError("")
    const result = await startGoogleOAuth({
      next: "/settings/security",
      reauthenticate: true,
    })
    if (!result.ok) {
      setBusyAction(null)
      setActionError(result.error.message)
      return
    }
    window.location.assign(result.data.url)
  }

  async function submitFactorRemoval(
    factor: MfaFactorSummary,
    extraFactors: MfaFactorSummary[] = [],
  ) {
    setBusyAction(`unenroll:${factor.id}`)
    setActionError("")
    try {
      const res = await fetch("/api/identity/security/factors", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ factorId: factor.id }),
      })
      const payload = (await res.json().catch(() => null)) as {
        removed?: boolean
        error?: { message?: string }
        verificationRequired?: VerificationChallenge
      } | null

      if (res.status === 428 && payload?.verificationRequired) {
        setBusyAction(null)
        openVerification({
          ...payload.verificationRequired,
          resourceKey: factor.id,
          reauthNextPath: "/settings/security",
          onVerified: () => submitFactorRemoval(factor, extraFactors),
        })
        return
      }

      if (!res.ok) {
        setActionError(
          payload?.error?.message ?? "Unable to remove authenticator.",
        )
        return
      }

      toast.success(
        extraFactors.length > 0
          ? "Previous authenticator removed."
          : "Authenticator removed.",
      )
      router.refresh()
    } catch {
      setActionError("Unable to remove authenticator.")
    } finally {
      setBusyAction(null)
    }
  }

  async function handleRemoveFactor(factor: MfaFactorSummary) {
    if (verifiedFactors.length <= 1) {
      setActionError(
        "Two-factor authentication is mandatory for every Rabit account. Replace or enroll a second authenticator before removing this device.",
      )
      return
    }
    const accepted = await confirm({
      title: `Remove ${factor.friendlyName}?`,
      description:
        "This authenticator will no longer be accepted during sign-in. Your remaining authenticator keeps two-factor protection active.",
      confirmLabel: "Remove authenticator",
      destructive: true,
    })
    if (!accepted) return
    await submitFactorRemoval(factor)
  }

  async function submitSessionRevocation(scope: "others" | "global") {
    setBusyAction(`signout:${scope}`)
    setActionError("")
    try {
      const res = await fetch("/api/identity/security/sessions/revoke", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope }),
      })
      const payload = (await res.json().catch(() => null)) as {
        revoked?: boolean
        error?: { message?: string }
        verificationRequired?: VerificationChallenge
      } | null

      if (res.status === 428 && payload?.verificationRequired) {
        setBusyAction(null)
        openVerification({
          ...payload.verificationRequired,
          reauthNextPath: "/settings/security",
          onVerified: () => submitSessionRevocation(scope),
        })
        return
      }

      if (!res.ok) {
        setActionError(
          payload?.error?.message ?? "Unable to update active sessions.",
        )
        return
      }

      if (scope === "others") {
        await queryClient.invalidateQueries({
          queryKey: identityKeys.securityEvents(),
        })
        toast.success("Signed out other active sessions.")
        router.refresh()
        return
      }

      await queryClient.cancelQueries({ queryKey: identityKeys.all })
      queryClient.removeQueries({ queryKey: identityKeys.all })
      toast.success("Signed out everywhere.")
      router.replace("/auth")
      router.refresh()
    } catch {
      setActionError("Unable to update active sessions.")
    } finally {
      setBusyAction(null)
    }
  }

  async function handleSignOutScope(scope: "local" | "others" | "global") {
    if (scope === "local") {
      setBusyAction("signout:local")
      setActionError("")
      const result = await signOutIdentity(queryClient, "local")
      setBusyAction(null)
      if (!result.ok) {
        setActionError(result.error.message)
        return
      }
      toast.success("Signed out.")
      router.replace("/auth")
      router.refresh()
      return
    }

    const accepted = await confirm({
      title:
        scope === "global"
          ? "Sign out all sessions?"
          : "Sign out other devices?",
      description:
        scope === "global"
          ? "This ends your current session and every other active Rabit session."
          : "Every other browser and device signed into your account will be signed out.",
      confirmLabel:
        scope === "global" ? "Sign out everywhere" : "Sign out others",
      destructive: scope === "global",
    })
    if (!accepted) return
    await submitSessionRevocation(scope)
  }

  async function submitAccountExport() {
    setBusyAction("export")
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
          setBusyAction(null)
          openVerification({
            ...payload.verificationRequired,
            reauthNextPath: "/settings/security",
            onVerified: () => submitAccountExport(),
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
    } finally {
      setBusyAction(null)
    }
  }

  return (
    <main className="identity-settings-main identity-security-settings">
      <div className="identity-settings-page-head">
        <h1>Security</h1>
        <p>Manage two-factor protection, devices, and sign-in activity.</p>
      </div>

      {actionError && (
        <InlineMessage variant="danger" role="alert">
          {actionError}
        </InlineMessage>
      )}

      <div className="identity-account-grid">
        {/* 1. Mandatory Two-Factor Protection Card */}
        <SettingsCard
          variant="standard"
          className="identity-account-span-full"
          aria-labelledby="sec-mfa-heading"
        >
          <SettingsCardHeader
            icon="shield"
            titleId="sec-mfa-heading"
            title="Two-factor authentication"
            description="Every Rabit account requires an authenticator app."
            action={
              <Badge tone={verifiedFactors.length > 0 ? "success" : "warning"}>
                {verifiedFactors.length > 0
                  ? "Enabled — Required"
                  : "Setup required"}
              </Badge>
            }
          />
          <SettingsCardContent>
            <div className="ui-settings-rows-group">
              <SettingsRow
                icon="key"
                label="Account protection"
                description={`${verifiedFactors.length} verified ${
                  verifiedFactors.length === 1
                    ? "authenticator"
                    : "authenticators"
                }`}
                value={<Badge tone="note">AAL2 required</Badge>}
              />

              {verifiedFactors.map((factor) => {
                const isOnlyFactor = verifiedFactors.length <= 1
                return (
                  <SettingsRow
                    key={factor.id}
                    icon="lock"
                    label={factor.friendlyName}
                    description={`Added ${formatTimestamp(factor.createdAt, timeZone)}`}
                    value={
                      <div className="identity-row-meta">
                        {isOnlyFactor && (
                          <Tooltip
                            label="Replace authenticator"
                            description="Enroll and verify a new authenticator before retiring this device."
                          >
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              aria-label="Replace authenticator"
                              disabled={busyAction !== null}
                              onClick={() => setReplaceTarget(factor)}
                            >
                              Replace
                            </Button>
                          </Tooltip>
                        )}
                        {!isOnlyFactor && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={busyAction !== null}
                            onClick={() => void handleRemoveFactor(factor)}
                          >
                            {busyAction === `unenroll:${factor.id}`
                              ? "Removing…"
                              : "Remove"}
                          </Button>
                        )}
                      </div>
                    }
                  />
                )
              })}
            </div>
          </SettingsCardContent>
          <SettingsCardFooter>
            <span className="identity-settings-footer-note">
              Add a backup on another device or password manager.
            </span>
            <Button
              type="button"
              size="sm"
              variant="primary"
              aria-label="Add backup authenticator"
              disabled={busyAction !== null}
              onClick={() => setEnrollOpen(true)}
            >
              Add backup
            </Button>
          </SettingsCardFooter>
        </SettingsCard>

        {/* 2. Sign-in Method & Recovery Card */}
        <SettingsCard variant="standard" aria-labelledby="sec-auth-heading">
          <SettingsCardHeader
            icon="google"
            titleId="sec-auth-heading"
            title="Sign-in &amp; recovery"
            description="Manage Google sign-in and backup access."
          />
          <SettingsCardContent>
            <div className="ui-settings-rows-group">
              <SettingsRow
                icon="google"
                label="Google account"
                description={`${email ? `${email} · ` : ""}Last sign-in ${formatTimestamp(lastSignInAt, timeZone)}`}
                value={
                  <div className="identity-row-meta">
                    <Badge tone="success">Active</Badge>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyAction !== null}
                      onClick={() => void handleReauthenticate()}
                    >
                      {busyAction === "reauth"
                        ? "Redirecting…"
                        : "Verify again"}
                    </Button>
                  </div>
                }
              />
              <SettingsRow
                icon="help"
                label="Recovery options"
                description="Use a backup authenticator or synced password manager. Rabit offers no recovery codes."
                value={
                  <HelpTooltip
                    title="Recovery options"
                    description="Use a backup authenticator if you lose access to your primary device."
                  />
                }
              />
            </div>
          </SettingsCardContent>
        </SettingsCard>

        {/* 3. Policy & Active Session Card */}
        <SettingsCard variant="standard" aria-labelledby="sec-policy-heading">
          <SettingsCardHeader
            icon="settings"
            titleId="sec-policy-heading"
            title="Session &amp; policy"
            description="View this device and its verification limits."
          />
          <SettingsCardContent>
            <div className="ui-settings-rows-group">
              <SettingsRow
                icon="check"
                label="Last verification"
                description={
                  lastVerifiedAt
                    ? `Confirmed ${formatTimestamp(lastVerifiedAt, timeZone)}`
                    : "No recent verification."
                }
                value={
                  <Badge tone="note">
                    {securityPolicy.recentVerificationMinutes} min window
                  </Badge>
                }
              />
              <SettingsRow
                icon="lock"
                label="Verification limits"
                description={`${securityPolicy.sensitiveOperationIdleMinutes} min idle for sensitive actions · ${securityPolicy.maximumSessionDays} days max per session`}
                value={<Badge tone="information">Strict AAL2</Badge>}
              />
              <SettingsRow
                icon="terminal"
                label={
                  sessionSummary
                    ? `${sessionSummary.browser} on ${sessionSummary.os}`
                    : "Current browser session"
                }
                description={`${
                  sessionSummary ? `${sessionSummary.deviceCategory} · ` : ""
                }Assurance: ${
                  currentAssurance === "aal2" ? "Verified (AAL2)" : "AAL1"
                }`}
                value={
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    leading={<Icon name="logout" size={16} />}
                    disabled={busyAction !== null}
                    onClick={() => void handleSignOutScope("local")}
                  >
                    Sign out
                  </Button>
                }
              />
            </div>
          </SettingsCardContent>
        </SettingsCard>

        {/* 4. Session Revocation & Data Controls */}
        <SettingsCard
          variant="standard"
          className="identity-account-span-full"
          aria-labelledby="sec-devices-heading"
        >
          <SettingsCardHeader
            icon="alert"
            titleId="sec-devices-heading"
            title="Devices &amp; data"
            description="Manage sessions, MCP access, and exports."
          />
          <SettingsCardContent>
            <div className="ui-settings-rows-group">
              <SettingsRow
                icon="logout"
                label="Other active devices"
                description="Keep this device signed in."
                value={
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busyAction !== null}
                    onClick={() => void handleSignOutScope("others")}
                  >
                    Sign out others
                  </Button>
                }
              />
              <SettingsRow
                icon="alert"
                label="All active sessions"
                description="Includes this device."
                value={
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={busyAction !== null}
                    onClick={() => void handleSignOutScope("global")}
                  >
                    Sign out all
                  </Button>
                }
              />
              <SettingsRow
                asChild
                disclosure
                icon="code"
                label="Connected apps (MCP)"
                description="Review and revoke app access."
              >
                <Link href="/settings/mcp/connections" />
              </SettingsRow>
              <SettingsRow
                icon="download"
                label="Export account data"
                description="Profile, preferences, and saved themes."
                value={
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    leading={<Icon name="download" size={16} />}
                    disabled={busyAction !== null}
                    onClick={() => void submitAccountExport()}
                  >
                    {busyAction === "export" ? "Preparing…" : "Export JSON"}
                  </Button>
                }
              />
            </div>
          </SettingsCardContent>
        </SettingsCard>

        {/* 5. Security Activity Log */}
        <SettingsCard
          variant="standard"
          className="identity-account-span-full"
          aria-labelledby="sec-activity-heading"
        >
          <SettingsCardHeader
            icon="book"
            titleId="sec-activity-heading"
            title="Security activity"
            description="Recent sign-ins and security changes."
          />
          <SettingsCardContent>
            <SecurityActivityTimeline events={events} timeZone={timeZone} />
          </SettingsCardContent>
        </SettingsCard>
      </div>

      <MfaEnrollmentFlow
        mode="dialog"
        open={enrollOpen}
        onOpenChange={setEnrollOpen}
        mandatory={false}
        variant="additional"
        defaultFriendlyName="Backup authenticator"
        onCompleted={() => {
          setEnrollOpen(false)
          toast.success("Backup authenticator enabled.")
          router.refresh()
        }}
      />

      {replaceTarget && (
        <MfaEnrollmentFlow
          mode="dialog"
          open
          onOpenChange={(nextOpen) => {
            if (!nextOpen) setReplaceTarget(null)
          }}
          mandatory={false}
          variant="replace"
          defaultFriendlyName="Replacement authenticator"
          nextLabel="Verify to remove previous device"
          onCompleted={async (enrolled) => {
            const oldFactor = replaceTarget
            setReplaceTarget(null)
            router.refresh()
            if (oldFactor) {
              const replacementSummary: MfaFactorSummary[] = enrolled
                ? [
                    ...verifiedFactors,
                    {
                      id: enrolled.factorId,
                      friendlyName: enrolled.friendlyName,
                      factorType: "totp",
                      status: "verified",
                      createdAt: new Date().toISOString(),
                      updatedAt: new Date().toISOString(),
                    },
                  ]
                : verifiedFactors
              await submitFactorRemoval(oldFactor, replacementSummary)
            }
          }}
        />
      )}

      {verificationDialog}
      {confirmDialog}
    </main>
  )
}
