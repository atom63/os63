const DEFAULT_STORAGE_PREFIX = 'os63'

let storageKeyPrefix = DEFAULT_STORAGE_PREFIX

function normalizeStorageKeyPart(value: string): string {
  return value
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function configureOs63Storage(prefix?: string): void {
  const normalizedPrefix = prefix ? normalizeStorageKeyPart(prefix) : DEFAULT_STORAGE_PREFIX
  storageKeyPrefix = normalizedPrefix || DEFAULT_STORAGE_PREFIX
}

function getOs63StorageKey(name: string, version?: number): string {
  const normalizedName = normalizeStorageKeyPart(name)
  const suffix = typeof version === 'number' ? `:v${version}` : ''
  return `${storageKeyPrefix}:${normalizedName}${suffix}`
}

/**
 * One JSON value in localStorage, under a versioned name. A value that is
 * missing, unreadable or not JSON reads as null, and a write that fails
 * (storage disabled or full) is dropped.
 */
export function createOs63Storage<T>(
  name: string,
  { legacyKeys = [], version }: { legacyKeys?: string[]; version: number }
) {
  // Resolved on each call: the provider can configure the prefix after this module loads.
  const getKeys = () => [getOs63StorageKey(name, version), ...legacyKeys]

  return {
    /** The name it is saved under, to know its value in a `storage` event. */
    getKey: () => getOs63StorageKey(name, version),
    read(): T | null {
      try {
        for (const key of getKeys()) {
          const value = globalThis.localStorage.getItem(key)
          if (value !== null) return JSON.parse(value) as T
        }
      } catch {
        // Storage disabled, or the value is damaged.
      }
      return null
    },
    write(value: T): void {
      try {
        globalThis.localStorage.setItem(getOs63StorageKey(name, version), JSON.stringify(value))
      } catch {
        // Storage disabled or full.
      }
    },
    remove(): void {
      try {
        for (const key of getKeys()) globalThis.localStorage.removeItem(key)
      } catch {
        // Storage disabled.
      }
    },
  }
}
