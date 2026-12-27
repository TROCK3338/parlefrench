import { app, BrowserWindow, dialog, ipcMain, Menu, session, shell, systemPreferences } from 'electron'
import type { MenuItemConstructorOptions } from 'electron'
import { join } from 'node:path'
import * as store from './store'
import * as ai from './ai'
import * as updater from './updater'
import { GITHUB_RELEASES_URL } from '../shared/types'
import type { ChatTurn, ConverseRequest, ScenarioBrief, WritingRequest } from '../shared/types'

app.setName('ParleFrench')

async function checkUpdatesFromMenu() {
  const result = await updater.checkForUpdates()
  const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
  const showMsg = (opts: Electron.MessageBoxOptions) =>
    win ? dialog.showMessageBox(win, opts) : dialog.showMessageBox(opts)

  if (result.status === 'not-available') {
    await showMsg({
      type: 'info',
      title: 'ParleFrench Updates',
      message: "You're up to date!",
      detail: `ParleFrench v${result.currentVersion} is the latest version.`
    })
  } else if (result.status === 'error' && result.error) {
    await showMsg({
      type: 'warning',
      title: 'ParleFrench Updates',
      message: 'Could not check for updates',
      detail: result.error
    })
  } else if (win) {
    win.show()
    win.focus()
  }
}

function setupApplicationMenu() {
  const isMac = process.platform === 'darwin'
  const template: MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: 'ParleFrench',
            submenu: [
              { role: 'about' as const, label: 'About ParleFrench' },
              {
                label: 'Check for Updates…',
                click: () => {
                  void checkUpdatesFromMenu()
                }
              },
              { type: 'separator' as const },
              { role: 'services' as const },
              { type: 'separator' as const },
              { role: 'hide' as const, label: 'Hide ParleFrench' },
              { role: 'hideOthers' as const },
              { role: 'unhide' as const },
              { type: 'separator' as const },
              { role: 'quit' as const, label: 'Quit ParleFrench' }
            ]
          }
        ]
      : []),
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        ...(isMac
          ? [{ role: 'pasteAndMatchStyle' as const }, { role: 'delete' as const }, { role: 'selectAll' as const }]
          : [{ role: 'delete' as const }, { type: 'separator' as const }, { role: 'selectAll' as const }])
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        ...(!app.isPackaged ? [{ role: 'toggleDevTools' as const }] : []),
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        ...(isMac
          ? [{ type: 'separator' as const }, { role: 'front' as const }, { type: 'separator' as const }, { role: 'close' as const }]
          : [{ role: 'close' as const }])
      ]
    },
    {
      role: 'help',
      submenu: [
        ...(!isMac
          ? [
              {
                label: 'Check for Updates…',
                click: () => {
                  void checkUpdatesFromMenu()
                }
              },
              { type: 'separator' as const }
            ]
          : []),
        {
          label: 'ParleFrench Website',
          click: () => {
            void shell.openExternal('https://parlefrench.amansinghal.life')
          }
        },
        {
          label: 'Release Notes on GitHub',
          click: () => {
            void shell.openExternal(GITHUB_RELEASES_URL)
          }
        }
      ]
    }
  ]

  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1180,
    height: 800,
    minWidth: 900,
    minHeight: 640,
    title: 'ParleFrench',
    backgroundColor: '#F6F7FB',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  win.once('ready-to-show', () => {
    win.show()
    updater.scheduleBackgroundCheck()
  })

  // Open external links in the system browser, never inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function registerIpc() {
  ipcMain.handle('settings:get', () => store.publicSettings())
  ipcMain.handle('settings:saveKey', (_e, key: string) => {
    store.saveApiKey(String(key ?? ''))
    return store.publicSettings()
  })
  ipcMain.handle('settings:clearKey', () => {
    store.saveApiKey('')
    return store.publicSettings()
  })
  ipcMain.handle('settings:setModel', (_e, model: string) => {
    store.setModel(String(model))
    return store.publicSettings()
  })
  ipcMain.handle('data:load', () => store.loadData())
  ipcMain.handle('data:save', (_e, data: unknown) => store.saveData(data))
  ipcMain.handle('ai:converse', (_e, req: ConverseRequest) => ai.converse(req))
  ipcMain.handle('ai:feedback', (_e, scenario: ScenarioBrief, history: ChatTurn[]) => ai.sessionFeedback(scenario, history))
  ipcMain.handle('ai:writing', (_e, req: WritingRequest) => ai.gradeWriting(req))
  ipcMain.handle('shell:open', (_e, url: string) => {
    if (/^https:\/\//.test(url)) return shell.openExternal(url)
  })
  updater.registerUpdaterIpc()
}

app.whenReady().then(async () => {
  // Only the microphone is ever granted to the UI.
  session.defaultSession.setPermissionRequestHandler((_wc, permission, cb, details) => {
    const mediaTypes = (details as { mediaTypes?: string[] }).mediaTypes ?? []
    cb(permission === 'media' && mediaTypes.every((t) => t === 'audio'))
  })
  if (process.platform === 'darwin') {
    try {
      await systemPreferences.askForMediaAccess('microphone')
    } catch {
      /* user can still type answers */
    }
  }

  setupApplicationMenu()
  registerIpc()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
