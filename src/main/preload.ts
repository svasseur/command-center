import { contextBridge, ipcRenderer } from 'electron'
import type { RefreshResult, DashboardData, AutoRefreshData } from '../types/index.js'

contextBridge.exposeInMainWorld('electronAPI', {
  // Auth
  isAuthenticated: (): Promise<boolean> =>
    ipcRenderer.invoke('auth:is-authenticated'),
  login: (): Promise<{ success: boolean; error?: string }> =>
    ipcRenderer.invoke('auth:login'),
  logout: (): Promise<{ success: boolean }> =>
    ipcRenderer.invoke('auth:logout'),

  // Dashboard
  getDashboardData: (): Promise<{ success: boolean; data?: DashboardData; error?: string }> =>
    ipcRenderer.invoke('get-dashboard-data'),

  // Refresh
  refreshEmails: (): Promise<RefreshResult> =>
    ipcRenderer.invoke('refresh-emails'),
  refreshMeetings: (): Promise<RefreshResult> =>
    ipcRenderer.invoke('refresh-meetings'),
  refreshIssues: (): Promise<RefreshResult> =>
    ipcRenderer.invoke('refresh-issues'),
  refreshInfrastructure: (): Promise<RefreshResult> =>
    ipcRenderer.invoke('refresh-infrastructure'),
  refreshZabbix: (): Promise<RefreshResult> =>
    ipcRenderer.invoke('refresh-zabbix'),
  refreshAll: (): Promise<{ results: RefreshResult[] }> =>
    ipcRenderer.invoke('refresh-all'),

  // Config
  validateConfig: (): Promise<{ valid: boolean; errors: string[] }> =>
    ipcRenderer.invoke('validate-config'),

  // Auto-refresh push events
  onDataUpdate: (callback: (data: AutoRefreshData) => void) => {
    ipcRenderer.on('data-update', (_event, data: AutoRefreshData) => callback(data))
  },
})

declare global {
  interface Window {
    electronAPI: {
      isAuthenticated: () => Promise<boolean>
      login: () => Promise<{ success: boolean; error?: string }>
      logout: () => Promise<{ success: boolean }>
      getDashboardData: () => Promise<{ success: boolean; data?: DashboardData; error?: string }>
      refreshEmails: () => Promise<RefreshResult>
      refreshMeetings: () => Promise<RefreshResult>
      refreshIssues: () => Promise<RefreshResult>
      refreshInfrastructure: () => Promise<RefreshResult>
      refreshZabbix: () => Promise<RefreshResult>
      refreshAll: () => Promise<{ results: RefreshResult[] }>
      validateConfig: () => Promise<{ valid: boolean; errors: string[] }>
      onDataUpdate: (callback: (data: AutoRefreshData) => void) => void
    }
  }
}
