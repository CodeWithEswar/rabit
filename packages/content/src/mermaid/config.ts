import type { MermaidConfig } from "mermaid"
import { maxDiagramLength, maxRestrictedDiagramLength } from "./security"

export const diagramThemeKeys = {
  background: "background",
  node: "primaryColor",
  border: "primaryBorderColor",
  foreground: "primaryTextColor",
  line: "lineColor",
  label: "edgeLabelBackground",
  cluster: "clusterBkg",
  clusterBorder: "clusterBorder",
  actor: "actorBkg",
} as const
export type DiagramTheme = Partial<
  Record<keyof typeof diagramThemeKeys, string>
>

export function diagramVariables(palette: DiagramTheme) {
  return Object.fromEntries(
    Object.entries(diagramThemeKeys).flatMap(([token, variable]) => {
      const color = palette[token as keyof DiagramTheme]
      if (typeof color !== "string" || !/^#[0-9a-f]{6}$/i.test(color)) return []
      const additional =
        token === "node"
          ? ["mainBkg"]
          : token === "line"
            ? ["signalColor", "sequenceNumberColor"]
            : token === "foreground"
              ? ["textColor", "actorTextColor"]
              : []
      return [[variable, color], ...additional.map((key) => [key, color])]
    }),
  )
}

export function mermaidOptions(
  dark: boolean,
  restricted: boolean,
  palette: DiagramTheme = {},
): MermaidConfig {
  return {
    startOnLoad: false,
    securityLevel: "strict",
    htmlLabels: false,
    maxTextSize: restricted ? maxRestrictedDiagramLength : maxDiagramLength,
    maxEdges: restricted ? 80 : 180,
    suppressErrorRendering: true,
    theme: "base",
    darkMode: dark,
    fontFamily: "Geist, Arial, sans-serif",
    themeVariables: {
      background: dark ? "#0E0E10" : "#E9E9EC",
      mainBkg: dark ? "#18181B" : "#FAFAFA",
      primaryColor: dark ? "#18181B" : "#FAFAFA",
      secondaryColor: dark ? "#202024" : "#F4F4F5",
      tertiaryColor: dark ? "#202024" : "#F4F4F5",
      primaryTextColor: dark ? "#FAFAFA" : "#09090B",
      primaryBorderColor: dark ? "#71717A" : "#898995",
      lineColor: dark ? "#A1A1AA" : "#52525B",
      textColor: dark ? "#FAFAFA" : "#09090B",
      edgeLabelBackground: dark ? "#202024" : "#F4F4F5",
      ...diagramVariables(palette),
    },
  }
}
