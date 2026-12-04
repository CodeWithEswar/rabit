/**
 * Reusable fixed-capacity circular-buffer deque with strictly O(1) endpoint
 * operations (pushBack, popBack, popFront, front, back) and bounded O(capacity) memory.
 * Shared across Sliding Window queues/monotonic deques and upcoming graph traversals.
 */
export class BoundedCircularDeque<T> {
  private readonly buffer: Array<T | undefined>
  private readonly capacity: number
  private head = 0
  private count = 0

  constructor(capacity: number) {
    this.capacity = Math.max(1, Math.trunc(capacity))
    this.buffer = new Array<T | undefined>(this.capacity)
  }

  get allocatedCapacity(): number {
    return this.capacity
  }

  size(): number {
    return this.count
  }

  isEmpty(): boolean {
    return this.count === 0
  }

  front(): T | undefined {
    if (this.count === 0) return undefined
    return this.buffer[this.head]
  }

  back(): T | undefined {
    if (this.count === 0) return undefined
    const tail = (this.head + this.count - 1) % this.capacity
    return this.buffer[tail]
  }

  pushBack(value: T): void {
    if (this.count >= this.capacity) {
      throw new Error(
        `BoundedCircularDeque capacity (${this.capacity}) exceeded.`,
      )
    }
    const insertIdx = (this.head + this.count) % this.capacity
    this.buffer[insertIdx] = value
    this.count += 1
  }

  popFront(): T | undefined {
    if (this.count === 0) return undefined
    const value = this.buffer[this.head]
    this.buffer[this.head] = undefined
    this.head = (this.head + 1) % this.capacity
    this.count -= 1
    return value
  }

  popBack(): T | undefined {
    if (this.count === 0) return undefined
    const tail = (this.head + this.count - 1) % this.capacity
    const value = this.buffer[tail]
    this.buffer[tail] = undefined
    this.count -= 1
    return value
  }

  toArray(): T[] {
    const out: T[] = []
    for (let i = 0; i < this.count; i++) {
      const idx = (this.head + i) % this.capacity
      out.push(this.buffer[idx] as T)
    }
    return out
  }
}
