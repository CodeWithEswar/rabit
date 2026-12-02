import type { IconName } from "@rabit/ui/icons"

export const playgroundRoot = "/design-system/playgrounds"

export const playgrounds = [
  { id: "foundation", title: "Foundation Studio", icon: "monitor" },
  { id: "content", title: "Content playground", icon: "code" },
  { id: "motion", title: "Motion playground", icon: "refresh" },
  { id: "particles", title: "Particle playground", icon: "monitor" },
  { id: "scrollbar", title: "Scrollbar playground", icon: "wrap-text" },
  { id: "assets", title: "Asset library", icon: "folder" },
  { id: "avatar", title: "Avatar engine", icon: "user" },
  { id: "mcp", title: "Rabit MCP", icon: "terminal" },
  { id: "recovery", title: "Recovery preview", icon: "alert" },
] as const satisfies readonly { id: string; title: string; icon: IconName }[]

export type PlaygroundId = (typeof playgrounds)[number]["id"]

export function playgroundHref(id: PlaygroundId) {
  return `${playgroundRoot}/${id}`
}
