import {
  appError,
  fieldErrors,
  safeRequestId,
  type ApiResult,
  type ErrorCode,
} from "./contracts"

type Method = "GET" | "HEAD" | "POST" | "PUT" | "PATCH" | "DELETE"
type Parser<T> = {
  safeParse(value: unknown): { success: true; data: T } | { success: false }
}
type QueryValue = string | number | boolean

export type ApiRequest<T> = {
  path: string
  method?: Method
  query?: Record<string, QueryValue | readonly QueryValue[] | undefined>
  body?: unknown
  headers?: HeadersInit
  signal?: AbortSignal
  timeoutMs?: number
  retries?: 0 | 1 | 2
  schema: Parser<T>
}

const httpCodes: Partial<Record<number, ErrorCode>> = {
  400: "INVALID_REQUEST",
  401: "UNAUTHENTICATED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  422: "VALIDATION_ERROR",
  429: "RATE_LIMITED",
}

export function retryDelay(value: string | null, now = Date.now()) {
  const header = value?.trim()
  if (!header) return undefined
  if (/^\d+$/.test(header)) {
    const duration = Number(header) * 1000
    return Number.isSafeInteger(duration) ? duration : undefined
  }
  const date = /^[a-z]{3,9}[, ]/i.test(header) ? Date.parse(header) : NaN
  return Number.isSafeInteger(date) ? Math.max(0, date - now) : undefined
}

function delay(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    if (signal.aborted) return resolve()
    const end = () => {
      clearTimeout(timer)
      signal.removeEventListener("abort", end)
      resolve()
    }
    const timer = setTimeout(end, ms)
    signal.addEventListener("abort", end, { once: true })
  })
}

function jsonBody(response: Response): Promise<unknown> {
  if (response.status === 204 || response.status === 205)
    return Promise.resolve(null)
  if (!/\bjson\b/i.test(response.headers.get("content-type") ?? "")) {
    return Promise.resolve(undefined)
  }
  return response.json().catch(() => undefined)
}

export function createApiClient(
  baseURL: string,
  fetcher: typeof fetch = fetch,
) {
  const base = new URL(baseURL)
  if (
    !["http:", "https:"].includes(base.protocol) ||
    base.username ||
    base.password
  )
    throw new TypeError("The API base must be an HTTP origin")

  return async function request<T>({
    path,
    method = "GET",
    query,
    body,
    headers,
    signal,
    schema,
    timeoutMs = 12_000,
    retries = 0,
  }: ApiRequest<T>): Promise<ApiResult<T>> {
    const id =
      safeRequestId(new Headers(headers).get("x-request-id")) ??
      crypto.randomUUID()
    const fail = (code: ErrorCode) =>
      ({ ok: false, error: appError(code, { requestId: id }) }) as const
    const read = method === "GET" || method === "HEAD"
    if (
      !path.startsWith("/") ||
      path.startsWith("//") ||
      /[\\\s#]/.test(path) ||
      (read && body !== undefined)
    )
      return fail("INVALID_REQUEST")
    const target = new URL(path, base)
    if (target.origin !== base.origin) return fail("INVALID_REQUEST")
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value === undefined) continue
      const values = Array.isArray(value) ? value : [value]
      for (const entry of values) target.searchParams.append(key, String(entry))
    }
    const requestHeaders = new Headers(headers)
    requestHeaders.set("accept", "application/json")
    requestHeaders.set("x-request-id", id)
    let encoded: string | undefined
    if (body !== undefined) {
      try {
        encoded = JSON.stringify(body)
      } catch {
        return fail("INVALID_REQUEST")
      }
      requestHeaders.set("content-type", "application/json")
    }
    const duration = Math.max(
      1,
      Math.min(120_000, Math.round(timeoutMs) || 12_000),
    )
    const timeout = AbortSignal.timeout(duration)
    const requestSignal = signal ? AbortSignal.any([timeout, signal]) : timeout
    const maxAttempts = read ? retries + 1 : 1

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      let result: ApiResult<T>
      try {
        requestSignal.throwIfAborted()
        const response = await fetcher(target, {
          method,
          body: encoded,
          headers: requestHeaders,
          signal: requestSignal,
          credentials: "same-origin",
          redirect: "error",
        })
        const requestId =
          safeRequestId(response.headers.get("x-request-id")) ?? id
        const payload = await jsonBody(response)
        requestSignal.throwIfAborted()
        if (response.ok) {
          const parsed = schema.safeParse(payload)
          return parsed.success
            ? { ok: true, data: parsed.data, requestId }
            : { ok: false, error: appError("INVALID_RESPONSE", { requestId }) }
        }
        const status = response.status
        const code =
          httpCodes[status] ??
          (status >= 500 ? "SERVICE_UNAVAILABLE" : "UNKNOWN_ERROR")
        const fields =
          status === 422 &&
          payload &&
          typeof payload === "object" &&
          "fieldErrors" in payload
            ? fieldErrors.safeParse(payload.fieldErrors).data
            : undefined
        result = {
          ok: false,
          error: appError(code, {
            status,
            requestId,
            fieldErrors: fields,
            retryAfter: retryDelay(response.headers.get("retry-after")),
          }),
        }
      } catch {
        if (requestSignal.aborted)
          return fail(signal?.aborted ? "CANCELLED" : "REQUEST_TIMEOUT")
        result = fail("NETWORK_ERROR")
      }
      const { error } = result
      if (
        attempt + 1 >= maxAttempts ||
        !["NETWORK_ERROR", "RATE_LIMITED", "SERVICE_UNAVAILABLE"].includes(
          error.code,
        )
      )
        return result
      const wait = error.retryAfter ?? 250 * 2 ** attempt + Math.random() * 125
      if (wait >= duration) return result
      await delay(wait, requestSignal)
    }
    return fail("UNKNOWN_ERROR")
  }
}
