import { describe, expect, it } from "vitest"

import {
  getSupabaseConfig,
  parsePublicEnv,
  requireSupabaseConfig,
} from "@/config/env-schema"
import { parseServerEnv } from "@/config/env-schema.server"

describe("environment configuration", () => {
  it("starts with the local origin and optional integrations unset", () => {
    const publicEnv = parsePublicEnv({
      NEXT_PUBLIC_APP_URL: " ",
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
    })

    expect(publicEnv.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000")
    expect(getSupabaseConfig(publicEnv)).toBeUndefined()
    expect(
      parseServerEnv({ R2_ACCESS_KEY_ID: " " }).R2_ACCESS_KEY_ID,
    ).toBeUndefined()
  })

  it("requires both Supabase settings when a feature requests a client", () => {
    const url = "http://127.0.0.1:54321"
    const partial = parsePublicEnv({ NEXT_PUBLIC_SUPABASE_URL: url })
    const configured = parsePublicEnv({
      NEXT_PUBLIC_SUPABASE_URL: url,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
    })

    expect(getSupabaseConfig(partial)).toBeUndefined()
    expect(() => requireSupabaseConfig(partial)).toThrow(
      /NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/,
    )
    expect(requireSupabaseConfig(configured)).toEqual({
      url,
      publishableKey: "sb_publishable_test",
    })
  })

  it("rejects invalid URLs and privileged keys in public configuration without echoing values", () => {
    const invalidKey = "sb_secret_test"
    const parseInvalid = () =>
      parsePublicEnv({
        NEXT_PUBLIC_APP_URL: "file:///tmp/rabit",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: invalidKey,
      })

    expect(parseInvalid).toThrow(/NEXT_PUBLIC_APP_URL/)
    expect(parseInvalid).toThrow(/NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/)
    expect(parseInvalid).not.toThrow(invalidKey)
  })

  it("strips server-only values from the public result", () => {
    expect(parsePublicEnv({ AVATAR_SECRET: "test" })).not.toHaveProperty(
      "AVATAR_SECRET",
    )
    expect(parseServerEnv({ AVATAR_SECRET: "test" }).AVATAR_SECRET).toBe("test")
  })
})
