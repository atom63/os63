const BOOT_MESSAGE_KEY = 'os63:boot-message'

export function setNextBootMessage(message: string): void {
  try {
    sessionStorage.setItem(BOOT_MESSAGE_KEY, message)
  } catch {
    // sessionStorage may be unavailable
  }
}

export function getNextBootMessage(): string | null {
  try {
    return sessionStorage.getItem(BOOT_MESSAGE_KEY)
  } catch {
    return null
  }
}

export function clearNextBootMessage(): void {
  try {
    sessionStorage.removeItem(BOOT_MESSAGE_KEY)
  } catch {
    // sessionStorage may be unavailable
  }
}
