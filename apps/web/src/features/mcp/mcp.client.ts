"use client"

import { createApiClient } from "@rabit/foundation/api"
import { z } from "zod"
import {
  mcpActivityListResponseSchema,
  mcpConnectionDetailResponseSchema,
  mcpConnectionListResponseSchema,
  mcpExplorerExecuteResponseSchema,
  mcpHealthStatusSchema,
  mcpPreferencesSchema,
  type McpExplorerExecuteRequest,
  type McpPreferences,
} from "./contracts"

function getApiClient() {
  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000"
  return createApiClient(origin)
}

export async function fetchMcpHealth(signal?: AbortSignal) {
  return getApiClient()({
    path: "/api/mcp/health",
    signal,
    timeoutMs: 5_000,
    retries: 0,
    schema: mcpHealthStatusSchema,
  })
}

export async function fetchMcpConnections(signal?: AbortSignal) {
  return getApiClient()({
    path: "/api/mcp/connections",
    signal,
    retries: 1,
    schema: mcpConnectionListResponseSchema,
  })
}

export async function fetchMcpConnectionDetail(
  grantId: string,
  signal?: AbortSignal,
) {
  return getApiClient()({
    path: `/api/mcp/connections/${encodeURIComponent(grantId)}`,
    signal,
    retries: 1,
    schema: mcpConnectionDetailResponseSchema,
  })
}

export async function fetchMcpActivity(
  query: {
    search?: string
    clientId?: string
    capability?: string
    outcome?: string
    days?: number
    limit?: number
    offset?: number
  },
  signal?: AbortSignal,
) {
  return getApiClient()({
    path: "/api/mcp/activity",
    query,
    signal,
    retries: 1,
    schema: mcpActivityListResponseSchema,
  })
}

export async function updateMcpPreferencesClient(
  prefs: McpPreferences,
  signal?: AbortSignal,
) {
  return getApiClient()({
    path: "/api/mcp/preferences",
    method: "PATCH",
    body: prefs,
    signal,
    schema: mcpPreferencesSchema,
  })
}

export async function executeMcpExplorerClient(
  payload: McpExplorerExecuteRequest,
  signal?: AbortSignal,
) {
  return getApiClient()({
    path: "/api/mcp/explorer",
    method: "POST",
    body: payload,
    signal,
    timeoutMs: 15_000,
    schema: mcpExplorerExecuteResponseSchema,
  })
}

export const revokeSingleSchema = z.object({
  found: z.boolean(),
  revoked: z.boolean(),
  providerRevoked: z.boolean(),
  clientName: z.string().optional(),
})

export const revokeAllSchema = z.object({
  revokedCount: z.number().int(),
  providerRevokedCount: z.number().int(),
  providerFailures: z.array(
    z.object({ clientId: z.string(), clientName: z.string() }),
  ),
})
