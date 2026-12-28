/** The last part of an address, as a person would write it. */
export function getFileName(url: string): string {
  const name = url.split(/[?#]/)[0]?.split('/').pop() ?? ''
  try {
    return decodeURIComponent(name)
  } catch {
    // A plain % in the name, such as `100%.png`.
    return name
  }
}
