import axios, { AxiosError } from 'axios'
import { config } from './config.js'
import type { ZabbixSummary, ZabbixHostStatus, ZabbixProblemCount } from '../../types/index.js'

interface ZbxHost    { hostid: string; name: string }
interface ZbxTrigger {
  triggerid:    string
  description:  string
  priority:     string
  lastchange:   string
  value:        string   // 0=OK, 1=PROBLEM
  status:       string   // 0=enabled, 1=disabled
  state:        string   // 0=up-to-date, 1=unknown
  suppressed:   string   // 0=non supprimé, 1=supprimé (maintenance)
  hosts:        ZbxHost[]
}

interface ZbxProblem {
  eventid:    string
  objectid:   string   // triggerid
  name:       string
  severity:   string
  clock:      string   // Unix timestamp du début du problème
  acknowledged: string // 0=non, 1=oui
  suppressed:   string // 0=non, 1=oui (maintenance)
}

async function apiCall<T>(method: string, params: object): Promise<T> {
  const token = config.zabbix.apiToken
  if (!token) throw new Error('ZABBIX_API_TOKEN non configuré')

  const res = await axios.post(
    `${config.zabbix.url}/api_jsonrpc.php`,
    { jsonrpc: '2.0', method, params, id: 1 },
    { headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` } },
  )

  if (res.data.error) {
    throw new Error(res.data.error.data ?? res.data.error.message ?? 'Zabbix API error')
  }

  return res.data.result as T
}

export async function getHostsSummary(): Promise<ZabbixSummary> {
  if (!config.zabbix.url) throw new Error('ZABBIX_URL non configuré')

  const [hosts, triggers, problems] = await Promise.all([
    apiCall<ZbxHost[]>('host.get', {
      output: ['hostid', 'name'],
      filter: { status: 0 },
    }),
    apiCall<ZbxTrigger[]>('trigger.get', {
      output: ['triggerid', 'description', 'priority', 'lastchange', 'value', 'status', 'state', 'suppressed'],
      selectHosts: ['hostid', 'name'],
      filter: { value: 1 },
      monitored: true,
      skipDependent: true,
    }),
    // problem.get : source de vérité indépendante des triggers
    apiCall<ZbxProblem[]>('problem.get', {
      output: ['eventid', 'objectid', 'name', 'severity', 'clock', 'acknowledged', 'suppressed'],
      recent: false,
    }),
  ]).catch((e: AxiosError | Error) => {
    throw new Error(`Zabbix: ${e.message}`)
  })

  console.log(`[Zabbix] ${hosts.length} hôtes | ${triggers.length} triggers value=1 | ${problems.length} problems actifs`)

  // ── Diagnostic ciblé : tout ce qui contient "synol" ou "srvdisk" ──────────
  const SEARCH = ['synol', 'srvdisk', 'disk']
  const matchesTerm = (s: string) => SEARCH.some(t => s.toLowerCase().includes(t))

  const suspectTriggers = triggers.filter(
    t => matchesTerm(t.description) || t.hosts.some(h => matchesTerm(h.name))
  )
  const suspectProblems = problems.filter(p => matchesTerm(p.name))

  if (suspectTriggers.length > 0) {
    console.log(`[Zabbix] ── triggers suspects (${suspectTriggers.length}) ──`)
    for (const t of suspectTriggers) {
      console.log(
        `  triggerid=${t.triggerid}` +
        `  description="${t.description}"` +
        `  priority=${t.priority}` +
        `  value=${t.value}` +
        `  status=${t.status}` +
        `  state=${t.state}` +
        `  suppressed=${t.suppressed}` +
        `  lastchange=${t.lastchange} (${new Date(parseInt(t.lastchange, 10) * 1000).toISOString()})` +
        `  hosts=[${t.hosts.map(h => `${h.name}(${h.hostid})`).join(', ')}]`
      )
    }
  } else {
    console.log(`[Zabbix] aucun trigger actif trouvé pour synology/srvdisk`)
  }

  if (suspectProblems.length > 0) {
    console.log(`[Zabbix] ── problems.get suspects (${suspectProblems.length}) ──`)
    for (const p of suspectProblems) {
      console.log(
        `  eventid=${p.eventid}` +
        `  name="${p.name}"` +
        `  severity=${p.severity}` +
        `  acknowledged=${p.acknowledged}` +
        `  suppressed=${p.suppressed}` +
        `  clock=${p.clock} (${new Date(parseInt(p.clock, 10) * 1000).toISOString()})`
      )
    }
  } else {
    console.log(`[Zabbix] aucun problem.get trouvé pour synology/srvdisk`)
  }

  // ── Construction de la map hostid → problèmes ────────────────────────────
  const problemMap    = new Map<string, Record<number, number>>()
  const lastChangeMap = new Map<string, number>()

  for (const trigger of triggers) {
    const ts = parseInt(trigger.lastchange, 10)
    for (const host of trigger.hosts) {
      if (!problemMap.has(host.hostid)) problemMap.set(host.hostid, {})
      const counts = problemMap.get(host.hostid)!
      const sev = parseInt(trigger.priority, 10)
      counts[sev] = (counts[sev] ?? 0) + 1

      if (!lastChangeMap.has(host.hostid) || ts > lastChangeMap.get(host.hostid)!) {
        lastChangeMap.set(host.hostid, ts)
      }
    }
  }

  const hostStatuses: ZabbixHostStatus[] = hosts.map((host) => {
    const counts = problemMap.get(host.hostid) ?? {}
    const problems: ZabbixProblemCount[] = Object.entries(counts).map(([sev, count]) => ({
      severity: parseInt(sev, 10) as ZabbixProblemCount['severity'],
      count,
    }))
    return {
      id: host.hostid,
      name: host.name,
      problems,
      lastChange: lastChangeMap.get(host.hostid),
    }
  })

  const withProblems = hostStatuses.filter(h => h.problems.length > 0)
  console.log(`[Zabbix] ${withProblems.length} hôtes avec problèmes :`)
  for (const host of withProblems) {
    const detail = host.problems
      .sort((a, b) => b.severity - a.severity)
      .map(p => `sev${p.severity}×${p.count}`)
      .join(' ')
    console.log(`  ${host.name} → ${detail}`)
  }
  if (withProblems.length === 0) console.log('  aucun')

  hostStatuses.sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }))

  return { hosts: hostStatuses }
}
