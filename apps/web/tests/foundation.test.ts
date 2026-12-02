import { createApiClient, retryDelay } from "@rabit/foundation/api"
import { csv } from "@rabit/foundation/browser"
import { commandRegistry } from "@rabit/foundation/commands"
import { authorize, domainEvent } from "@rabit/foundation/contracts"
import { selectFiles } from "@rabit/foundation/files"
import { browserStorage, versionedStore } from "@rabit/foundation/storage"
import { advanceWorkflow, workflowSteps } from "@rabit/foundation/workflow"
import { describe, expect, it, vi } from "vitest"
import { z } from "zod"

describe("Foundation transport", () => {
  const schema = z.object({ total: z.number() })
  it("encodes query values and validates JSON", async () => {
    const fetcher = vi.fn<typeof fetch>(async () => Response.json({ total: 2 }))
    const api = createApiClient("https://rabit.test", fetcher)
    const result = await api({
      path: "/assets",
      query: { q: "a+b", page: 2 },
      schema,
    })
    expect(result).toMatchObject({ ok: true, data: { total: 2 } })
    const [target, options] = fetcher.mock.calls[0] ?? []
    expect(String(target)).toBe("https://rabit.test/assets?q=a%2Bb&page=2")
    expect(new Headers(options?.headers).get("x-request-id")).toMatch(
      /^[a-f\d-]+$/,
    )
    fetcher.mockResolvedValueOnce(Response.json({ total: "two" }))
    expect(await api({ path: "/assets", schema })).toMatchObject({
      ok: false,
      error: { code: "INVALID_RESPONSE" },
    })
  })

  it("retries safe reads, respects Retry-After, and attempts each mutation once", async () => {
    const busy = () =>
      new Response("private database error", {
        status: 503,
        headers: { "retry-after": "0" },
      })
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(busy())
      .mockResolvedValueOnce(Response.json({ total: 9 }))
      .mockResolvedValue(busy())
    const api = createApiClient("https://rabit.test", request)
    expect(await api({ path: "/assets", retries: 1, schema })).toMatchObject({
      ok: true,
    })
    expect(
      await api({
        path: "/assets",
        body: {},
        method: "POST",
        retries: 2,
        schema,
      }),
    ).toMatchObject({
      ok: false,
      error: { code: "SERVICE_UNAVAILABLE", retryAfter: 0 },
    })
    expect(request).toHaveBeenCalledTimes(3)
    expect(retryDelay("5")).toBe(5000)
    expect(
      retryDelay(
        "Sat, 29 Nov 2025 00:00:05 GMT",
        Date.parse("2025-11-29T00:00:00Z"),
      ),
    ).toBe(5000)
  })

  it("separates cancellation, timeout, network failures, and invalid destinations", async () => {
    const client = vi.fn<typeof fetch>(
      async (_url, options) =>
        new Promise<Response>((_, reject) => {
          options?.signal?.addEventListener(
            "abort",
            () => reject(options.signal?.reason),
            { once: true },
          )
        }),
    )
    const api = createApiClient("https://rabit.test", client)
    expect(await api({ path: "//outside.test/leak", schema })).toMatchObject({
      error: { code: "INVALID_REQUEST" },
    })
    expect(
      await api({ path: "/assets", signal: AbortSignal.abort(), schema }),
    ).toMatchObject({ error: { code: "CANCELLED" } })
    expect(client).not.toHaveBeenCalled()
    expect(await api({ path: "/assets", timeoutMs: 15, schema })).toMatchObject(
      { error: { code: "REQUEST_TIMEOUT" } },
    )
    client.mockRejectedValueOnce(new TypeError("connection refused"))
    expect(await api({ path: "/assets", schema })).toMatchObject({
      error: { code: "NETWORK_ERROR" },
    })
  })
})

