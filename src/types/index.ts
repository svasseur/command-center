export interface Email {
  id: string
  from: string
  subject: string
  preview: string
  receivedDateTime: string
  importance: 'low' | 'normal' | 'high'
  isRead: boolean
}

export interface Meeting {
  id: string
  subject: string
  start: string
  end: string
  organizer: string
  onlineMeetingUrl?: string
  attendees: string[]
}

export interface RedmineIssue {
  id: number
  project: {
    id: number
    name: string
  }
  tracker: {
    id: number
    name: string
  }
  status: {
    id: number
    name: string
  }
  priority: {
    id: number
    name: string
  }
  subject: string
  description: string
  assignee?: { id: number; name: string }
  startDate?: string
  dueDate?: string
  estimatedHours?: number
  spentHours?: number
}

export interface InfrastructureService {
  id: string
  name: string
  status: 'up' | 'degraded' | 'down'
  uptime?: number
  lastChecked: string
  lastIncident?: string
}

export interface UptimeSummary {
  online: number
  offline: number
  maintenance: number
  unknown: number
  paused: number
}

export interface DashboardData {
  emails: Email[]
  meetings: Meeting[]
  issues: RedmineIssue[]
  uptimeSummary: UptimeSummary | null
  zabbixSummary: ZabbixSummary | null
  lastUpdated: string
}

// Zabbix severity: 0=Non classifié 1=Information 2=Avertissement 3=Moyen 4=Élevé 5=Désastre
export interface ZabbixProblemCount {
  severity: 0 | 1 | 2 | 3 | 4 | 5
  count: number
}

export interface ZabbixHostStatus {
  id: string
  name: string
  problems: ZabbixProblemCount[]  // vide = OK
  lastChange?: number             // Unix timestamp de la dernière alerte
}

export interface ZabbixSummary {
  hosts: ZabbixHostStatus[]
}

export interface AutoRefreshData {
  emails?: Email[]
  meetings?: Meeting[]
  issues?: RedmineIssue[]
  uptimeSummary?: UptimeSummary
  zabbixSummary?: ZabbixSummary
  lastUpdated: string
}

export interface RefreshResult {
  success: boolean
  data?: Partial<DashboardData>
  error?: string
  timestamp: string
}
