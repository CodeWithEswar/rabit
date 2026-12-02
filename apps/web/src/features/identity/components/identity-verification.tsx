"use client"

import {
  enrollFactorSchema,
  operationPolicies,
  totpCodeSchema,
  type VerificationChallenge,
  type VerificationMethod,
  type VerificationPurpose,
} from "@rabit/auth"
import { copyText } from "@rabit/foundation/browser"
import {
  Avatar,
  Badge,
  BevelFrame,
  Button,
  Dialog,
  FieldError,
  FormField,
  HelpTooltip,
  IconButton,
  InlineMessage,
  Input,
  Label,
  OTPInput,
  SelectField,
  Tooltip,
  toast,
} from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import { cn } from "@rabit/ui/lib/utils"
import Link from "next/link"
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react"
import { RabitBrand } from "@/components/brand"
import { startGoogleOAuth } from "@/features/identity/auth.service"
import { SecurityIllustration } from "@/features/identity/components/security-illustration"
import type { MfaFactorSummary } from "@/features/identity/types"
import { createSupabaseBrowserClient } from "@/lib/supabase/client"

export type SecurityUserContext = {
  displayName: string
  email?: string | null
  avatarSeed?: string | null
  avatarVersion?: number | null
  providerLabel?: string
}

export type IdentityVerificationProps = {
  mode: "page" | "dialog" | "enrollment"
  open?: boolean
  onOpenChange?: (open: boolean) => void
  dismissible?: boolean
  purpose: VerificationPurpose
  method?: VerificationMethod
  factors?: MfaFactorSummary[]
  defaultFactorId?: string
  resourceKey?: string
  title?: string
  description?: string
  submitLabel?: string
  pendingLabel?: string
  cancelLabel?: string
  reauthNextPath?: string
  recoverySupported?: boolean
  userContext?: SecurityUserContext
  onSignOut?: () => Promise<void> | void
  signOutPending?: boolean
  onVerified: (result: {
    verified: boolean
    grantId?: string
    verifiedAt?: string
  }) => void | Promise<void>
  onCancel?: () => void
}

export type MfaEnrollmentStep =
  "intro" | "qr" | "verify" | "recovery" | "success"

export type MfaEnrollmentFixture = {
  factorId: string
  friendlyName: string
  qrCode: string
  secret: string
}

export type MfaEnrollmentFlowProps = {
  mode?: "dialog" | "inline"
  open?: boolean
  onOpenChange?: (open: boolean) => void
  mandatory?: boolean
  variant?: "mandatory" | "additional" | "replace"
  defaultFriendlyName?: string
  initialStep?: MfaEnrollmentStep
  step?: MfaEnrollmentStep
  onStepChange?: (step: MfaEnrollmentStep) => void
  fixtureEnrollment?: MfaEnrollmentFixture
  userContext?: SecurityUserContext
  nextLabel?: string
  onCompleted: (result?: {
    factorId: string
    friendlyName: string
  }) => void | Promise<void>
  onCancel?: () => void
  onSignOut?: () => Promise<void> | void
  signOutPending?: boolean
}

function sanitizeQrDataUrl(raw: string | null | undefined): string {
  if (!raw) return ""
  const trimmed = raw.trim()
  if (
    trimmed.startsWith("data:image/svg+xml") ||
    trimmed.startsWith("data:image/png")
  ) {
    return trimmed
  }
  return ""
}

function maskSecret(secret: string): string {
  const clean = secret.replace(/\s+/g, "")
  if (clean.length <= 8) return "••••••••"
  return `${clean.slice(0, 4)} •••• •••• ${clean.slice(-4)}`
}

function formatSecretGroups(secret: string): string {
  return secret
    .replace(/\s+/g, "")
    .replace(/(.{4})/g, "$1 ")
    .trim()
}

function StepProgressBar({
  currentStep,
  totalSteps = 4,
}: {
  currentStep: number
  totalSteps?: number
}) {
  return (
    <div
      className="identity-sec-progress"
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={totalSteps}
      aria-valuenow={Math.min(Math.max(currentStep, 1), totalSteps)}
      aria-label={`Step ${currentStep} of ${totalSteps}`}
    >
      {Array.from({ length: totalSteps }, (_, index) => {
        const stepIndex = index + 1
        const status =
          stepIndex < currentStep
            ? "done"
            : stepIndex === currentStep
              ? "active"
              : "upcoming"
        return (
          <span
            key={stepIndex}
            className="identity-sec-progress-segment"
            data-status={status}
          />
        )
      })}
    </div>
  )
}