describe("Foundation contracts", () => {
  it("migrates legacy preferences, publishes changes, and recovers invalid data", () => {
    const storage = browserStorage("memory")
    const key = "rabit-tests"
    const store = versionedStore({
      storage,
      key,
      version: 1,
      schema: z.object({ compact: z.boolean() }),
      defaults: { compact: false },
      migrate: (value) => ({ compact: value === "compact" }),
    })
    const notify = vi.fn()
    const unsubscribe = store.subscribe(notify)
    storage.write(key, '"compact"')
    expect(store.read()).toEqual({
      value: { compact: true },
      status: "migrated",
    })
    expect(store.write({ compact: true }).persisted).toBe(false)
    expect(store.read()).toMatchObject({ status: "saved" })
    storage.write(key, "{")
    expect(store.read()).toEqual({
      value: { compact: false },
      status: "invalid",
    })
    storage.write(key, '{"version":2,"data":{"compact":true}}')
    expect(() => store.write({ compact: false })).toThrow("newer version")
    expect(notify).toHaveBeenCalledTimes(4)
    unsubscribe()
    store.reset()
    expect(notify).toHaveBeenCalledTimes(4)
  })

  it("denies missing capabilities and validates versioned domain events", () => {
    expect(authorize(null, "read")).toEqual({
      allowed: false,
      reason: "unauthenticated",
    })
    expect(authorize({ id: "actor", capabilities: ["read"] }, "write")).toEqual(
      { allowed: false, reason: "forbidden" },
    )
    const event = {
      id: crypto.randomUUID(),
      type: "review.saved",
      version: 1,
      occurredAt: new Date().toISOString(),
      payload: { title: "Review" },
    }
    const validator = domainEvent(z.object({ title: z.string() }))
    expect(validator.safeParse(event).success).toBe(true)
    expect(
      validator.safeParse({ ...event, payload: { title: 8 } }).success,
    ).toBe(false)
  })

  it("scopes command shortcuts, prevents conflicts, and cleans up registrations", async () => {
    const registry = commandRegistry()
    const execute = vi.fn()
    const command = {
      id: "studio.open",
      title: "Open",
      category: "Studio",
      scope: "studio",
      shortcut: { key: "k", mod: true },
      execute,
    }
    const unregister = registry.register(command)
    expect(() =>
      registry.register({ ...command, id: "studio.duplicate" }),
    ).toThrow("Conflicting")
    expect(await registry.execute(command.id, { scope: "docs" })).toBe(false)
    expect(await registry.execute(command.id, { scope: "studio" })).toBe(true)
    expect(execute).toHaveBeenCalledOnce()
    unregister()
    expect(registry.available({ scope: "studio" })).toEqual([])
  })

  it("validates visible steps, skips optional steps, and guards completion", async () => {
    const steps = [
      {
        id: "one",
        title: "Details",
        validate: (value: { name: string }) => !!value.name,
      },
      {
        id: "notes",
        title: "Notes",
        optional: true,
        include: (value: { name: string }) => value.name === "Rabit",
      },
      { id: "final", title: "Review" },
    ]
    expect(
      workflowSteps(steps, { name: "Ada" }).map((step) => step.id),
    ).toEqual(["one", "final"])
    expect(await advanceWorkflow(steps, "one", { name: "" })).toEqual({
      status: "invalid",
    })
    expect(
      await advanceWorkflow(steps, "notes", { name: "Rabit" }, { skip: true }),
    ).toEqual({ status: "next", id: "final" })
    expect(await advanceWorkflow(steps, "final", { name: "Rabit" })).toEqual({
      status: "complete",
    })
  })

  it("enforces file limits, rejects duplicate files, and escapes CSV formulas", async () => {
    const text = new File(["hello"], "review.txt", {
      type: "text/plain",
      lastModified: 1,
    })
    const html = new File(["<p>bad</p>"], "review.txt", {
      type: "text/html",
      lastModified: 2,
    })
    const oversized = new File(["long text"], "large.txt", {
      type: "text/plain",
    })
    const rules = {
      extensions: [".txt"],
      mimeTypes: ["text/plain"],
      maxFileBytes: 5,
      maxFiles: 1,
      maxBatchBytes: 5,
    }
    const result = await selectFiles([text, text, html, oversized], rules)
    expect(result.accepted).toEqual([text])
    expect(result.errors).toEqual([
      "review.txt · already selected",
      "review.txt · unsupported file type",
      "large.txt · file exceeds the size limit",
    ])
    expect(csv([["=SUM(A:A)", 'safe "text"', "-look", -1]])).toBe(
      '"\'=SUM(A:A)","safe ""text""","\'-look","-1"',
    )
  })
})
