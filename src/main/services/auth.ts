import { BrowserWindow, safeStorage, session } from 'electron'
import { createHash, randomBytes } from 'crypto'
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'fs'
import { join } from 'path'
import { app } from 'electron'
import axios from 'axios'

const SCOPES = 'Mail.Read Calendars.Read offline_access User.Read'
const REDIRECT_URI = 'http://localhost'
const TOKEN_FILE = join(app.getPath('userData'), 'tokens.enc')

interface TokenData {
  accessToken: string
  refreshToken: string
  expiresAt: number
}

let cachedTokens: TokenData | null = null

function generateCodeVerifier(): string {
  return randomBytes(32).toString('base64url')
}

function generateCodeChallenge(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url')
}

function saveTokens(data: TokenData): void {
  const json = JSON.stringify(data)
  if (safeStorage.isEncryptionAvailable()) {
    const encrypted = safeStorage.encryptString(json)
    writeFileSync(TOKEN_FILE, encrypted)
  } else {
    writeFileSync(TOKEN_FILE, json, 'utf-8')
  }
}

function loadTokens(): TokenData | null {
  if (!existsSync(TOKEN_FILE)) return null
  try {
    if (safeStorage.isEncryptionAvailable()) {
      const encrypted = readFileSync(TOKEN_FILE)
      const json = safeStorage.decryptString(encrypted)
      return JSON.parse(json)
    } else {
      const json = readFileSync(TOKEN_FILE, 'utf-8')
      return JSON.parse(json)
    }
  } catch {
    return null
  }
}

export function isAuthenticated(): boolean {
  if (!cachedTokens) cachedTokens = loadTokens()
  return cachedTokens !== null
}

export async function getValidAccessToken(tenantId: string, clientId: string): Promise<string> {
  if (!cachedTokens) cachedTokens = loadTokens()
  if (!cachedTokens) throw new Error('Not authenticated — call startOAuthFlow() first')

  // Refresh proactively 5 minutes before expiry
  if (Date.now() > cachedTokens.expiresAt - 5 * 60 * 1000) {
    await refreshTokens(tenantId, clientId)
  }

  return cachedTokens.accessToken
}

async function refreshTokens(tenantId: string, clientId: string): Promise<void> {
  if (!cachedTokens?.refreshToken) throw new Error('No refresh token available')

  const response = await axios.post(
    `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,
    new URLSearchParams({
      client_id: clientId,
      grant_type: 'refresh_token',
      refresh_token: cachedTokens.refreshToken,
      scope: SCOPES,
    }),
  )

  cachedTokens = {
    accessToken: response.data.access_token,
    refreshToken: response.data.refresh_token || cachedTokens.refreshToken,
    expiresAt: Date.now() + response.data.expires_in * 1000,
  }

  saveTokens(cachedTokens)
}

export async function startOAuthFlow(tenantId: string, clientId: string): Promise<void> {
  const codeVerifier = generateCodeVerifier()
  const codeChallenge = generateCodeChallenge(codeVerifier)

  const authUrl = new URL(
    `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/authorize`,
  )
  authUrl.searchParams.set('client_id', clientId)
  authUrl.searchParams.set('response_type', 'code')
  authUrl.searchParams.set('redirect_uri', REDIRECT_URI)
  authUrl.searchParams.set('scope', SCOPES)
  authUrl.searchParams.set('code_challenge', codeChallenge)
  authUrl.searchParams.set('code_challenge_method', 'S256')
  authUrl.searchParams.set('prompt', 'select_account')

  // Partition isolée pour éviter d'intercepter d'autres requêtes
  const authSession = session.fromPartition('auth-flow', { cache: false })

  const authWindow = new BrowserWindow({
    width: 520,
    height: 700,
    title: 'Connexion Microsoft',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      session: authSession,
    },
  })

  const code = await new Promise<string>((resolve, reject) => {
    let settled = false

    const settle = (fn: () => void) => {
      if (settled) return
      settled = true
      fn()
    }

    const extractCode = (url: string): boolean => {
      if (!url.startsWith('http://localhost')) return false
      const parsed = new URL(url)
      const code = parsed.searchParams.get('code')
      const error = parsed.searchParams.get('error')
      const desc = parsed.searchParams.get('error_description')
      if (code) {
        settle(() => resolve(code))
      } else {
        settle(() => reject(new Error(desc || error || 'Authentication failed')))
      }
      return true
    }

    // Méthode 1 : webRequest (la plus fiable — intercepte avant la navigation)
    authSession.webRequest.onBeforeRequest(
      { urls: ['http://localhost/*', 'http://127.0.0.1/*'] },
      (details, callback) => {
        if (extractCode(details.url)) {
          if (!authWindow.isDestroyed()) authWindow.destroy()
          callback({ cancel: true })
        } else {
          callback({})
        }
      },
    )

    // Méthode 2 : fallback sur will-redirect / will-navigate
    authWindow.webContents.on('will-redirect', (_e, url) => {
      if (extractCode(url)) {
        _e.preventDefault()
        if (!authWindow.isDestroyed()) authWindow.destroy()
      }
    })
    authWindow.webContents.on('will-navigate', (_e, url) => {
      if (extractCode(url)) {
        _e.preventDefault()
        if (!authWindow.isDestroyed()) authWindow.destroy()
      }
    })

    authWindow.on('closed', () =>
      settle(() => reject(new Error('Fenêtre de connexion fermée'))),
    )

    authWindow.loadURL(authUrl.toString())
  })

  const response = await axios.post(
    `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,
    new URLSearchParams({
      client_id: clientId,
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT_URI,
      code_verifier: codeVerifier,
      scope: SCOPES,
    }),
  )

  cachedTokens = {
    accessToken: response.data.access_token,
    refreshToken: response.data.refresh_token,
    expiresAt: Date.now() + response.data.expires_in * 1000,
  }

  saveTokens(cachedTokens)
}

export function logout(): void {
  cachedTokens = null
  if (existsSync(TOKEN_FILE)) {
    unlinkSync(TOKEN_FILE)
  }
}
