;(() => {
  try {
    const root = document.documentElement
    const preferences = localStorage.getItem("rabit-theme")
    const browser = matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light"
    const raw = localStorage.getItem("rabit-theme-startup-v1")
    if (!raw || raw.length > 42000 || root.dataset.studioRevision) return
    const allowed = new Set(document.currentScript.dataset.tokens.split(" "))
    const palettes = JSON.parse(raw)
    const palette =
      preferences === "system" ? palettes[browser] : palettes.active
    if (!palette || typeof palette !== "object") return
    const applied = []
    for (const [key, value] of Object.entries(palette)) {
      if (!allowed.has(key) || typeof value !== "string") continue
      if (
        !/^(?:#[\da-f]{6,8}|color-mix\(in srgb, #[\da-f]{6,8} \d{1,3}%, #[\da-f]{6,8}\))$/i.test(
          value,
        )
      )
        continue
      root.style.setProperty(key, value)
      applied.push(key)
    }
    root.dataset.rabitStartup = applied.join(" ")
  } catch {
    // Invalid or unavailable storage leaves the base Rabit theme active.
  }
})()
