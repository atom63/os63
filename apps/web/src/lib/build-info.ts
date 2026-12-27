export function getBuildInfo() {
  try {
    const manifestEl = document.getElementById('build-manifest')
    if (!manifestEl?.textContent) {
      return {}
    }
    const manifest = JSON.parse(manifestEl.textContent)
    return {
      version: manifest.version as string | undefined,
      buildHash: manifest.buildHash as string | undefined,
    }
  } catch {
    return {}
  }
}
