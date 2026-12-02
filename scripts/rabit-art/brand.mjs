import { circle, group, rect } from "./geometry.mjs"

const markColor = "var(--mark)"
const darkInk = "#18181b"
const lightInk = "#fafafa"

// The ears, face and three cutouts form one silhouette in a 64 × 64 grid.
const face =
  "M16 34C11 27 5 16 6 8C6 3 9 2 13 4C20 8 26 18 29 31C31 30 34 30 36 31C39 20 46 9 53 6C57 4 60 6 60 11C59 19 53 29 48 36C54 42 58 48 56 53C54 60 45 62 32 62C20 62 10 59 8 53C6 47 10 41 16 34Z"
const features =
  "M25 46c0 2.4-1.3 4-3.1 4s-3.1-1.6-3.1-4 1.3-4 3.1-4 3.1 1.6 3.1 4Zm20.2 0c0 2.4-1.3 4-3.1 4s-3.1-1.6-3.1-4 1.3-4 3.1-4 3.1 1.6 3.1 4ZM28.4 52.1c0-1.1 1.5-1.7 3.6-1.7s3.6.6 3.6 1.7c0 1.5-2.6 3.9-3.6 3.9s-3.6-2.4-3.6-3.9Z"
const faviconFeatures =
  "M24 42a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm16 0a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"

function symbol(fill = markColor, simple = false) {
  return `<path fill="${fill}" fill-rule="evenodd" d="${face}${simple ? faviconFeatures : features}"/>`
}

// Drawn lettering. Counters in the a and b remain transparent on every surface.
const lettering = [
  "M5 46V17h9v4c2-4 5-6 10-6 2 0 4 .4 5 1v8c-2-.6-3.7-.8-5.5-.8-5.7 0-9.2 3.2-9.2 9V46Z",
  "M32 31.6c0-9.2 6-16 14.2-16 4.5 0 7.9 1.8 9.9 4.4v-3.5H65V46h-8.9v-3.7c-2.1 2.8-5.5 4.6-9.9 4.6-8.2 0-14.2-6.6-14.2-15.3Zm9.5-.3c0 4.9 2.8 8 7.3 8s7.5-3.3 7.5-8.1-3-8-7.5-8-7.3 3.2-7.3 8.1Z",
  "M73 46V5h9.3v15c2.3-2.8 5.7-4.4 9.9-4.4 8.5 0 14.7 6.7 14.7 15.6 0 9.1-6.2 15.7-14.7 15.7-4.4 0-7.8-1.7-10.1-4.6V46ZM82 31.2c0 4.9 3.1 8.1 7.6 8.1s7.6-3.3 7.6-8.1c0-4.7-3.1-8-7.6-8s-7.6 3.3-7.6 8Z",
  "M114 16.5h9.3V46H114Zm-1-8.8a5.6 5.6 0 1 1 11.2 0 5.6 5.6 0 0 1-11.2 0Z",
  "M135 23.9h-6v-7.4h6V8h9.3v8.5h11.9v7.4h-11.9v10.6c0 3 1.7 4.6 4.6 4.6 2.1 0 4.2-.5 6-1.2l1.5 7c-2.7 1.4-6 2-9.5 2-7.7 0-11.9-4.4-11.9-11.9Z",
  "M163 40.5a6.2 6.2 0 1 1 12.4 0 6.2 6.2 0 0 1-12.4 0Z",
].join("")

function wordmark(fill = markColor) {
  return group(
    "translate(2 0) scale(1.045 1)",
    `<path fill="${fill}" fill-rule="evenodd" d="${lettering}"/>`,
  )
}

function lockup(fill) {
  return (
    group("translate(3 10) scale(.79)", symbol(fill)) +
    group("translate(61 10)", wordmark(fill))
  )
}

export const brandArt = {
  logo: () => symbol(),
  "logo-light": () => symbol(darkInk),
  "logo-dark": () => symbol(lightInk),
  wordmark: () => wordmark(),
  "brand-lockup": () => lockup(),
  "brand-lockup-light": () => lockup(darkInk),
  "brand-lockup-dark": () => lockup(lightInk),
  "app-icon": () =>
    rect(4, 4, 120, 120, 28, darkInk, "none") +
    group("translate(22 20) scale(1.32)", symbol(lightInk)),
  favicon: () => symbol(markColor, true),
  "monochrome-mark": () => `<path fill="${markColor}" d="${face}"/>`,
  "social-mark": () =>
    circle(64, 64, 60, darkInk, "none") +
    circle(64, 64, 53, "none", "#52525b", 1.5) +
    group("translate(25 23) scale(1.21)", symbol(lightInk)),
}
