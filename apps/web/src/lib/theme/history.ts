import { type RabitTheme } from "./schema"

export type History = {
  before: RabitTheme[]
  current: RabitTheme
  after: RabitTheme[]
}
export const startHistory = (current: RabitTheme): History => ({
  before: [],
  current,
  after: [],
})

export function recordTheme(
  history: History,
  current: RabitTheme,
  coalesce = false,
): History {
  if (JSON.stringify(history.current) === JSON.stringify(current))
    return history
  return {
    before: coalesce
      ? history.before
      : [...history.before.slice(-59), history.current],
    current,
    after: [],
  }
}

export function stepHistory(
  history: History,
  direction: "undo" | "redo",
): History {
  if (direction === "undo") {
    const prior = history.before.at(-1)
    return prior
      ? {
          before: history.before.slice(0, -1),
          current: prior,
          after: [history.current, ...history.after],
        }
      : history
  }
  const next = history.after[0]
  return next
    ? {
        before: [...history.before, history.current],
        current: next,
        after: history.after.slice(1),
      }
    : history
}
