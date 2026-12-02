import "server-only"

import { loader } from "fumadocs-core/source"
import { toFumadocsSource } from "fumadocs-mdx/runtime/server"
import { designDocs, designMeta } from "../../../.source/server"
import { features } from "@/config/features"
import type { IconName } from "@rabit/ui/icons"
import { playgroundHref, playgrounds } from "./playgrounds"

export const designSource = loader({
  baseUrl: "/design-system",
  source: toFumadocsSource(designDocs, designMeta),
})

export const designGroups = [
  ["foundations", "Foundations"],
  ["actions", "Buttons & actions"],
  ["forms", "Forms"],
  ["layout", "Surfaces & layout"],
  ["navigation", "Navigation"],
  ["overlays", "Overlays"],
  ["feedback", "Feedback"],
  ["data-display", "Data display"],
  ["developer", "Developer tools"],
] as const

export function designHref(basePath: string, slugs: readonly string[]) {
  return slugs.length ? `${basePath}/${slugs.join("/")}` : basePath
}

export type DesignNavigationGroup = {
  key: string
  label: string
  pages: {
    title: string
    description?: string
    href: string
    icon?: IconName
  }[]
}

export function designEntries(): DesignNavigationGroup[] {
  const basePath = "/design-system"
  const sections: DesignNavigationGroup[] = designGroups.map(
    ([key, label]) => ({
      key,
      label,
      pages: designSource
        .getPages()
        .filter(
          (page) =>
            page.slugs[0] === key ||
            (key === "foundations" && page.slugs.length === 0),
        )
        .map((page) => ({
          title: page.slugs.length ? page.data.title : "UI catalog",
          description: page.data.description,
          href: designHref(basePath, page.slugs),
        }))
        .sort((left, right) =>
          left.href === basePath
            ? -1
            : right.href === basePath
              ? 1
              : left.title.localeCompare(right.title),
        ),
    }),
  )
  if (features.designPlaygrounds) {
    sections.unshift({
      key: "playgrounds",
      label: "Playgrounds",
      pages: playgrounds.map(({ id, title, icon }) => ({
        title,
        icon,
        href: playgroundHref(id),
      })),
    })
  }
  return sections
}
