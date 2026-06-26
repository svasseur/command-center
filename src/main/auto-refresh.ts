import { BrowserWindow } from 'electron'
import * as office365 from './services/office365.js'
import * as redmine from './services/redmine.js'
import * as uptime from './services/uptime.js'
import * as zabbix from './services/zabbix.js'
import * as cache from './services/cache.js'
import * as auth from './services/auth.js'
import { config } from './services/config.js'
import type { AutoRefreshData } from '../types/index.js'

function push(win: BrowserWindow, data: AutoRefreshData): void {
  if (!win.isDestroyed()) {
    win.webContents.send('data-update', data)
  }
}

export function startAutoRefresh(win: BrowserWindow): void {
  const { mail, redmine: redmineMin, uptime: uptimeMin, zabbix: zabbixMin } = config.sync

  if (mail > 0) {
    console.log(`[AutoRefresh] mail toutes les ${mail} min`)
    setInterval(async () => {
      if (!auth.isAuthenticated()) return
      try {
        const [emails, meetings] = await Promise.all([
          office365.getUrgentEmails(),
          office365.getUpcomingMeetings(),
        ])
        cache.setCachedEmails(emails)
        cache.setCachedMeetings(meetings)
        push(win, { emails, meetings, lastUpdated: new Date().toISOString() })
      } catch (e) {
        console.error('[AutoRefresh] mail:', e instanceof Error ? e.message : e)
      }
    }, mail * 60 * 1000)
  }

  if (redmineMin > 0) {
    console.log(`[AutoRefresh] redmine toutes les ${redmineMin} min`)
    setInterval(async () => {
      try {
        const issues = await redmine.getAssignedIssues()
        cache.setCachedIssues(issues)
        push(win, { issues, lastUpdated: new Date().toISOString() })
      } catch (e) {
        console.error('[AutoRefresh] redmine:', e instanceof Error ? e.message : e)
      }
    }, redmineMin * 60 * 1000)
  }

  if (uptimeMin > 0) {
    console.log(`[AutoRefresh] uptime toutes les ${uptimeMin} min`)
    setInterval(async () => {
      try {
        const uptimeSummary = await uptime.getUptimeSummary()
        cache.setCache('uptimeSummary', uptimeSummary)
        push(win, { uptimeSummary, lastUpdated: new Date().toISOString() })
      } catch (e) {
        console.error('[AutoRefresh] uptime:', e instanceof Error ? e.message : e)
      }
    }, uptimeMin * 60 * 1000)
  }

  if (zabbixMin > 0) {
    console.log(`[AutoRefresh] zabbix toutes les ${zabbixMin} min`)
    setInterval(async () => {
      try {
        const zabbixSummary = await zabbix.getHostsSummary()
        cache.setCache('zabbixSummary', zabbixSummary)
        push(win, { zabbixSummary, lastUpdated: new Date().toISOString() })
      } catch (e) {
        console.error('[AutoRefresh] zabbix:', e instanceof Error ? e.message : e)
      }
    }, zabbixMin * 60 * 1000)
  }
}
