import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { PublicProgressionView } from "@/features/learning/components/public-progression-view"
import { getPublicProgressionProfileByUsername } from "@/features/learning/services/progression.server"

export const dynamic = "force-dynamic"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>
}): Promise<Metadata> {
  const { username } = await params
  return { title: `@${username} · Progression` }
}

export default async function PublicProgressionProfilePage({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const { username } = await params
  const profile = await getPublicProgressionProfileByUsername(username)
  if (!profile) notFound()
  return <PublicProgressionView profile={profile} />
}
