"use client"

import { fontRoles } from "./contract"
import { fontStack, loadThemeFont, supportedWeight } from "./fonts"
import { resolveStyles, type StyleTokens } from "./resolver"
import { keys, type RabitTheme, type Tone } from "./schema"

type FontRole = keyof typeof fontRoles
type FontSlots = Partial<Record<FontRole, Record<string, string>>>

const appIconPath =
  "M43.12 64.88c-6.6-9.24-14.52-23.76-13.2-34.32 0-6.6 3.96-7.92 9.24-5.28 9.24 5.28 17.16 18.48 21.12 35.64 2.64-1.32 6.6-1.32 9.24 0 3.96-14.52 13.2-29.04 22.44-33 5.28-2.64 9.24 0 9.24 6.6-1.32 10.56-9.24 23.76-15.84 33 7.92 7.92 13.2 15.84 10.56 22.44-2.64 9.24-14.52 11.88-31.68 11.88-15.84 0-29.04-3.96-31.68-11.88s2.64-15.84 10.56-25.08M55 80.72c0 3.168-1.716 5.28-4.092 5.28s-4.092-2.112-4.092-5.28 1.716-5.28 4.092-5.28S55 77.552 55 80.72m26.664 0c0 3.168-1.716 5.28-4.092 5.28s-4.092-2.112-4.092-5.28 1.716-5.28 4.092-5.28 4.092 2.112 4.092 5.28m-22.176 8.052c0-1.452 1.98-2.244 4.752-2.244s4.752.792 4.752 2.244c0 1.98-3.432 5.148-4.752 5.148s-4.752-3.168-4.752-5.148"

function themedIconHref(surface: string, ink: string, border: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="120" height="120" x="4" y="4" fill="${surface}" stroke="${border}" stroke-width="2" rx="28"/><path fill="${ink}" fill-rule="evenodd" d="${appIconPath}"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

function readIconColor(
  computed: CSSStyleDeclaration,
  property: string,
  fallback: string,
) {
  const value = computed.getPropertyValue(property).trim()
  return /^(?:#[\da-f]{3,8}|(?:rgba?|hsla?)\([^)]+\))$/i.test(value)
    ? value
    : fallback
}

export function themeTarget(target: HTMLElement) {
  let previous = new Set(
    target.dataset.rabitStartup?.split(" ").filter(Boolean) ?? [],
  )
  delete target.dataset.rabitStartup
  const requests = new Map<
    FontRole,
    { id: string; weight: number | undefined }
  >()
  const originalIcons = new Map<HTMLLinkElement, string>()
  let revision = 0
  let fonts: FontSlots = {}
  let style: StyleTokens = {}
  let theme: RabitTheme | undefined
  let tone: Tone = "dark"
  let editing = false

  function syncWebIcon() {
    if (
      typeof document === "undefined" ||
      target !== document.documentElement ||
      !document.head
    )
      return
    const anyIcon = document.head.querySelector<HTMLLinkElement>(
      'link[rel="icon"][sizes="any"]',
    )
    const badgeIcon = document.head.querySelector<HTMLLinkElement>(
      'link[rel="icon"][sizes="128x128"]',
    )
    if (!anyIcon && !badgeIcon) return
    for (const icon of [anyIcon, badgeIcon]) {
      if (icon && !originalIcons.has(icon)) {
        originalIcons.set(icon, icon.getAttribute("href") ?? "")
      }
    }
    if (!theme && tone === "dark") {
      for (const [icon, href] of originalIcons) {
        if (href && icon.getAttribute("href") !== href)
          icon.setAttribute("href", href)
      }
      return
    }
    const computed = getComputedStyle(target)
    const surface = readIconColor(
      computed,
      "--surface",
      readIconColor(
        computed,
        "--background",
        tone === "light" ? "#fafafa" : "#18181b",
      ),
    )
    const ink = readIconColor(
      computed,
      "--foreground",
      tone === "light" ? "#09090b" : "#fafafa",
    )
    const border = readIconColor(
      computed,
      "--border",
      tone === "light" ? "#d4d4d8" : "#27272a",
    )
    const primary = readIconColor(computed, "--primary", ink)
    const primaryInk = readIconColor(
      computed,
      "--primary-foreground",
      tone === "light" ? "#ffffff" : "#09090b",
    )
    const hasAccent = primary.toLowerCase() !== ink.toLowerCase()
    const href = themedIconHref(
      hasAccent ? primary : surface,
      hasAccent ? primaryInk : ink,
      hasAccent ? primary : border,
    )
    for (const icon of [badgeIcon, anyIcon]) {
      if (icon && icon.getAttribute("href") !== href)
        icon.setAttribute("href", href)
    }
  }

  function paint() {
    const combined = {
      ...style,
      ...Object.assign({}, ...Object.values(fonts)),
    } as StyleTokens
    for (const key of previous)
      if (!(key in combined)) target.style.removeProperty(key)
    for (const [key, value] of Object.entries(combined))
      if (target.style.getPropertyValue(key) !== value)
        target.style.setProperty(key, value)
    previous = new Set(Object.keys(combined))
    if (target.dataset.theme !== tone) target.dataset.theme = tone
    if (target.style.colorScheme !== tone) target.style.colorScheme = tone
    target.toggleAttribute("data-studio-editing", editing)
    const motion = theme?.motion?.preset
    if (motion === "reduced" || motion === "disabled") {
      if (target.dataset.studioMotion !== motion)
        target.dataset.studioMotion = motion
    } else {
      delete target.dataset.studioMotion
    }
    syncWebIcon()
    target.dataset.studioRevision = String(++revision)
  }

  return {
    currentTone: () => tone,
    apply(next: RabitTheme | undefined, fallback: Tone, temporary = false) {
      theme = next
      tone = next?.appearance ?? fallback
      editing = temporary
      style = next ? resolveStyles(next) : {}
      const roles = next?.fonts ?? {}
      for (const role of keys(fontRoles)) {
        const settings = roles[role]
        const id = settings?.family
        if (!id) {
          requests.delete(role)
          delete fonts[role]
          continue
        }
        const previous = requests.get(role)
        const weight = settings.weight
        if (previous?.id === id && previous.weight === weight) continue
        const request = { id, weight }
        requests.set(role, request)
        void loadThemeFont(id, weight)
          .then((font) => {
            if (requests.get(role) !== request) return
            const prefix = "--studio-font-" + role
            fonts[role] = {
              [prefix]: fontStack(font),
              ...(weight === undefined
                ? {}
                : {
                    [prefix + "-weight"]: String(supportedWeight(font, weight)),
                  }),
            }
            paint()
          })
          .catch(() => {
            if (requests.get(role) !== request) return
            requests.delete(role)
            delete fonts[role]
            paint()
            target.dispatchEvent(
              new CustomEvent("rabit-theme-font-error", {
                detail: id,
                bubbles: true,
              }),
            )
          })
      }
      paint()
    },
    dispose() {
      requests.clear()
      fonts = {}
      for (const [icon, href] of originalIcons) {
        if (href) icon.setAttribute("href", href)
      }
      originalIcons.clear()
      for (const key of previous) target.style.removeProperty(key)
      target.style.removeProperty("color-scheme")
      delete target.dataset.studioEditing
      delete target.dataset.studioMotion
      delete target.dataset.studioRevision
    },
  }
}
