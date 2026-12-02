import { downloadFile } from "@rabit/foundation/browser"
import { safeFilename } from "./code/metadata"

export function downloadContent(
  data: string | Blob,
  filename: string,
  mime: string,
) {
  downloadFile(data, safeFilename(filename, "rabit-download"), mime)
}
