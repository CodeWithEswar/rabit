import "server-only"

import { appError, type AppError, type ErrorCode } from "@rabit/foundation/contracts"
import { z, type ZodSchema } from "zod"
import { noStoreJson } from "./workspace.server"

const uuidParamSchema = z.string().uuid()

export function workspaceApiError(
  code: ErrorCode,
  customMessage?: string,
  extra?: Omit<Partial<AppError>, "code" | "message">,
): AppError {
  const base = appError(code, extra)
  return customMessage ? { ...base, message: customMessage } : base
}

export function parseUuidParam(raw: string): string | null {
  const res = uuidParamSchema.safeParse(raw)
  return res.success ? res.data : null
}

export async function parseJsonBody<T>(
  request: Request,
  schema: ZodSchema<T>,
): Promise<
  | { ok: true; data: T }
  | { ok: false; response: ReturnType<typeof noStoreJson> }
> {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return {
      ok: false,
      response: noStoreJson(
        { error: workspaceApiError("VALIDATION_ERROR", "Invalid JSON body.") },
        400,
      ),
    }
  }
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    return {
      ok: false,
      response: noStoreJson(
        {
          error: workspaceApiError(
            "VALIDATION_ERROR",
            parsed.error.issues[0]?.message ?? "Request validation failed.",
          ),
        },
        400,
      ),
    }
  }
  return { ok: true, data: parsed.data }
}

export function postgresErrorResponse(
  error: { code?: string; message?: string } | null | undefined,
  fallbackStatus = 500,
) {
  const code = error?.code
  if (code === "23505") {
    return noStoreJson(
      { error: workspaceApiError("CONFLICT", error?.message ?? "Already exists.") },
      409,
    )
  }
  if (code === "23503" || code === "22P02" || code === "P0001") {
    return noStoreJson(
      {
        error: workspaceApiError(
          "VALIDATION_ERROR",
          error?.message ?? "Invalid reference or constraint.",
        ),
      },
      400,
    )
  }
  return noStoreJson(
    {
      error: workspaceApiError(
        "UNKNOWN_ERROR",
        error?.message ?? "Workspace database operation failed.",
      ),
    },
    fallbackStatus,
  )
}
