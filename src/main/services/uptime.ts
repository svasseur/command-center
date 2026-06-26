import axios, { AxiosError } from 'axios'
import { config } from './config.js'
import type { UptimeSummary } from '../../types/index.js'

// Statuts Uptime Kuma dans les heartbeats : 0=DOWN, 1=UP, 2=PENDING, 3=MAINTENANCE
// Les moniteurs en pause ont active=false dans publicGroupList

interface MonitorEntry {
  id: number
  name: string
  active: boolean
}

interface HeartbeatEntry {
  status: number // 0=DOWN, 1=UP, 2=PENDING, 3=MAINTENANCE
}

export async function getUptimeSummary(): Promise<UptimeSummary> {
  const baseUrl = config.uptime.apiUrl.replace(/\/$/, '')
  const slug = 'default'

  // Récupère la liste des moniteurs (avec leur état actif/pause)
  const pageUrl = `${baseUrl}/api/status-page/${slug}`
  // Récupère les derniers heartbeats
  const heartbeatUrl = `${baseUrl}/api/status-page/heartbeat/${slug}`

  const [pageRes, heartbeatRes] = await Promise.all([
    axios.get<{ publicGroupList: Array<{ monitorList: MonitorEntry[] }> }>(pageUrl).catch((e: AxiosError) => {
      throw new Error(`Status page ${e.response?.status ?? 'error'}: ${e.message}`)
    }),
    axios.get<{ heartbeatList: Record<string, HeartbeatEntry[]> }>(heartbeatUrl).catch((e: AxiosError) => {
      throw new Error(`Heartbeat ${e.response?.status ?? 'error'}: ${e.message}`)
    }),
  ])

  const heartbeatList = heartbeatRes.data.heartbeatList ?? {}

  let online = 0, offline = 0, maintenance = 0, unknown = 0, paused = 0

  for (const group of pageRes.data.publicGroupList ?? []) {
    for (const monitor of group.monitorList ?? []) {
      const beats = heartbeatList[String(monitor.id)]

      // Pas de heartbeats = moniteur en pause
      if (!beats || beats.length === 0) {
        paused++
        continue
      }

      // Le dernier heartbeat est le plus récent
      const latest = beats[beats.length - 1]
      switch (latest.status) {
        case 1:  online++;      break
        case 0:  offline++;     break
        case 3:  maintenance++; break
        default: unknown++;
      }
    }
  }

  return { online, offline, maintenance, unknown, paused }
}