function SecurityDialogBrandBar({
  statusLabel,
  stepText,
  stepNumber,
}: {
  statusLabel: string
  stepText?: string
  stepNumber?: number
}) {
  return (
    <div className="identity-sec-brand-bar">
      <div className="identity-sec-brand-row">
        <div className="identity-sec-brand-left">
          <RabitBrand size="sm" />
          <Badge tone="note" className="identity-sec-status-pill">
            {statusLabel}
          </Badge>
        </div>
        {stepText && <span className="identity-sec-step-text">{stepText}</span>}
      </div>
      {typeof stepNumber === "number" && (
        <StepProgressBar currentStep={stepNumber} totalSteps={4} />
      )}
    </div>
  )
}

function VerificationBody({
  mode,
  purpose,
  method = "totp",
  factors = [],
  defaultFactorId,
  resourceKey,
  title,
  description,
  submitLabel,
  pendingLabel = "Verifying…",
  cancelLabel = "Cancel",
  reauthNextPath = "/settings/security",
  recoverySupported = false,
  userContext,
  onSignOut,
  signOutPending = false,
  onVerified,
  onCancel,
}: Omit<IdentityVerificationProps, "open" | "onOpenChange" | "dismissible">) {
  const policy = operationPolicies[purpose]
  const resolvedTitle = title ?? policy.title
  const resolvedDescription = description ?? policy.description
  const resolvedSubmit = submitLabel ?? policy.confirmLabel

  const verifiedFactors = factors.filter(
    (factor) =>
      factor.factorType === "totp" &&
      (mode === "enrollment" || factor.status === "verified"),
  )

  const [selectedFactorId, setSelectedFactorId] = useState(
    defaultFactorId ?? verifiedFactors[0]?.id ?? "",
  )
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const inputId = useId()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const activeFactorId =
      defaultFactorId || selectedFactorId || verifiedFactors[0]?.id || ""
    if (!activeFactorId) {
      setError("No eligible authenticator factor found.")
      return
    }

    const parsed = totpCodeSchema.safeParse(code)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter the 6-digit code.")
      return
    }

    setPending(true)
    setError("")
    try {
      const res = await fetch("/api/identity/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose,
          factorId: activeFactorId,
          code: parsed.data,
          ...(resourceKey ? { resourceKey } : {}),
        }),
      })
      const payload = (await res.json().catch(() => null)) as {
        verified?: boolean
        grantId?: string
        verifiedAt?: string
        error?: { code?: string; message?: string }
      } | null

      if (!res.ok || !payload?.verified) {
        setPending(false)
        setError(
          res.status === 429
            ? (payload?.error?.message ??
                "Too many verification attempts. Wait a few minutes before trying again.")
            : (payload?.error?.message ??
                "Verification code was incorrect or expired. Try again."),
        )
        return
      }

      setPending(false)
      await onVerified({
        verified: true,
        grantId: payload.grantId,
        verifiedAt: payload.verifiedAt,
      })
    } catch {
      setPending(false)
      setError("Verification service unavailable. Try again.")
    }
  }

  async function handleGoogleReauth() {
    if (pending) return
    setPending(true)
    setError("")
    const result = await startGoogleOAuth({
      next: reauthNextPath,
      reauthenticate: true,
    })
    if (!result.ok) {
      setPending(false)
      setError(result.error.message)
      return
    }
    window.location.assign(result.data.url)
  }

  if (method === "google_reauth") {
    return (
      <div className="identity-verify-form">
        {mode === "page" && (
          <div className="identity-step-heading">
            <h1>{resolvedTitle}</h1>
            <p>{resolvedDescription}</p>
          </div>
        )}
        {error && (
          <InlineMessage variant="danger" role="alert">
            {error}
          </InlineMessage>
        )}
        <InlineMessage variant="note">
          Re-authenticate with Google to confirm your identity before
          continuing.
        </InlineMessage>
        <div className="identity-action-group">
          <Button
            type="button"
            variant="primary"
            loading={pending}
            loadingText="Redirecting to Google…"
            onClick={() => void handleGoogleReauth()}
          >
            Re-authenticate with Google
          </Button>
          {onCancel && (
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={onCancel}
            >
              {cancelLabel}
            </Button>
          )}
        </div>
      </div>
    )
  }

  if (method === "mfa_enrollment_required") {
    return (
      <div className="identity-verify-form">
        {mode === "page" && (
          <div className="identity-step-heading">
            <h1>{resolvedTitle}</h1>
            <p>{resolvedDescription}</p>
          </div>
        )}
        <InlineMessage variant="warning">
          This operation requires TOTP two-factor authentication. Complete
          authenticator setup before continuing.
        </InlineMessage>
        <div className="identity-action-group">
          <Button asChild variant="primary">
            <Link href="/auth/verify">Set up authenticator</Link>
          </Button>
          {onCancel && (
            <Button type="button" variant="ghost" onClick={onCancel}>
              {cancelLabel}
            </Button>
          )}
        </div>
      </div>
    )
  }

  return (
    <form
      className="identity-verify-form"
      onSubmit={(event) => void handleSubmit(event)}
    >
      {mode === "page" && (
        <div className="identity-step-heading">
          <h1>{resolvedTitle}</h1>
          <p>{resolvedDescription}</p>
        </div>
      )}

      {userContext && (
        <div className="identity-verification-account">
          <Avatar
            seed={userContext.avatarSeed}
            version={userContext.avatarVersion}
            name={userContext.displayName}
            size={40}
            shape="rounded"
            decorative
          />
          <div className="identity-sec-user-meta">
            <strong>{userContext.displayName}</strong>
            <span>
              {userContext.email ||
                userContext.providerLabel ||
                "Protected Google account"}
            </span>
          </div>
        </div>
      )}

      {mode !== "enrollment" && verifiedFactors.length > 1 && (
        <div className="identity-form-stack identity-verification-factors">
          <SelectField
            label="Authenticator"
            value={selectedFactorId}
            valueLabel={
              verifiedFactors.find((factor) => factor.id === selectedFactorId)
                ?.friendlyName
            }
            options={verifiedFactors.map((factor) => ({
              value: factor.id,
              label: factor.friendlyName,
            }))}
            onValueChange={setSelectedFactorId}
          />
        </div>
      )}

      <div className="identity-otp-wrap">
        <div className="ui-form-field-head">
          <Label htmlFor={inputId}>Authenticator verification code</Label>
          <HelpTooltip
            title="6-digit authenticator code"
            description="Open your authenticator app (such as Google Authenticator, 1Password, or Apple Passwords) and enter the current 6-digit code for Rabit. Codes refresh every 30 seconds."
          />
        </div>
        <OTPInput
          id={inputId}
          maxLength={6}
          autoComplete="one-time-code"
          value={code}
          disabled={pending}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : `${inputId}-hint`}
          onChange={(next) => {
            setCode(next.replace(/\D/g, "").slice(0, 6))
            if (error) setError("")
          }}
        />
        {error ? (
          <FieldError role="alert" id={`${inputId}-error`}>
            {error}
          </FieldError>
        ) : (
          <p className="identity-sec-otp-hint" id={`${inputId}-hint`}>
            Authenticator codes refresh every 30 seconds.
          </p>
        )}
      </div>

      {recoverySupported && (
        <div className="identity-verification-recovery">
          <Icon name="book" size={16} />
          <div>
            <strong>Lost access to your authenticator?</strong>
            <p>
              Check the synced password manager or backup device where you
              stored your Rabit authenticator key.
            </p>
          </div>
        </div>
      )}

      <div className="identity-sec-action-stack">
        <div className="identity-action-group">
          <Button
            type="submit"
            variant="primary"
            loading={pending}
            loadingText={pendingLabel}
            disabled={code.length < 6}
            className="identity-sec-primary-btn"
          >
            {resolvedSubmit}
          </Button>
          {onCancel && (
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={onCancel}
            >
              {cancelLabel}
            </Button>
          )}
        </div>
        {onSignOut && (
          <div className="identity-sec-footer-row">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              loading={signOutPending}
              loadingText="Signing out…"
              onClick={() => void onSignOut()}
            >
              <Icon name="logout" size={16} />
              Sign out
            </Button>
            <span className="identity-sec-footer-note">
              Protected account verification
            </span>
          </div>
        )}
      </div>
    </form>
  )
}

