import type { FontAsset } from "./fonts"

// Latin WOFF2 faces from the pinned Fontsource packages.
export const fontAssets: readonly FontAsset[] = [
  {
    id: "cascadia-code",
    name: "Cascadia Code",
    category: "sans",
    variable: true,
    weights: [200, 300, 400, 500, 600, 700],
    italic: true,
    ligatures: true,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/cascadia-code/files/cascadia-code-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "200 700",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource-variable/cascadia-code/files/cascadia-code-latin-wght-italic.woff2",
            import.meta.url,
          ).href,
        weight: "200 700",
        style: "italic",
      },
    ],
  },
  {
    id: "dm-sans",
    name: "DM Sans",
    category: "sans",
    variable: true,
    weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "100 900",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource-variable/dm-sans/files/dm-sans-latin-wght-italic.woff2",
            import.meta.url,
          ).href,
        weight: "100 900",
        style: "italic",
      },
    ],
  },
  {
    id: "fira-code",
    name: "Fira Code",
    category: "mono",
    variable: true,
    weights: [300, 400, 500, 600, 700],
    italic: false,
    ligatures: true,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/fira-code/files/fira-code-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "300 700",
        style: "normal",
      },
    ],
  },
  {
    id: "inconsolata",
    name: "Inconsolata",
    category: "mono",
    variable: true,
    weights: [200, 300, 400, 500, 600, 700, 800, 900],
    italic: false,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/inconsolata/files/inconsolata-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "200 900",
        style: "normal",
      },
    ],
  },
  {
    id: "inter",
    name: "Inter",
    category: "sans",
    variable: true,
    weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "100 900",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource-variable/inter/files/inter-latin-wght-italic.woff2",
            import.meta.url,
          ).href,
        weight: "100 900",
        style: "italic",
      },
    ],
  },
  {
    id: "jetbrains-mono",
    name: "JetBrains Mono",
    category: "mono",
    variable: true,
    weights: [100, 200, 300, 400, 500, 600, 700, 800],
    italic: true,
    ligatures: true,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "100 800",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-italic.woff2",
            import.meta.url,
          ).href,
        weight: "100 800",
        style: "italic",
      },
    ],
  },
  {
    id: "literata",
    name: "Literata",
    category: "serif",
    variable: true,
    weights: [200, 300, 400, 500, 600, 700, 800, 900],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/literata/files/literata-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "200 900",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource-variable/literata/files/literata-latin-wght-italic.woff2",
            import.meta.url,
          ).href,
        weight: "200 900",
        style: "italic",
      },
    ],
  },
  {
    id: "lora",
    name: "Lora",
    category: "serif",
    variable: true,
    weights: [400, 500, 600, 700],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/lora/files/lora-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "400 700",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource-variable/lora/files/lora-latin-wght-italic.woff2",
            import.meta.url,
          ).href,
        weight: "400 700",
        style: "italic",
      },
    ],
  },
  {
    id: "manrope",
    name: "Manrope",
    category: "sans",
    variable: true,
    weights: [200, 300, 400, 500, 600, 700, 800],
    italic: false,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "200 800",
        style: "normal",
      },
    ],
  },
  {
    id: "merriweather",
    name: "Merriweather",
    category: "serif",
    variable: true,
    weights: [300, 400, 500, 600, 700, 800, 900],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/merriweather/files/merriweather-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "300 900",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource-variable/merriweather/files/merriweather-latin-wght-italic.woff2",
            import.meta.url,
          ).href,
        weight: "300 900",
        style: "italic",
      },
    ],
  },
  {
    id: "noto-serif",
    name: "Noto Serif",
    category: "serif",
    variable: true,
    weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/noto-serif/files/noto-serif-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "100 900",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource-variable/noto-serif/files/noto-serif-latin-wght-italic.woff2",
            import.meta.url,
          ).href,
        weight: "100 900",
        style: "italic",
      },
    ],
  },
  {
    id: "outfit",
    name: "Outfit",
    category: "sans",
    variable: true,
    weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
    italic: false,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "100 900",
        style: "normal",
      },
    ],
  },
  {
    id: "plus-jakarta-sans",
    name: "Plus Jakarta Sans",
    category: "sans",
    variable: true,
    weights: [200, 300, 400, 500, 600, 700, 800],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "200 800",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-italic.woff2",
            import.meta.url,
          ).href,
        weight: "200 800",
        style: "italic",
      },
    ],
  },
  {
    id: "roboto-mono",
    name: "Roboto Mono",
    category: "mono",
    variable: true,
    weights: [100, 200, 300, 400, 500, 600, 700],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/roboto-mono/files/roboto-mono-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "100 700",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource-variable/roboto-mono/files/roboto-mono-latin-wght-italic.woff2",
            import.meta.url,
          ).href,
        weight: "100 700",
        style: "italic",
      },
    ],
  },
  {
    id: "sora",
    name: "Sora",
    category: "sans",
    variable: true,
    weights: [100, 200, 300, 400, 500, 600, 700, 800],
    italic: false,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/sora/files/sora-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "100 800",
        style: "normal",
      },
    ],
  },
  {
    id: "source-code-pro",
    name: "Source Code Pro",
    category: "mono",
    variable: true,
    weights: [200, 300, 400, 500, 600, 700, 800, 900],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/source-code-pro/files/source-code-pro-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "200 900",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource-variable/source-code-pro/files/source-code-pro-latin-wght-italic.woff2",
            import.meta.url,
          ).href,
        weight: "200 900",
        style: "italic",
      },
    ],
  },
  {
    id: "source-sans-3",
    name: "Source Sans 3",
    category: "sans",
    variable: true,
    weights: [200, 300, 400, 500, 600, 700, 800, 900],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/source-sans-3/files/source-sans-3-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "200 900",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource-variable/source-sans-3/files/source-sans-3-latin-wght-italic.woff2",
            import.meta.url,
          ).href,
        weight: "200 900",
        style: "italic",
      },
    ],
  },
  {
    id: "source-serif-4",
    name: "Source Serif 4",
    category: "serif",
    variable: true,
    weights: [200, 300, 400, 500, 600, 700, 800, 900],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "200 900",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-italic.woff2",
            import.meta.url,
          ).href,
        weight: "200 900",
        style: "italic",
      },
    ],
  },
  {
    id: "space-grotesk",
    name: "Space Grotesk",
    category: "sans",
    variable: true,
    weights: [300, 400, 500, 600, 700],
    italic: false,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "300 700",
        style: "normal",
      },
    ],
  },
  {
    id: "work-sans",
    name: "Work Sans",
    category: "sans",
    variable: true,
    weights: [100, 200, 300, 400, 500, 600, 700, 800, 900],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource-variable/work-sans/files/work-sans-latin-wght-normal.woff2",
            import.meta.url,
          ).href,
        weight: "100 900",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource-variable/work-sans/files/work-sans-latin-wght-italic.woff2",
            import.meta.url,
          ).href,
        weight: "100 900",
        style: "italic",
      },
    ],
  },
  {
    id: "ibm-plex-mono",
    name: "IBM Plex Mono",
    category: "mono",
    variable: false,
    weights: [300, 400, 500, 600, 700],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-300-normal.woff2",
            import.meta.url,
          ).href,
        weight: "300",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-300-italic.woff2",
            import.meta.url,
          ).href,
        weight: "300",
        style: "italic",
      },
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2",
            import.meta.url,
          ).href,
        weight: "400",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-italic.woff2",
            import.meta.url,
          ).href,
        weight: "400",
        style: "italic",
      },
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2",
            import.meta.url,
          ).href,
        weight: "500",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-italic.woff2",
            import.meta.url,
          ).href,
        weight: "500",
        style: "italic",
      },
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-600-normal.woff2",
            import.meta.url,
          ).href,
        weight: "600",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-600-italic.woff2",
            import.meta.url,
          ).href,
        weight: "600",
        style: "italic",
      },
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-700-normal.woff2",
            import.meta.url,
          ).href,
        weight: "700",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-700-italic.woff2",
            import.meta.url,
          ).href,
        weight: "700",
        style: "italic",
      },
    ],
  },
  {
    id: "ibm-plex-sans",
    name: "IBM Plex Sans",
    category: "sans",
    variable: false,
    weights: [300, 400, 500, 600, 700],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-300-normal.woff2",
            import.meta.url,
          ).href,
        weight: "300",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-300-italic.woff2",
            import.meta.url,
          ).href,
        weight: "300",
        style: "italic",
      },
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2",
            import.meta.url,
          ).href,
        weight: "400",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-italic.woff2",
            import.meta.url,
          ).href,
        weight: "400",
        style: "italic",
      },
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-500-normal.woff2",
            import.meta.url,
          ).href,
        weight: "500",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-500-italic.woff2",
            import.meta.url,
          ).href,
        weight: "500",
        style: "italic",
      },
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff2",
            import.meta.url,
          ).href,
        weight: "600",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-italic.woff2",
            import.meta.url,
          ).href,
        weight: "600",
        style: "italic",
      },
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-700-normal.woff2",
            import.meta.url,
          ).href,
        weight: "700",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-700-italic.woff2",
            import.meta.url,
          ).href,
        weight: "700",
        style: "italic",
      },
    ],
  },
  {
    id: "space-mono",
    name: "Space Mono",
    category: "mono",
    variable: false,
    weights: [400, 700],
    italic: true,
    ligatures: false,
    license: "OFL-1.1",
    faces: [
      {
        url: () =>
          new URL(
            "@fontsource/space-mono/files/space-mono-latin-400-normal.woff2",
            import.meta.url,
          ).href,
        weight: "400",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource/space-mono/files/space-mono-latin-400-italic.woff2",
            import.meta.url,
          ).href,
        weight: "400",
        style: "italic",
      },
      {
        url: () =>
          new URL(
            "@fontsource/space-mono/files/space-mono-latin-700-normal.woff2",
            import.meta.url,
          ).href,
        weight: "700",
        style: "normal",
      },
      {
        url: () =>
          new URL(
            "@fontsource/space-mono/files/space-mono-latin-700-italic.woff2",
            import.meta.url,
          ).href,
        weight: "700",
        style: "italic",
      },
    ],
  },
]
