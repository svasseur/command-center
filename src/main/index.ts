import { app, BrowserWindow } from 'electron'
import { join } from 'path'
import { initializeCache, closeCache } from './services/cache.js'
import { setupIpcHandlers } from './ipc-handlers.js'
import { validateConfig } from './services/config.js'
import { startAutoRefresh } from './auto-refresh.js'

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: join(app.getAppPath(), 'dist/preload.js'),
    },
  })

  const isDev = process.env.NODE_ENV === 'development'
  const url = isDev
    ? 'http://localhost:3000'
    : `file://${join(app.getAppPath(), 'dist/renderer/index.html')}`

  mainWindow.loadURL(url)

  if (isDev) {
    mainWindow.webContents.openDevTools()
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  startAutoRefresh(mainWindow)
}

app.on('ready', () => {
  const validation = validateConfig()
  if (!validation.valid) {
    console.error('Configuration errors:', validation.errors)
    console.error('Please set up your .env file with all required variables')
  }

  initializeCache()
  setupIpcHandlers()
  createWindow()
})

app.on('window-all-closed', () => {
  closeCache()
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow()
  }
})
