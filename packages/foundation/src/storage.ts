export interface StringStorage {
  read(key: string): string | null
  write(key: string, value: string): boolean
  remove(key: string): boolean
  subscribe(key: string, listener: () => void): () => void
}

export function browserStorage(
  scope: "localStorage" | "sessionStorage" | "memory" = "localStorage",
): StringStorage {
  const fallback = new Map<string, string | null>()
  const subscribers = new Map<string, Set<() => void>>()
  const backend = () =>
    scope !== "memory" && typeof window !== "undefined"
      ? window[scope]
      : undefined
  const publish = (key: string) =>
    subscribers.get(key)?.forEach((listener) => listener())

  function save(key: string, value: string | null) {
    let persisted = false
    try {
      const storage = backend()
      if (storage) {
        if (value === null) storage.removeItem(key)
        else storage.setItem(key, value)
        persisted = true
      }
    } catch {
      // Fall back to this tab when storage is disabled or full.
    }
    if (persisted) fallback.delete(key)
    else fallback.set(key, value)
    publish(key)
    return persisted
  }

  return {
    read(key) {
      if (fallback.has(key)) return fallback.get(key) ?? null
      try {
        return backend()?.getItem(key) ?? null
      } catch {
        return null
      }
    },
    write: save,
    remove: (key) => save(key, null),
    subscribe(key, listener) {
      const listeners = subscribers.get(key) ?? new Set()
      listeners.add(listener)
      subscribers.set(key, listeners)
      const update = (event: StorageEvent) => {
        if (event.key !== null && event.key !== key) return
        try {
          if (event.storageArea !== backend()) return
        } catch {
          return
        }
        if (!fallback.has(key)) listener()
      }
      if (scope !== "memory" && typeof window !== "undefined")
        window.addEventListener("storage", update)
      return () => {
        listeners.delete(listener)
        if (!listeners.size) subscribers.delete(key)
        if (typeof window !== "undefined")
          window.removeEventListener("storage", update)
      }
    },
  }
}

type Schema<T> = {
  safeParse(input: unknown): { success: true; data: T } | { success: false }
}
export type StoreRead<T> = {
  value: T
  status: "saved" | "missing" | "migrated" | "invalid" | "newer"
}

export function versionedStore<T>({
  storage,
  key,
  version,
  schema,
  defaults,
  migrate,
  maximumLength = 64_000,
}: {
  storage: StringStorage
  key: `rabit-${string}`
  version: number
  schema: Schema<T>
  defaults: T
  migrate?: (data: unknown, version: number) => unknown
  maximumLength?: number
}) {
  function read(): StoreRead<T> {
    const raw = storage.read(key)
    if (raw === null) return { value: defaults, status: "missing" }
    try {
      if (raw.length > maximumLength)
        return { value: defaults, status: "invalid" }
      const parsed: unknown = JSON.parse(raw)
      const envelope =
        parsed &&
        typeof parsed === "object" &&
        "version" in parsed &&
        "data" in parsed
      const storedVersion = envelope ? parsed.version : 0
      if (
        typeof storedVersion !== "number" ||
        !Number.isInteger(storedVersion) ||
        storedVersion < 0
      )
        return { value: defaults, status: "invalid" }
      if (storedVersion > version) return { value: defaults, status: "newer" }
      const data = envelope ? parsed.data : parsed
      const current = storedVersion === version
      const checked = schema.safeParse(
        current ? data : migrate?.(data, storedVersion),
      )
      if (checked.success)
        return { value: checked.data, status: current ? "saved" : "migrated" }
    } catch {
      // Invalid data is recoverable through defaults.
    }
    return { value: defaults, status: "invalid" }
  }

  function write(value: T) {
    if (read().status === "newer")
      throw new Error("These settings were saved by a newer version of Rabit")
    const checked = schema.safeParse(value)
    if (!checked.success) throw new TypeError("Invalid preferences")
    const snapshot = JSON.stringify({ version, data: checked.data })
    if (snapshot.length > maximumLength)
      throw new RangeError("Preferences exceed the storage limit")
    return { persisted: storage.write(key, snapshot), value: checked.data }
  }

  return {
    read,
    write,
    update: (change: (current: T) => T) => write(change(read().value)),
    reset: () => storage.remove(key),
    subscribe: (listener: () => void) => storage.subscribe(key, listener),
  }
}

export function indexedDbTable({
  name,
  version,
  table,
  keyPath,
}: {
  name: `rabit-${string}`
  version: number
  table: string
  keyPath: string
}) {
  let opened: Promise<IDBDatabase> | undefined
  function open() {
    opened ??= new Promise<IDBDatabase>((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
        reject(new Error("This browser does not support IndexedDB."))
        return
      }
      const request = indexedDB.open(name, version)
      let blocked = false
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(table))
          request.result.createObjectStore(table, { keyPath })
      }
      request.onblocked = () => {
        blocked = true
        reject(new Error("Close other Rabit tabs and try again."))
      }
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        if (blocked) {
          request.result.close()
          return
        }
        request.result.onversionchange = () => {
          request.result.close()
          opened = undefined
        }
        resolve(request.result)
      }
    }).catch((error) => {
      opened = undefined
      throw error
    })
    return opened
  }

  return async function transaction<T>(
    mode: IDBTransactionMode,
    operate: (store: IDBObjectStore) => IDBRequest<T>,
  ) {
    const db = await open()
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction(table, mode)
      const request = operate(tx.objectStore(table))
      tx.oncomplete = () => resolve(request.result)
      tx.onabort = tx.onerror = () => reject(tx.error ?? request.error)
    })
  }
}