/**
 * Unified identity verification surface supporting mandatory page/modal sign-in,
 * in-app sensitive/critical operation dialogs, and authenticator setup steps.
 */
export function IdentityVerification(props: IdentityVerificationProps) {
  if (props.mode === "dialog") {
    const policy = operationPolicies[props.purpose]
    const dismissible = props.dismissible ?? true
    const usesAuthenticator = !props.method || props.method === "totp"
    return (
      <Dialog
        open={Boolean(props.open)}
        responsiveSheet
        dismissible={dismissible}
        onOpenAutoFocus={
          usesAuthenticator
            ? (event) => {
                if (!(event.currentTarget instanceof HTMLElement)) return
                event.preventDefault()
                event.currentTarget.focus({ preventScroll: true })
              }
            : undefined
        }
        onOpenChange={(nextOpen) => {
          if (!dismissible && !nextOpen) return
          if (!nextOpen) props.onCancel?.()
          props.onOpenChange?.(nextOpen)
        }}
        title={props.title ?? policy.title}
        description={props.description ?? policy.description}
        className={cn(
          "identity-security-dialog",
          usesAuthenticator && "identity-verification-dialog",
        )}
      >
        <VerificationBody {...props} />
      </Dialog>
    )
  }

  return <VerificationBody {...props} />
}

