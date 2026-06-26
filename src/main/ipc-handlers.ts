import { ipcMain } from 'electron'
import * as office365 from './services/office365.js'
import * as redmine from './services/redmine.js'
import * as uptime from './services/uptime.js'
import * as zabbix from './services/zabbix.js'
import * as cache from './services/cache.js'
import * as auth from './services/auth.js'
import { config } from './services/config.js'
import type { DashboardData, RefreshResult } from '../types/index.js'

export function setupIpcHandlers(): void {

  // ── Auth ──────────────────────────────────────────────────────────────────

  ipcMain.handle('auth:is-authenticated', () => {
    return auth.isAuthenticated()
  })

  ipcMain.handle('auth:login', async () => {
    try {
      await auth.startOAuthFlow(config.office365.tenantId, config.office365.clientId)
      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Login failed',
      }
    }
  })

  ipcMain.handle('auth:logout', () => {
    auth.logout()
    return { success: true }
  })

  // ── Dashboard ─────────────────────────────────────────────────────────────

  ipcMain.handle('get-dashboard-data', async () => {
    try {
      const data: DashboardData = {
        emails: (cache.getCachedEmails() as unknown[]) || [],
        meetings: (cache.getCachedMeetings() as unknown[]) || [],
        issues: (cache.getCachedIssues() as unknown[]) || [],
        infrastructure: (cache.getCachedInfrastructure() as unknown[]) || [],
        lastUpdated: new Date().toISOString(),
      }
      return { success: true, data }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  })

  // ── Refresh individual ────────────────────────────────────────────────────

  ipcMain.handle('refresh-emails', async (): Promise<RefreshResult> => {
    try {
      const emails = await office365.getUrgentEmails()
      cache.setCachedEmails(emails)
      return { success: true, data: { emails }, timestamp: new Date().toISOString() }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch emails',
        timestamp: new Date().toISOString(),
      }
    }
  })

  ipcMain.handle('refresh-meetings', async (): Promise<RefreshResult> => {
    try {
      const meetings = await office365.getUpcomingMeetings()
      cache.setCachedMeetings(meetings)
      return { success: true, data: { meetings }, timestamp: new Date().toISOString() }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch meetings',
        timestamp: new Date().toISOString(),
      }
    }
  })

  ipcMain.handle('refresh-issues', async (): Promise<RefreshResult> => {
    try {
      const issues = await redmine.getAssignedIssues()
      cache.setCachedIssues(issues)
      return { success: true, data: { issues }, timestamp: new Date().toISOString() }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch Redmine issues',
        timestamp: new Date().toISOString(),
      }
    }
  })

  ipcMain.handle('refresh-infrastructure', async (): Promise<RefreshResult> => {
    try {
      const uptimeSummary = await uptime.getUptimeSummary()
      cache.setCache('uptimeSummary', uptimeSummary)
      return {
        success: true,
        data: { uptimeSummary },
        timestamp: new Date().toISOString(),
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch infrastructure status',
        timestamp: new Date().toISOString(),
      }
    }
  })

  // ── Refresh all ───────────────────────────────────────────────────────────

  ipcMain.handle('refresh-all', async (): Promise<{ results: RefreshResult[] }> => {
    const results = await Promise.all([
      (async (): Promise<RefreshResult> => {
        try {
          const emails = await office365.getUrgentEmails()
          cache.setCachedEmails(emails)
          return { success: true, data: { emails }, timestamp: new Date().toISOString() }
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to fetch emails',
            timestamp: new Date().toISOString(),
          }
        }
      })(),
      (async (): Promise<RefreshResult> => {
        try {
          const meetings = await office365.getUpcomingMeetings()
          cache.setCachedMeetings(meetings)
          return { success: true, data: { meetings }, timestamp: new Date().toISOString() }
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to fetch meetings',
            timestamp: new Date().toISOString(),
          }
        }
      })(),
      (async (): Promise<RefreshResult> => {
        try {
          const issues = await redmine.getAssignedIssues()
          cache.setCachedIssues(issues)
          return { success: true, data: { issues }, timestamp: new Date().toISOString() }
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to fetch Redmine issues',
            timestamp: new Date().toISOString(),
          }
        }
      })(),
      (async (): Promise<RefreshResult> => {
        try {
          const uptimeSummary = await uptime.getUptimeSummary()
          cache.setCache('uptimeSummary', uptimeSummary)
          return { success: true, data: { uptimeSummary }, timestamp: new Date().toISOString() }
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to fetch infrastructure status',
            timestamp: new Date().toISOString(),
          }
        }
      })(),
      (async (): Promise<RefreshResult> => {
        try {
          const zabbixSummary = await zabbix.getHostsSummary()
          cache.setCache('zabbixSummary', zabbixSummary)
          return { success: true, data: { zabbixSummary }, timestamp: new Date().toISOString() }
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to fetch Zabbix hosts',
            timestamp: new Date().toISOString(),
          }
        }
      })(),
    ])

    return { results }
  })

  ipcMain.handle('refresh-zabbix', async (): Promise<RefreshResult> => {
    try {
      const zabbixSummary = await zabbix.getHostsSummary()
      cache.setCache('zabbixSummary', zabbixSummary)
      return { success: true, data: { zabbixSummary }, timestamp: new Date().toISOString() }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch Zabbix hosts',
        timestamp: new Date().toISOString(),
      }
    }
  })

  // ── Config validation ─────────────────────────────────────────────────────

  ipcMain.handle('validate-config', async () => {
    const { validateConfig } = await import('./services/config.js')
    const validation = validateConfig()
    return { valid: validation.valid, errors: validation.errors }
  })
}
