export const appearanceOptions = [
  { value: "light", label: "Light", icon: "sun" },
  { value: "system", label: "System", icon: "monitor" },
  { value: "dark", label: "Dark", icon: "moon" },
] as const

export type Appearance = (typeof appearanceOptions)[number]["value"]

export const defaultAppearance: Appearance = "dark"
export const themeStorageKey = "rabit-theme"