function EnrollmentWizardBody({
  mandatory = false,
  variant = mandatory ? "mandatory" : "additional",
  defaultFriendlyName = "Authenticator app",
  initialStep = "intro",
  step: controlledStep,
  fixtureEnrollment,
  userContext,
  nextLabel,
  onCompleted,
  onCancel,
  onSignOut,
  signOutPending = false,
  onStepChange,
  onPendingFactorChange,
}: Omit<MfaEnrollmentFlowProps, "mode" | "open" | "onOpenChange"> & {
  onPendingFactorChange?: (factorId: string | null) => void
}) {
  const [internalStep, setInternalStep] =
    useState<MfaEnrollmentStep>(initialStep)
  const step = controlledStep ?? internalStep
  const [friendlyName, setFriendlyName] = useState(
    fixtureEnrollment?.friendlyName ?? defaultFriendlyName,
  )
  const [nameError, setNameError] = useState("")
  const [enrollError, setEnrollError] = useState("")
  const [starting, setStarting] = useState(false)
  const [showManualKey, setShowManualKey] = useState(false)
  const [revealSecret, setRevealSecret] = useState(false)
  const [copiedSecret, setCopiedSecret] = useState(false)
  const [pending, setPending] = useState<MfaEnrollmentFixture | null>(
    fixtureEnrollment ?? null,
  )

  function updateStep(nextStep: MfaEnrollmentStep) {
    if (controlledStep === undefined) {
      setInternalStep(nextStep)
    }
    onStepChange?.(nextStep)
  }

  async function startEnrollment() {
    if (starting) return
    if (fixtureEnrollment) {
      setPending(fixtureEnrollment)
      updateStep("qr")
      return
    }

    const parsed = enrollFactorSchema.safeParse({
      friendlyName: friendlyName.trim() || defaultFriendlyName,
    })
    if (!parsed.success) {
      setNameError(
        parsed.error.issues[0]?.message ??
          "Enter a label for this authenticator.",
      )
      return
    }

    setNameError("")
    setEnrollError("")
    setStarting(true)

    try {
      const supabase = createSupabaseBrowserClient()
      // Clean up abandoned unverified TOTP enrollments before starting a fresh one.
      const { data: existingList } = await supabase.auth.mfa.listFactors()
      const staleUnverified = (existingList?.all ?? []).filter(
        (factor) =>
          factor.factor_type === "totp" && factor.status === "unverified",
      )
      for (const stale of staleUnverified) {
        await supabase.auth.mfa.unenroll({ factorId: stale.id }).catch(() => {})
      }

      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        issuer: "Rabit",
        friendlyName: parsed.data.friendlyName,
      })

      if (error || !data) {
        setEnrollError(
          error?.message ?? "Unable to initialize authenticator setup.",
        )
        setStarting(false)
        return
      }

      const nextPending: MfaEnrollmentFixture = {
        factorId: data.id,
        friendlyName: data.friendly_name ?? parsed.data.friendlyName,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      }
      onPendingFactorChange?.(data.id)
      setPending(nextPending)
      setShowManualKey(false)
      setRevealSecret(false)
      updateStep("qr")
    } catch {
      setEnrollError("Unable to start authenticator enrollment.")
    } finally {
      setStarting(false)
    }
  }

  const stepNumber =
    step === "intro"
      ? 1
      : step === "qr"
        ? 2
        : step === "verify"
          ? 3
          : step === "recovery"
            ? 4
            : 4

  const statusLabel = mandatory
    ? "Required verification"
    : variant === "replace"
      ? "Replace authenticator"
      : "Backup authenticator"

  const stepText =
    step === "success" ? "Setup complete" : `Step ${stepNumber} of 4`

  const qrSrc = sanitizeQrDataUrl(pending?.qrCode)
  const resolvedTitle =
    variant === "replace"
      ? "Replace your authenticator"
      : variant === "additional"
        ? "Add backup authenticator"
        : "Secure your account"

  return (
    <div className="identity-sec-wizard" data-step={step}>
      <SecurityDialogBrandBar
        statusLabel={statusLabel}
        stepText={step === "success" ? undefined : stepText}
        stepNumber={step === "success" ? 4 : stepNumber}
      />

      {step === "intro" && (
        <div className="identity-sec-step">
          <div className="identity-sec-heading-block">
            <span className="identity-sec-eyebrow">ACCOUNT PROTECTION</span>
            <h3 className="identity-sec-title">{resolvedTitle}</h3>
            <p className="identity-sec-subtitle">
              {mandatory
                ? "Enable two-factor authentication to protect your Rabit account and connected applications."
                : "Enroll an authenticator application to keep a verified second factor on your account."}
            </p>
          </div>

          <SecurityIllustration variant="intro" />

          {userContext && (
            <BevelFrame depth="subtle" className="identity-sec-user-chip">
              <Avatar
                seed={userContext.avatarSeed}
                version={userContext.avatarVersion}
                name={userContext.displayName}
                size="sm"
                shape="rounded"
                decorative
              />
              <div className="identity-sec-user-meta">
                <strong>{userContext.displayName}</strong>
                <span>{userContext.email || "Google account"}</span>
              </div>
              <Badge tone="warning">MFA required</Badge>
            </BevelFrame>
          )}

          <div className="identity-sec-feature-list">
            <BevelFrame depth="subtle" className="identity-sec-feature-card">
              <span className="identity-sec-feature-icon" aria-hidden="true">
                <Icon name="key" size={16} />
              </span>
              <div>
                <strong>Authenticator application</strong>
                <p>Generate time-based 6-digit verification codes offline.</p>
              </div>
            </BevelFrame>
            <BevelFrame depth="subtle" className="identity-sec-feature-card">
              <span className="identity-sec-feature-icon" aria-hidden="true">
                <Icon name="shield" size={16} />
              </span>
              <div>
                <strong>Additional account protection</strong>
                <p>
                  Protect your workspace, settings, and MCP access beyond Google
                  sign-in.
                </p>
              </div>
            </BevelFrame>
            <BevelFrame depth="subtle" className="identity-sec-feature-card">
              <span className="identity-sec-feature-icon" aria-hidden="true">
                <Icon name="help" size={16} />
              </span>
              <div>
                <strong>Account recovery</strong>
                <p>
                  Review supported authenticator backup & recovery practices.
                </p>
              </div>
            </BevelFrame>
          </div>

          {!mandatory && (
            <FormField
              id="mfa-device-label"
              label="Authenticator label"
              description="Identify where this authenticator is stored."
              error={nameError}
            >
              {(props) => (
                <Input
                  {...props}
                  value={friendlyName}
                  maxLength={48}
                  placeholder="Phone or password manager"
                  onChange={(event) => {
                    setNameError("")
                    setFriendlyName(event.target.value)
                  }}
                />
              )}
            </FormField>
          )}

          {enrollError && (
            <InlineMessage variant="danger" role="alert">
              {enrollError}
            </InlineMessage>
          )}

          <div className="identity-sec-action-stack">
            <div className="identity-action-group">
              <Button
                type="button"
                variant="primary"
                loading={starting}
                loadingText="Preparing QR setup…"
                className="identity-sec-primary-btn"
                onClick={() => void startEnrollment()}
              >
                Set up authenticator
              </Button>
              {!mandatory && onCancel && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={starting}
                  onClick={onCancel}
                >
                  Cancel
                </Button>
              )}
            </div>
            {mandatory && (
              <div className="identity-sec-footer-row">
                {onSignOut && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    loading={signOutPending}
                    loadingText="Signing out…"
                    onClick={() => void onSignOut()}
                  >
                    <Icon name="logout" size={16} />
                    Sign out
                  </Button>
                )}
                <span className="identity-sec-footer-note">
                  Protected account verification
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {step === "qr" && pending && (
        <div className="identity-sec-step">
          <div className="identity-sec-heading-block">
            <span className="identity-sec-eyebrow">AUTHENTICATOR SETUP</span>
            <h3 className="identity-sec-title">Scan authenticator code</h3>
            <p className="identity-sec-subtitle">
              Open your authenticator app and scan this QR code to link{" "}
              <strong>Rabit</strong> ({pending.friendlyName}).
            </p>
          </div>

          <BevelFrame depth="subtle" className="identity-sec-qr-stage">
            <div className="identity-sec-qr-card">
              {qrSrc ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={qrSrc}
                  alt="QR code for Rabit authenticator setup"
                  width={176}
                  height={176}
                />
              ) : (
                <div className="identity-sec-qr-fallback">
                  QR preview unavailable — use the setup key below.
                </div>
              )}
            </div>
          </BevelFrame>

          <div className="identity-sec-manual-wrap">
            <button
              type="button"
              className="identity-sec-disclosure-btn"
              aria-expanded={showManualKey}
              onClick={() => setShowManualKey((prev) => !prev)}
            >
              <span>Can&apos;t scan the QR code?</span>
              <Icon
                name="chevron"
                size={16}
                className={cn(
                  "identity-sec-disclosure-chevron",
                  showManualKey && "is-open",
                )}
              />
            </button>

            {showManualKey && (
              <BevelFrame depth="subtle" className="identity-sec-secret-box">
                <div className="identity-sec-secret-head">
                  <div className="ui-form-field-head">
                    <span className="identity-sec-secret-label">
                      Manual setup key
                    </span>
                    <HelpTooltip
                      title="Manual TOTP configuration"
                      description="Choose 'Enter a setup key' in your authenticator app, use issuer Rabit, type Time-based (TOTP), and paste the secret key."
                    />
                  </div>
                  <div className="identity-sec-secret-actions">
                    <IconButton
                      label={
                        revealSecret ? "Hide setup key" : "Reveal setup key"
                      }
                      onClick={() => setRevealSecret((prev) => !prev)}
                    >
                      <Icon name={revealSecret ? "eye-off" : "eye"} size={16} />
                    </IconButton>
                    <Tooltip
                      label={
                        copiedSecret ? "Copied setup key" : "Copy setup key"
                      }
                      description="Copies the Base32 TOTP secret to your clipboard."
                    >
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          try {
                            await copyText(pending.secret)
                            setCopiedSecret(true)
                            toast.success("Setup key copied.")
                            setTimeout(() => setCopiedSecret(false), 1800)
                          } catch {
                            toast.error("Unable to copy setup key.")
                          }
                        }}
                      >
                        <Icon
                          name={copiedSecret ? "check" : "copy"}
                          size={16}
                        />
                        {copiedSecret ? "Copied" : "Copy key"}
                      </Button>
                    </Tooltip>
                  </div>
                </div>
                <code className="identity-sec-secret-code">
                  {revealSecret
                    ? formatSecretGroups(pending.secret)
                    : maskSecret(pending.secret)}
                </code>
                <span className="identity-sec-secret-meta">
                  Issuer: Rabit · Algorithm: SHA1 · Period: 30s
                </span>
              </BevelFrame>
            )}
          </div>

          <div className="identity-sec-action-stack">
            <div className="identity-action-group">
              <Button
                type="button"
                variant="primary"
                className="identity-sec-primary-btn"
                onClick={() => updateStep("verify")}
              >
                Continue
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => updateStep("intro")}
              >
                Back
              </Button>
            </div>
          </div>
        </div>
      )}

      {step === "verify" && pending && (
        <div className="identity-sec-step">
          <div className="identity-sec-heading-block">
            <span className="identity-sec-eyebrow">VERIFICATION</span>
            <h3 className="identity-sec-title">Verify authenticator</h3>
            <p className="identity-sec-subtitle">
              Enter the 6-digit verification code generated by{" "}
              <strong>{pending.friendlyName}</strong>.
            </p>
          </div>

          {fixtureEnrollment ? (
            <div className="identity-verify-form">
              <div className="identity-otp-wrap">
                <Label htmlFor="studio-otp-preview">
                  Authenticator verification code
                </Label>
                <OTPInput
                  id="studio-otp-preview"
                  maxLength={6}
                  value="482910"
                />
              </div>
              <div className="identity-action-group">
                <Button
                  type="button"
                  variant="primary"
                  className="identity-sec-primary-btn"
                  onClick={() => updateStep("recovery")}
                >
                  Verify code
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => updateStep("qr")}
                >
                  Back
                </Button>
              </div>
            </div>
          ) : (
            <VerificationBody
              mode="enrollment"
              purpose={mandatory ? "new_session" : "security_update"}
              factors={[
                {
                  id: pending.factorId,
                  friendlyName: pending.friendlyName,
                  factorType: "totp",
                  status: "unverified",
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                },
              ]}
              defaultFactorId={pending.factorId}
              submitLabel="Verify code"
              pendingLabel="Verifying code…"
              cancelLabel="Back"
              onCancel={() => updateStep("qr")}
              onVerified={() => {
                onPendingFactorChange?.(null)
                updateStep("recovery")
              }}
            />
          )}
        </div>
      )}

      {step === "recovery" && (
        <div className="identity-sec-step">
          <div className="identity-sec-heading-block">
            <span className="identity-sec-eyebrow">ACCOUNT RECOVERY</span>
            <h3 className="identity-sec-title">Recovery options</h3>
            <p className="identity-sec-subtitle">
              Prepare ahead in case you ever lose access to your primary
              authenticator device.
            </p>
          </div>

          <SecurityIllustration variant="recovery" compact />

          <div className="identity-sec-feature-list">
            <BevelFrame depth="subtle" className="identity-sec-feature-card">
              <span className="identity-sec-feature-icon" aria-hidden="true">
                <Icon name="lock" size={16} />
              </span>
              <div>
                <strong>Sync your authenticator safely</strong>
                <p>
                  Keep your Rabit TOTP entry inside an encrypted password
                  manager or cloud-synced authenticator before wiping a device.
                </p>
              </div>
            </BevelFrame>
            <BevelFrame depth="subtle" className="identity-sec-feature-card">
              <span className="identity-sec-feature-icon" aria-hidden="true">
                <Icon name="shield" size={16} />
              </span>
              <div>
                <strong>Add a backup authenticator anytime</strong>
                <p>
                  You can enroll a secondary authenticator in Security settings
                  so a single lost phone never locks you out.
                </p>
              </div>
            </BevelFrame>
            <BevelFrame depth="subtle" className="identity-sec-feature-card">
              <span className="identity-sec-feature-icon" aria-hidden="true">
                <Icon name="google" size={16} />
              </span>
              <div>
                <strong>No insecure SMS or email OTP bypass</strong>
                <p>
                  Rabit enforces verified TOTP assurance and will never
                  downgrade your account to SMS or email codes.
                </p>
              </div>
            </BevelFrame>
          </div>

          <div className="identity-sec-action-stack">
            <div className="identity-action-group">
              <Button
                type="button"
                variant="primary"
                className="identity-sec-primary-btn"
                onClick={() => updateStep("success")}
              >
                Complete setup
              </Button>
            </div>
          </div>
        </div>
      )}

      {step === "success" && (
        <div className="identity-sec-step identity-sec-success-step">
          <SecurityIllustration variant="success" />
          <div className="identity-sec-heading-block">
            <span className="identity-sec-eyebrow">VERIFIED</span>
            <h3 className="identity-sec-title">
              Two-factor authentication enabled
            </h3>
            <p className="identity-sec-subtitle">
              Your Rabit account is now protected with mandatory TOTP
              verification at AAL2 assurance.
            </p>
          </div>
          <div className="identity-sec-action-stack">
            <Button
              type="button"
              variant="primary"
              className="identity-sec-primary-btn"
              onClick={() =>
                void onCompleted(
                  pending
                    ? {
                        factorId: pending.factorId,
                        friendlyName: pending.friendlyName,
                      }
                    : undefined,
                )
              }
            >
              {nextLabel ?? (mandatory ? "Continue to Rabit" : "Done")}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Consolidated multi-step TOTP authenticator enrollment dialog & inline widget.
 */
export function MfaEnrollmentFlow({
  mode = "dialog",
  open = false,
  onOpenChange,
  mandatory = false,
  variant = mandatory ? "mandatory" : "additional",
  defaultFriendlyName = "Authenticator app",
  initialStep = "intro",
  step: controlledStep,
  onStepChange: externalStepChange,
  fixtureEnrollment,
  userContext,
  nextLabel,
  onCompleted,
  onCancel,
  onSignOut,
  signOutPending = false,
}: MfaEnrollmentFlowProps) {
  const unverifiedFactorIdRef = useRef<string | null>(null)
  const [step, setStep] = useState<MfaEnrollmentStep>(initialStep)
  const activeStep = controlledStep ?? step

  const cleanupPendingFactor = useCallback(async () => {
    const factorId = unverifiedFactorIdRef.current
    if (!factorId || fixtureEnrollment) return
    unverifiedFactorIdRef.current = null
    try {
      const supabase = createSupabaseBrowserClient()
      await supabase.auth.mfa.unenroll({ factorId })
    } catch {
      // Best-effort cleanup of abandoned unverified factor.
    }
  }, [fixtureEnrollment])

  useEffect(() => {
    return () => {
      void cleanupPendingFactor()
    }
  }, [cleanupPendingFactor])

  const body = (
    <EnrollmentWizardBody
      mandatory={mandatory}
      variant={variant}
      defaultFriendlyName={defaultFriendlyName}
      initialStep={initialStep}
      step={controlledStep}
      fixtureEnrollment={fixtureEnrollment}
      userContext={userContext}
      nextLabel={nextLabel}
      onCompleted={onCompleted}
      onCancel={() => {
        void cleanupPendingFactor()
        onCancel?.()
        onOpenChange?.(false)
      }}
      onSignOut={onSignOut}
      signOutPending={signOutPending}
      onStepChange={(nextStep) => {
        setStep(nextStep)
        externalStepChange?.(nextStep)
      }}
      onPendingFactorChange={(factorId) => {
        unverifiedFactorIdRef.current = factorId
      }}
    />
  )

  if (mode === "inline") {
    return (
      <BevelFrame depth="strong" className="identity-security-inline-card">
        {body}
      </BevelFrame>
    )
  }

  const dismissible = !mandatory && activeStep !== "success"

  return (
    <Dialog
      open={open}
      responsiveSheet
      dismissible={dismissible}
      hideHeader
      onOpenChange={(nextOpen) => {
        if (!dismissible && !nextOpen) return
        if (!nextOpen) {
          void cleanupPendingFactor()
          onCancel?.()
        }
        onOpenChange?.(nextOpen)
      }}
      title={
        variant === "replace"
          ? "Authenticator replacement dialog"
          : mandatory
            ? "Mandatory two-factor setup dialog"
            : "Authenticator setup dialog"
      }
      description="Multi-step TOTP two-factor authentication setup."
      className="identity-security-dialog"
    >
      {body}
    </Dialog>
  )
}

export type ActiveVerificationChallenge = VerificationChallenge & {
  resourceKey?: string
  reauthNextPath?: string
  onVerified: () => Promise<void> | void
}

export function useIdentityVerificationDialog(factors: MfaFactorSummary[]) {
  const [challenge, setChallenge] =
    useState<ActiveVerificationChallenge | null>(null)

  const openVerification = useCallback(
    (nextChallenge: ActiveVerificationChallenge) => {
      setChallenge(nextChallenge)
    },
    [],
  )

  const closeVerification = useCallback(() => {
    setChallenge(null)
  }, [])

  const dialog = challenge ? (
    <IdentityVerification
      mode="dialog"
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen) closeVerification()
      }}
      purpose={challenge.purpose}
      method={challenge.method}
      factors={factors}
      resourceKey={challenge.resourceKey}
      title={challenge.title}
      description={challenge.description}
      submitLabel={challenge.confirmLabel}
      reauthNextPath={challenge.reauthNextPath}
      onCancel={closeVerification}
      onVerified={async () => {
        const callback = challenge.onVerified
        setChallenge(null)
        await callback()
      }}
    />
  ) : null

  return { openVerification, closeVerification, dialog }
}
