export type FileRules = {
  extensions: readonly string[]
  mimeTypes?: readonly string[]
  maxFileBytes: number
  maxFiles: number
  maxBatchBytes: number
  signature?: (file: File) => boolean | Promise<boolean>
}

export function fileKey(file: File) {
  return JSON.stringify([file.name, file.size, file.lastModified])
}

export async function selectFiles(
  input: readonly File[],
  rules: FileRules,
  existing: readonly File[] = [],
  signal?: AbortSignal,
) {
  const accepted: File[] = []
  const errors: string[] = []
  const seen = new Set(existing.map(fileKey))
  let total = existing.reduce((size, file) => size + file.size, 0)
  for (const file of input) {
    signal?.throwIfAborted()
    const key = fileKey(file)
    const extension = file.name.match(/\.[^.]+$/)?.[0]?.toLowerCase()
    let issue: string | undefined
    if (seen.has(key)) issue = "already selected"
    else if (!extension || !rules.extensions.includes(extension))
      issue = "unsupported file extension"
    else if (
      rules.mimeTypes &&
      file.type &&
      file.type !== "application/octet-stream" &&
      !rules.mimeTypes.includes(file.type)
    )
      issue = "unsupported file type"
    else if (file.size > rules.maxFileBytes)
      issue = "file exceeds the size limit"
    else if (existing.length + accepted.length >= rules.maxFiles)
      issue = "selection exceeds the file count"
    else if (total + file.size > rules.maxBatchBytes)
      issue = "selection exceeds the total size limit"
    else if (rules.signature && !(await rules.signature(file)))
      issue = "file signature is invalid"
    signal?.throwIfAborted()
    if (issue) errors.push(file.name + " · " + issue)
    else {
      accepted.push(file)
      seen.add(key)
      total += file.size
    }
  }
  return { accepted, errors }
}

export function fileText(
  file: File,
  signal?: AbortSignal,
  onProgress?: (fraction: number) => void,
) {
  return new Promise<string>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason)
    const reader = new FileReader()
    const cancel = () => reader.abort()
    reader.addEventListener(
      "loadend",
      () => signal?.removeEventListener("abort", cancel),
      { once: true },
    )
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.onabort = () =>
      reject(signal?.reason ?? new DOMException("Read cancelled", "AbortError"))
    reader.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0)
        onProgress?.(event.loaded / event.total)
    }
    signal?.addEventListener("abort", cancel, { once: true })
    reader.readAsText(file)
  })
}
