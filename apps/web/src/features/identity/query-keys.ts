export const identityKeys = {
  all: ["identity"] as const,
  account: () => [...identityKeys.all, "account"] as const,
  profile: () => [...identityKeys.all, "profile"] as const,
  onboarding: () => [...identityKeys.all, "onboarding"] as const,
  preferences: () => [...identityKeys.all, "preferences"] as const,
  securityFactors: () => [...identityKeys.all, "security", "factors"] as const,
  securityEvents: () => [...identityKeys.all, "security", "events"] as const,
  appearanceSync: () => [...identityKeys.all, "appearance"] as const,
}
