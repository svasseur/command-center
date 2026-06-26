import { create } from 'zustand'
import type { Email, Meeting, RedmineIssue, InfrastructureService, UptimeSummary, ZabbixSummary, AutoRefreshData } from '../types/index.js'

interface DashboardStore {
  // Auth
  isAuthenticated: boolean
  authLoading: boolean
  authError: string | null
  checkAuth: () => Promise<void>
  login: () => Promise<void>
  logout: () => Promise<void>

  // Data
  emails: Email[]
  meetings: Meeting[]
  issues: RedmineIssue[]
  infrastructure: InfrastructureService[]
  uptimeSummary: UptimeSummary | null
  zabbixSummary: ZabbixSummary | null
  loading: boolean
  lastUpdated: string | null
  error: string | null

  setError: (error: string | null) => void
  setupAutoRefresh: () => void
  loadInitialData: () => Promise<void>
  refreshAll: () => Promise<void>
  refreshEmails: () => Promise<void>
  refreshMeetings: () => Promise<void>
  refreshIssues: () => Promise<void>
  refreshInfrastructure: () => Promise<void>
  refreshZabbix: () => Promise<void>
}

export const useDashboardStore = create<DashboardStore>((set) => ({
  // Auth
  isAuthenticated: false,
  authLoading: true,
  authError: null,

  checkAuth: async () => {
    set({ authLoading: true })
    const authenticated = await window.electronAPI.isAuthenticated()
    set({ isAuthenticated: authenticated, authLoading: false })
  },

  login: async () => {
    set({ authLoading: true, authError: null })
    const result = await window.electronAPI.login()
    if (result.success) {
      set({ isAuthenticated: true, authLoading: false })
    } else {
      set({ authLoading: false, authError: result.error || 'Login failed' })
    }
  },

  logout: async () => {
    await window.electronAPI.logout()
    set({
      isAuthenticated: false,
      emails: [],
      meetings: [],
      issues: [],
      infrastructure: [],
      lastUpdated: null,
    })
  },

  // Data
  emails: [],
  meetings: [],
  issues: [],
  infrastructure: [],
  uptimeSummary: null,
  zabbixSummary: null,
  loading: false,
  lastUpdated: null,
  error: null,

  setError: (error) => set({ error }),

  setupAutoRefresh: () => {
    window.electronAPI.onDataUpdate((data: AutoRefreshData) => {
      set({
        ...(data.emails        && { emails: data.emails }),
        ...(data.meetings      && { meetings: data.meetings }),
        ...(data.issues        && { issues: data.issues }),
        ...(data.uptimeSummary && { uptimeSummary: data.uptimeSummary }),
        ...(data.zabbixSummary && { zabbixSummary: data.zabbixSummary }),
        lastUpdated: data.lastUpdated,
      })
    })
  },

  loadInitialData: async () => {
    set({ loading: true })
    try {
      const result = await window.electronAPI.getDashboardData()
      if (result.success && result.data) {
        set({
          emails: result.data.emails,
          meetings: result.data.meetings,
          issues: result.data.issues,
          infrastructure: result.data.infrastructure,
          lastUpdated: result.data.lastUpdated,
        })
      }
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to load data' })
    } finally {
      set({ loading: false })
    }
  },

  refreshAll: async () => {
    set({ loading: true, error: null })
    try {
      const result = await window.electronAPI.refreshAll()
      const emails: Email[] = []
      const meetings: Meeting[] = []
      const issues: RedmineIssue[] = []
      const infrastructure: InfrastructureService[] = []

      for (const r of result.results) {
        if (r.success && r.data) {
          if (r.data.emails) emails.push(...r.data.emails)
          if (r.data.meetings) meetings.push(...r.data.meetings)
          if (r.data.issues) issues.push(...r.data.issues)
          if (r.data.infrastructure) infrastructure.push(...r.data.infrastructure)
        }
      }
      const uptimeSummary  = result.results.find(r => r.data?.uptimeSummary)?.data?.uptimeSummary   ?? null
      const zabbixSummary  = result.results.find(r => r.data?.zabbixSummary)?.data?.zabbixSummary   ?? null
      set({ emails, meetings, issues, infrastructure, uptimeSummary, zabbixSummary, lastUpdated: new Date().toISOString() })
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Refresh failed' })
    } finally {
      set({ loading: false })
    }
  },

  refreshEmails: async () => {
    set({ loading: true, error: null })
    try {
      const result = await window.electronAPI.refreshEmails()
      if (result.success && result.data?.emails) set({ emails: result.data.emails })
      else if (!result.success) set({ error: result.error })
    } finally {
      set({ loading: false })
    }
  },

  refreshMeetings: async () => {
    set({ loading: true, error: null })
    try {
      const result = await window.electronAPI.refreshMeetings()
      if (result.success && result.data?.meetings) set({ meetings: result.data.meetings })
      else if (!result.success) set({ error: result.error })
    } finally {
      set({ loading: false })
    }
  },

  refreshIssues: async () => {
    set({ loading: true, error: null })
    try {
      const result = await window.electronAPI.refreshIssues()
      if (result.success && result.data?.issues) set({ issues: result.data.issues })
      else if (!result.success) set({ error: result.error })
    } finally {
      set({ loading: false })
    }
  },

  refreshInfrastructure: async () => {
    set({ loading: true, error: null })
    try {
      const result = await window.electronAPI.refreshInfrastructure()
      if (result.success && result.data?.uptimeSummary)
        set({ uptimeSummary: result.data.uptimeSummary })
      else if (!result.success) set({ error: result.error })
    } finally {
      set({ loading: false })
    }
  },

  refreshZabbix: async () => {
    set({ loading: true, error: null })
    try {
      const result = await window.electronAPI.refreshZabbix()
      if (result.success && result.data?.zabbixSummary)
        set({ zabbixSummary: result.data.zabbixSummary })
      else if (!result.success) set({ error: result.error })
    } finally {
      set({ loading: false })
    }
  },
}))
