// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { AppearanceRealtimeBridge } from "@/features/identity/components/appearance-realtime-bridge"

const {
  getUserMock,
  onAuthStateChangeMock,
  removeChannelMock,
  channelFactory,
} = vi.hoisted(() => ({
  getUserMock: vi.fn(),
  onAuthStateChangeMock: vi.fn(),
  removeChannelMock: vi.fn(),
  channelFactory: vi.fn(),
}))

vi.mock("@/config/env", () => ({
  publicEnv: {
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test_key",
  },
}))

vi.mock("@/hooks/use-appearance", () => ({
  useAppearance: () => ({
    preference: "dark",
    resolved: "dark",
    setPreference: vi.fn(),
  }),
}))

vi.mock("@/lib/supabase/client", () => {
  type FakeChannel = {
    topic: string
    subscribed: boolean
    on: (...args: unknown[]) => FakeChannel
    subscribe: (cb?: (state: string) => void) => FakeChannel
  }
  const channels = new Map<string, FakeChannel>()

  channelFactory.mockImplementation((name: string) => {
    const topic = `realtime:${name}`
    const existing = channels.get(topic)
    if (existing) return existing
    const created: FakeChannel = {
      topic,
      subscribed: false,
      on() {
        if (this.subscribed) {
          throw new Error(
            `cannot add \`postgres_changes\` callbacks for ${this.topic} after \`subscribe()\`.`,
          )
        }
        return this
      },
      subscribe(cb?: (state: string) => void) {
        this.subscribed = true
        cb?.("SUBSCRIBED")
        return this
      },
    }
    channels.set(topic, created)
    return created
  })

  removeChannelMock.mockImplementation(async (ch: FakeChannel) => {
    channels.delete(ch.topic)
    return "ok"
  })

  return {
    createSupabaseBrowserClient: () => ({
      auth: {
        getUser: getUserMock,
        onAuthStateChange: onAuthStateChangeMock,
        mfa: {
          getAuthenticatorAssuranceLevel: vi.fn().mockResolvedValue({
            data: { currentLevel: "aal2" },
          }),
        },
      },
      getChannels: () => Array.from(channels.values()),
      channel: channelFactory,
      removeChannel: removeChannelMock,
    }),
  }
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe("AppearanceRealtimeBridge", () => {
  it("serializes concurrent getUser and onAuthStateChange without re-registering callbacks after subscribe", async () => {
    const userId = "cfbabdfe-1e11-403c-b424-b4180d055ad0"
    getUserMock.mockResolvedValue({ data: { user: { id: userId } } })
    onAuthStateChangeMock.mockImplementation(
      (
        cb: (event: string, session: { user: { id: string } } | null) => void,
      ) => {
        cb("INITIAL_SESSION", { user: { id: userId } })
        cb("TOKEN_REFRESHED", { user: { id: userId } })
        return { data: { subscription: { unsubscribe: vi.fn() } } }
      },
    )

    render(<AppearanceRealtimeBridge />)

    await waitFor(() => {
      expect(channelFactory).toHaveBeenCalledTimes(1)
    })
    expect(channelFactory).toHaveBeenCalledWith(`appearance-sync:${userId}`)
  })
})
