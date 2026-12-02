import { retryDelay } from "@rabit/foundation/api"

export function retryDeadline(header: string | null, receivedAt: number) {
  const delay = retryDelay(header, receivedAt)
  const deadline = receivedAt + (delay ?? NaN)
  return Number.isSafeInteger(deadline) ? deadline : undefined
}
