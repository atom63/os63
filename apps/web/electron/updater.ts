import { app, dialog, ipcMain, type BrowserWindow } from 'electron'
import electronUpdater, { type UpdateInfo } from 'electron-updater'

const { autoUpdater } = electronUpdater

type UpdateStatus =
  | { state: 'checking' }
  | { state: 'available'; version: string }
  | { state: 'not-available'; version: string }
  | { state: 'downloading'; percent: number; version: string }
  | { state: 'downloaded'; version: string }
  | { state: 'error'; message: string }

const INITIAL_CHECK_DELAY_MS = 10_000
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000

let getWindow: () => BrowserWindow | null = () => null
let pendingVersion: string | null = null
let updateDownloaded = false
let restartPromptShownFor: string | null = null
let interactiveCheck = false

function broadcast(status: UpdateStatus): void {
  getWindow()?.webContents.send('os63:update-status', status)
}

function showMessage(options: Electron.MessageBoxOptions): Promise<Electron.MessageBoxReturnValue> {
  const win = getWindow()
  return win ? dialog.showMessageBox(win, options) : dialog.showMessageBox(options)
}

function showRestartPrompt(version: string): void {
  if (restartPromptShownFor === version) return
  restartPromptShownFor = version
  void showMessage({
    type: 'info',
    buttons: ['Restart Now', 'Later'],
    defaultId: 0,
    cancelId: 1,
    title: 'Update Ready',
    message: `OS63 ${version} is ready to install.`,
    detail: 'Restart OS63 to apply the latest update.',
  }).then(({ response }) => {
    if (response === 0) {
      autoUpdater.quitAndInstall()
    }
  })
}

export async function checkForUpdates(interactive = false): Promise<void> {
  if (!app.isPackaged) {
    if (interactive) {
      void showMessage({
        type: 'info',
        buttons: ['OK'],
        title: 'Software Update',
        message: 'Updates are only available in the installed app.',
        detail: `Current version: ${app.getVersion()}`,
      })
    }
    return
  }

  if (updateDownloaded) {
    if (interactive) {
      showRestartPrompt(pendingVersion ?? app.getVersion())
    }
    return
  }

  interactiveCheck = interactive
  try {
    await autoUpdater.checkForUpdates()
  } catch {
    // Surfaced via the "error" event handler
  }
}

export function setupAutoUpdater(getMainWindow: () => BrowserWindow | null): void {
  getWindow = getMainWindow

  ipcMain.handle('os63:check-for-updates', async () => {
    await checkForUpdates(true)
    return pendingVersion
  })

  ipcMain.handle('os63:quit-and-install', () => {
    if (updateDownloaded) {
      autoUpdater.quitAndInstall()
    }
  })

  if (!app.isPackaged) return

  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true

  autoUpdater.on('checking-for-update', () => {
    broadcast({ state: 'checking' })
  })
  autoUpdater.on('update-available', (info: UpdateInfo) => {
    pendingVersion = info.version
    broadcast({ state: 'available', version: info.version })
    if (interactiveCheck) {
      interactiveCheck = false
      void showMessage({
        type: 'info',
        buttons: ['OK'],
        title: 'Update Available',
        message: `OS63 ${info.version} is available.`,
        detail:
          "It's downloading in the background — you'll be prompted to restart when it's ready.",
      })
    }
  })
  autoUpdater.on('update-not-available', (info: UpdateInfo) => {
    broadcast({ state: 'not-available', version: info.version })
    if (interactiveCheck) {
      interactiveCheck = false
      void showMessage({
        type: 'info',
        buttons: ['OK'],
        title: "You're Up to Date",
        message: `OS63 ${info.version} is the latest version.`,
      })
    }
  })
  autoUpdater.on('download-progress', progress => {
    broadcast({
      state: 'downloading',
      percent: Math.round(progress.percent),
      version: pendingVersion ?? '',
    })
  })
  autoUpdater.on('update-downloaded', (info: UpdateInfo) => {
    updateDownloaded = true
    broadcast({ state: 'downloaded', version: info.version })
    showRestartPrompt(info.version)
  })
  autoUpdater.on('error', err => {
    const message = err instanceof Error ? err.message : String(err)
    broadcast({ state: 'error', message })
    if (interactiveCheck) {
      interactiveCheck = false
      void showMessage({
        type: 'error',
        buttons: ['OK'],
        title: 'Update Error',
        message: "Couldn't check for updates.",
        detail: message,
      })
    }
  })

  setTimeout(() => void checkForUpdates(false), INITIAL_CHECK_DELAY_MS)
  setInterval(() => void checkForUpdates(false), CHECK_INTERVAL_MS)
}
