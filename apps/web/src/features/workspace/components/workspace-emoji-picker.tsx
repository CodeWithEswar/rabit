"use client"

import { Loader, Popover, Tooltip } from "@rabit/ui"
import { Icon } from "@rabit/ui/icons"
import {
  defaultEmojiDataResolver,
  EmojiPicker,
  type EmojiData,
  type EmojiDataResolver,
} from "frimousse"
import { useState } from "react"
import { WORKSPACE_ICON_OPTIONS } from "../lib/workspace-icons"

const FALLBACK_EMOJI_DATA: EmojiData = {
  locale: "en",
  skinTones: {
    light: "🏻",
    "medium-light": "🏼",
    medium: "🏽",
    "medium-dark": "🏾",
    dark: "🏿",
  },
  categories: [
    { index: 0, label: "Study & Knowledge" },
    { index: 1, label: "Engineering & Focus" },
  ],
  emojis: [
    { emoji: "📓", category: 0, label: "notebook study", version: 1, tags: ["notebook", "notes", "journal"] },
    { emoji: "📚", category: 0, label: "books library", version: 1, tags: ["books", "docs", "reading"] },
    { emoji: "📝", category: 0, label: "memo note", version: 1, tags: ["note", "write", "draft"] },
    { emoji: "🧠", category: 0, label: "brain concepts", version: 1, tags: ["brain", "cs", "theory"] },
    { emoji: "🗂️", category: 0, label: "collection folder index", version: 1, tags: ["collection", "index"] },
    { emoji: "📁", category: 0, label: "folder archive", version: 1, tags: ["folder", "files"] },
    { emoji: "🖍️", category: 0, label: "highlight marker", version: 1, tags: ["highlight", "mark"] },
    { emoji: "🔖", category: 0, label: "bookmark saved", version: 1, tags: ["bookmark", "pin"] },
    { emoji: "🧮", category: 0, label: "abacus math algorithms", version: 1, tags: ["math", "algorithms", "sorting"] },
    { emoji: "📐", category: 0, label: "geometry ruler math", version: 1, tags: ["math", "geometry"] },
    { emoji: "🔬", category: 0, label: "research lab experiment", version: 1, tags: ["lab", "experiment"] },
    { emoji: "🎓", category: 0, label: "graduation learning", version: 1, tags: ["study", "learning"] },
    { emoji: "💻", category: 1, label: "laptop code programming", version: 1, tags: ["code", "dev", "ts"] },
    { emoji: "⌨️", category: 1, label: "keyboard terminal cli", version: 1, tags: ["terminal", "cli"] },
    { emoji: "🕸️", category: 1, label: "graph network nodes", version: 1, tags: ["graph", "tree", "network"] },
    { emoji: "⚡", category: 1, label: "lightning fast performance", version: 1, tags: ["fast", "complexity"] },
    { emoji: "🚀", category: 1, label: "rocket launch project", version: 1, tags: ["launch", "ship"] },
    { emoji: "⏱️", category: 1, label: "stopwatch timer focus", version: 1, tags: ["timer", "focus", "study"] },
    { emoji: "✅", category: 1, label: "check task done", version: 1, tags: ["task", "done"] },
    { emoji: "🛡️", category: 1, label: "shield security systems", version: 1, tags: ["security", "systems"] },
    { emoji: "🧩", category: 1, label: "puzzle problem solving", version: 1, tags: ["dsa", "puzzle"] },
    { emoji: "⚙️", category: 1, label: "gear architecture engine", version: 1, tags: ["systems", "config"] },
    { emoji: "🔥", category: 1, label: "fire streak momentum", version: 1, tags: ["streak", "focus"] },
    { emoji: "🎯", category: 1, label: "target goal milestone", version: 1, tags: ["goal", "target"] },
  ],
}

const resilientEmojiResolver: EmojiDataResolver = async (locale, options) => {
  try {
    return await Promise.race([
      defaultEmojiDataResolver(locale, options),
      new Promise<EmojiData>((_, reject) => {
        setTimeout(() => reject(new Error("Emoji catalog timeout")), 450)
      }),
    ])
  } catch {
    return FALLBACK_EMOJI_DATA
  }
}

export function WorkspaceEmojiPicker({
  value,
  accentColor,
  disabled = false,
  onSelect,
}: {
  value: string
  accentColor?: string
  disabled?: boolean
  onSelect: (emoji: string) => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <div
      className="rabit-ws-emoji-quick-row"
      role="radiogroup"
      aria-label="Quick workspace icons"
    >
      {WORKSPACE_ICON_OPTIONS.slice(0, 7).map((opt) => {
        const selected = value === opt.emoji
        return (
          <Tooltip key={opt.key} label={opt.label}>
            <button
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${opt.label} ${opt.emoji}`}
              disabled={disabled}
              className="rabit-ws-emoji-btn"
              data-selected={selected ? "true" : undefined}
              style={
                selected && accentColor ? { borderColor: accentColor } : undefined
              }
              onClick={() => onSelect(opt.emoji)}
            >
              <span aria-hidden="true">{opt.emoji}</span>
            </button>
          </Tooltip>
        )
      })}

      <Popover
        open={open}
        onOpenChange={setOpen}
        align="end"
        className="rabit-ws-frimousse-popover"
        trigger={
          <button
            type="button"
            disabled={disabled}
            aria-label="Browse all emojis"
            className="rabit-ws-emoji-btn rabit-ws-emoji-more-btn"
            data-open={open ? "true" : undefined}
          >
            <Icon name="sparkles" size={16} />
          </button>
        }
      >
        <EmojiPicker.Root
          className="rabit-ws-frimousse-root"
          resolveEmojiData={resilientEmojiResolver}
          columns={7}
          onEmojiSelect={(emoji) => {
            onSelect(emoji.emoji)
            setOpen(false)
          }}
        >
          <EmojiPicker.Search
            className="ui-input rabit-ws-frimousse-search"
            placeholder="Search emojis…"
            aria-label="Search emojis"
          />
          <EmojiPicker.Viewport className="rabit-ws-frimousse-viewport">
            <EmojiPicker.Loading className="rabit-ws-frimousse-status">
              <Loader size="sm" label="Loading emojis" />
            </EmojiPicker.Loading>
            <EmojiPicker.Empty className="rabit-ws-frimousse-status">
              No matching emojis.
            </EmojiPicker.Empty>
            <EmojiPicker.List
              className="rabit-ws-frimousse-list"
              components={{
                CategoryHeader: ({ category, ...props }) => (
                  <div {...props} className="rabit-ws-frimousse-category">
                    {category.label}
                  </div>
                ),
                Row: ({ children, ...props }) => (
                  <div {...props} className="rabit-ws-frimousse-row">
                    {children}
                  </div>
                ),
                Emoji: ({ emoji, ...props }) => (
                  <button
                    {...props}
                    type="button"
                    className="rabit-ws-frimousse-emoji"
                    data-active={emoji.isActive ? "true" : undefined}
                  >
                    {emoji.emoji}
                  </button>
                ),
              }}
            />
          </EmojiPicker.Viewport>
        </EmojiPicker.Root>
      </Popover>
    </div>
  )
}
