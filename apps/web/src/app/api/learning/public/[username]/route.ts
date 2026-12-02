import { appError } from "@rabit/foundation/contracts"
import { getPublicProgressionProfileByUsername } from "@/features/learning/services/progression.server"
import { noStoreJson } from "@/features/workspace/services/workspace.server"

export async function GET(
  _request: Request,
  context: { params: Promise<{ username: string }> },
) {
  const { username } = await context.params
  const profile = await getPublicProgressionProfileByUsername(username)
  if (!profile) {
    return noStoreJson({ error: appError("NOT_FOUND") }, 404)
  }
  return noStoreJson({ profile })
}
