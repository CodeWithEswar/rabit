"use client"

import { useSyncExternalStore } from "react"

const preference = "(prefers-reduced-motion: reduce)"

function subscribe(listener: () => void) {
  const media = window.matchMedia(preference)
  const observer = new MutationObserver(listener)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-studio-motion"],
  })
  media.addEventListener("change", listener)
  return () => {
    observer.disconnect()
    media.removeEventListener("change", listener)
  }
}

export function useRabitReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () =>
      window.matchMedia(preference).matches ||
      document.documentElement.hasAttribute("data-studio-motion"),
    () => false,
  )
}
