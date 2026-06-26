import dotenv from 'dotenv'
import { join } from 'path'

dotenv.config({ path: join(process.cwd(), '.env') })

export interface Config {
  office365: {
    clientId: string
    tenantId: string
  }
  redmine: {
    baseUrl: string
    apiKey: string
  }
  uptime: {
    apiUrl: string
    apiKey: string
  }
  sync: {
    mail: number     // minutes, 0 = désactivé (emails + réunions)
    redmine: number  // minutes, 0 = désactivé
    uptime: number   // minutes, 0 = désactivé
    zabbix: number   // minutes, 0 = désactivé
  }
  zabbix: {
    url: string
    apiToken: string
  }
  nodeEnv: string
}

function getEnvVar(key: string, defaultValue?: string): string {
  const value = process.env[key]
  if (!value && !defaultValue) {
    throw new Error(`Missing environment variable: ${key}`)
  }
  return value || defaultValue || ''
}

export const config: Config = {
  office365: {
    clientId: getEnvVar('OFFICE365_CLIENT_ID'),
    tenantId: getEnvVar('OFFICE365_TENANT_ID'),
  },
  redmine: {
    baseUrl: getEnvVar('REDMINE_BASE_URL'),
    apiKey: getEnvVar('REDMINE_API_KEY'),
  },
  uptime: {
    apiUrl: getEnvVar('UPTIME_API_URL'),
    apiKey: getEnvVar('UPTIME_API_KEY', ''),
  },
  sync: {
    mail:    parseInt(getEnvVar('SYNC_MAIL',    '0'), 10),
    redmine: parseInt(getEnvVar('SYNC_REDMINE', '0'), 10),
    uptime:  parseInt(getEnvVar('SYNC_UPTIME',  '0'), 10),
    zabbix:  parseInt(getEnvVar('SYNC_ZABBIX',  '0'), 10),
  },
  zabbix: {
    url:      getEnvVar('ZABBIX_URL',       ''),
    apiToken: getEnvVar('ZABBIX_API_TOKEN', ''),
  },
  nodeEnv: getEnvVar('NODE_ENV', 'development'),
}

export function validateConfig(): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!config.office365.clientId) errors.push('OFFICE365_CLIENT_ID is missing')
  if (!config.office365.tenantId) errors.push('OFFICE365_TENANT_ID is missing')
  if (!config.redmine.baseUrl) errors.push('REDMINE_BASE_URL is missing')
  if (!config.redmine.apiKey) errors.push('REDMINE_API_KEY is missing')
  if (!config.uptime.apiUrl) errors.push('UPTIME_API_URL is missing')
  // UPTIME_API_KEY est optionnel (status page publique)

  return {
    valid: errors.length === 0,
    errors,
  }
}
