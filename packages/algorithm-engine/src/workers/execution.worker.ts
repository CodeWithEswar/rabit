import { createDefaultAlgorithmRegistry } from "../fixtures/index"
import { handleWorkerRequest } from "./protocol"

const registry = createDefaultAlgorithmRegistry({ includeDevFixtures: true })
const cancelledRequests = new Set<string>()

self.onmessage = (event: MessageEvent<unknown>) => {
  handleWorkerRequest(
    event.data,
    registry,
    (response) => self.postMessage(response),
    cancelledRequests,
  )
}
