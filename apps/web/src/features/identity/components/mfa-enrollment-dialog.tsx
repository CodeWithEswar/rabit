"use client"

import { MfaEnrollmentFlow } from "@/features/identity/components/identity-verification"

export function MfaEnrollmentDialog({
  open,
  onOpenChange,
  defaultFriendlyName = "Authenticator app",
  variant = "additional",
  onEnrolled,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultFriendlyName?: string
  variant?: "additional" | "replace"
  onEnrolled: () => void | Promise<void>
}) {
  return (
    <MfaEnrollmentFlow
      mode="dialog"
      open={open}
      onOpenChange={onOpenChange}
      mandatory={false}
      variant={variant}
      defaultFriendlyName={defaultFriendlyName}
      onCompleted={() => onEnrolled()}
    />
  )
}
