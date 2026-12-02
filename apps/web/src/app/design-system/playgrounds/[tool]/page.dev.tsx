import { ContentArticle } from "@rabit/content"
import { mdxComponents } from "@rabit/content/mdx"
import { notFound } from "next/navigation"
import { ReferencePage } from "@/components/design-system/reference"
import { features } from "@/config/features"
import { particleAssets } from "@/lib/assets"
import {
  playgroundHref,
  playgrounds,
  type PlaygroundId,
} from "@/lib/design-system/playgrounds"
import { playgroundDocs } from "../../../../../.source/server"
import "@/app/dev/playground.css"
import "@/app/dev/foundation/foundation.css"
import "@/app/dev/particles/playground.css"
import "@/styles/particle-story.css"
import "@/styles/motion-playground.css"
import "@/styles/landing.css"
import "katex/dist/katex.min.css"

const workspaces = {
  foundation: async () => {
    const { FoundationStudio } = await import("@/app/dev/foundation/studio")
    return <FoundationStudio />
  },
  content: async () => {
    const { ContentPreview } = await import("@/app/dev/content/content-preview")
    return <ContentPreview />
  },
  motion: async () => {
    const { MotionPlayground } = await import("@/app/dev/motion/playground")
    return <MotionPlayground />
  },
  particles: async () => {
    const { ParticlePlayground } =
      await import("@/app/dev/particles/playground")
    return <ParticlePlayground assets={particleAssets} />
  },
  scrollbar: async () => {
    const { ScrollbarWorkspace } = await import("@/app/dev/scrollbar/workspace")
    return <ScrollbarWorkspace />
  },
  assets: async () => {
    const { AssetWorkspace } = await import("@/app/dev/assets/workspace")
    return <AssetWorkspace />
  },
  avatar: async () => {
    const { AvatarPlayground } =
      await import("@/app/dev/avatar/avatar-playground")
    return <AvatarPlayground />
  },
  mcp: async () => {
    const { McpPlayground } = await import("@/app/dev/mcp/mcp-playground")
    return <McpPlayground />
  },
  recovery: async () => {
    const { RecoveryGallery } =
      await import("@/app/dev/recovery/recovery-gallery")
    return (
      <div className="dev-workspace dev-recovery">
        <RecoveryGallery />
      </div>
    )
  },
} satisfies Record<PlaygroundId, () => Promise<React.ReactNode>>

type Props = { params: Promise<{ tool: string }> }

function findPage(tool: string) {
  if (!features.designPlaygrounds) notFound()
  const index = playgrounds.findIndex(({ id }) => id === tool)
  const entry = playgrounds[index]
  const page = playgroundDocs.find((doc) => doc.info.path === `${tool}.mdx`)
  if (!entry || !page) notFound()
  return { entry, page, index }
}

export async function generateMetadata({ params }: Props) {
  const { page } = findPage((await params).tool)
  return {
    title: `${page.title} · Rabit UI`,
    description: page.description,
    robots: { index: false, follow: false },
  }
}

export default async function Page({ params }: Props) {
  const { entry, page, index } = findPage((await params).tool)
  const Body = page.body
  const adjacent = (offset: number) => {
    const sibling = playgrounds[index + offset]
    return sibling && { title: sibling.title, href: playgroundHref(sibling.id) }
  }
  return (
    <ReferencePage
      title={page.title}
      description={page.description}
      group="Playgrounds"
      toc={page.toc}
      previous={adjacent(-1)}
      next={adjacent(1)}
      workspace={await workspaces[entry.id]()}
    >
      <ContentArticle>
        <Body components={mdxComponents} />
      </ContentArticle>
    </ReferencePage>
  )
}
