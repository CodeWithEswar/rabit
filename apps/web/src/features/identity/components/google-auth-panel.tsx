"use client"

import { Button, InlineMessage } from "@rabit/ui"
import Link from "next/link"
import { useState } from "react"
import { startGoogleOAuth } from "@/features/identity/auth.service"

const errorDescriptions: Record<string, string> = {
  cancelled: "Google sign-in was cancelled. Continue when you are ready.",
  invalid_callback:
    "That sign-in link was invalid or incomplete. Start a fresh sign-in below.",
  session_expired: "Your session has expired. Sign in again to continue.",
  exchange_failed:
    "We could not verify your Google sign-in session. Try again.",
  provider_unavailable:
    "Google authentication is currently unavailable. Check your Supabase provider configuration.",
}

function GoogleMark() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z"
      />
      <path
        fill="#FBBC05"
        d="M3.97 10.72A5.4 5.4 0 0 1 3.69 9c0-.6.1-1.17.28-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.82.96 4.05l3.01-2.33Z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.9 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"
      />
    </svg>
  )
}

export function GoogleAuthPanel({
  nextPath,
  initialError,
  configured,
}: {
  nextPath: string
  initialError?: string
  configured: boolean
}) {
  const [pending, setPending] = useState(false)
  const [errorMessage, setErrorMessage] = useState(
    initialError
      ? (errorDescriptions[initialError] ?? errorDescriptions.exchange_failed)
      : "",
  )

  async function handleContinue() {
    if (pending || !configured) return
    setPending(true)
    setErrorMessage("")
    const result = await startGoogleOAuth({ next: nextPath })
    if (!result.ok) {
      setPending(false)
      setErrorMessage(
        result.error.code === "SERVICE_UNAVAILABLE"
          ? errorDescriptions.provider_unavailable!
          : result.error.message,
      )
      return
    }
    window.location.assign(result.data.url)
  }

  return (
    <div className="identity-auth-stack">
      <div className="identity-auth-copy">
        <h1>Welcome to Rabit</h1>
        <p>
          Sign in or create an account to personalize your learning experience.
        </p>
      </div>

      {!configured && (
        <InlineMessage variant="warning">
          Supabase configuration is incomplete. Set NEXT_PUBLIC_SUPABASE_URL and
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to enable Google sign-in.
        </InlineMessage>
      )}

      {errorMessage && (
        <InlineMessage variant="danger" role="alert">
          {errorMessage}
        </InlineMessage>
      )}

      <Button
        variant="primary"
        size="lg"
        className="identity-google-button"
        loading={pending}
        loadingText="Connecting to Google…"
        disabled={!configured}
        leading={<GoogleMark />}
        onClick={() => void handleContinue()}
      >
        Continue with Google
      </Button>

      <p className="identity-legal-copy">
        By continuing, you agree to Rabit&apos;s Terms of Service and Privacy
        Policy.
      </p>

      <div className="identity-auth-links">
        <Link href="/docs" className="identity-muted-link">
          Continue browsing documentation
        </Link>
      </div>
    </div>
  )
}
