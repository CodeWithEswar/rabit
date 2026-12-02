// @vitest-environment jsdom
import { cleanup, render, waitFor } from "@testing-library/react"
import { StrictMode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { RewardPresentationProvider } from "@/features/learning/rewards/reward-provider"

const {
  getSessionMock,
  onAuthStateChangeMock,
  removeChannelMock,
  channelFactory,
  channelsMap,
} = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  onAuthStateChangeMock: vi.fn(),
  removeChannelMock: vi.fn(),
  channelFactory: vi.fn(),
  channelsMap: new Map<
    string,
    {
      topic: string
      subscribed: boolean
      on: (...args: unknown[]) => unknown
      subscribe: () => unknown
    }
  >(),
}))

vi.mock("@/config/env", () => ({
  publicEnv: {
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test_key",
  },
}))

vi.mock("@/lib/supabase/client", () => {
  channelFactory.mockImplementation((name: string) => {
    const topic = `realtime:${name}`
    const existing = channelsMap.get(topic)
    if (existing) return existing
    const created = {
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
      subscribe() {
        this.subscribed = true
        return this
      },
    }
    channelsMap.set(topic, created)
    return created
  })

  removeChannelMock.mockImplementation(async (ch: { topic: string }) => {
    channelsMap.delete(ch.topic)
    return "ok"
  })

  return {
    createSupabaseBrowserClient: () => ({
      auth: {
        getSession: getSessionMock,
        onAuthStateChange: onAuthStateChangeMock,
      },
      channel: channelFactory,
      getChannels: () => Array.from(channelsMap.values()),
      removeChannel: removeChannelMock,
    }),
  }
})

describe("RewardPresentationProvider realtime channel lifecycle", () => {
  afterEach(() => {
    cleanup()
    channelsMap.clear()
    vi.clearAllMocks()
    vi.unstubAllGlobals()
  })

  it("serializes overlapping getSession and onAuthStateChange without re-registering callbacks on a subscribed channel", async () => {
    const userId = "cfbabdfe-1e11-403c-b424-b4180d055ad0"
    const callbackRef: {
      current:
        | ((event: string, session: { user: { id: string } } | null) => void)
        | null
    } = { current: null }

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          levelBreakdown: {
            level: 1,
            totalXp: 0,
            xpIntoLevel: 0,
            xpRequiredForCurrentLevel: 100,
          },
          rank: { key: "curious_learner", name: "Curious Learner" },
          progression: { motionPreference: "full" },
          recentTransactions: [],
          unseenRewards: [],
        }),
      })),
    )

    getSessionMock.mockResolvedValue({
      data: { session: { user: { id: userId } } },
    })

    onAuthStateChangeMock.mockImplementation((cb) => {
      callbackRef.current = cb
      cb("INITIAL_SESSION", { user: { id: userId } })
      return { data: { subscription: { unsubscribe: vi.fn() } } }
    })

    render(
      <StrictMode>
        <RewardPresentationProvider>
          <div>child</div>
        </RewardPresentationProvider>
      </StrictMode>,
    )

    await waitFor(() => {
      expect(channelFactory).toHaveBeenCalledWith(`progression-sync:${userId}`)
    })

    // Fire duplicate SIGNED_IN while already subscribed for the same user
    callbackRef.current?.("SIGNED_IN", { user: { id: userId } })

    await waitFor(() => {
      const ch = channelsMap.get(`realtime:progression-sync:${userId}`)
      expect(ch?.subscribed).toBe(true)
    })
  })
})
