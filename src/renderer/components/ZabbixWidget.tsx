import React from 'react'
import { useDashboardStore } from '../store'

const SEVERITY_LABEL: Record<number, string> = {
  0: 'Non classifié',
  1: 'Information',
  2: 'Avertissement',
  3: 'Moyen',
  4: 'Élevé',
  5: 'Désastre',
}

const SEVERITY_STYLE: Record<number, string> = {
  0: 'bg-slate-500/30 text-slate-300',
  1: 'bg-blue-500/30 text-blue-300',
  2: 'bg-yellow-500/30 text-yellow-300',
  3: 'bg-orange-500/30 text-orange-300',
  4: 'bg-red-500/30 text-red-300',
  5: 'bg-red-700/40 text-red-200 font-semibold',
}


const THIRTY_MINUTES = 30 * 60 // secondes

function isRecent(lastChange?: number): boolean {
  if (!lastChange) return false
  return Math.floor(Date.now() / 1000) - lastChange < THIRTY_MINUTES
}

export default function ZabbixWidget(): React.ReactElement {
  const { zabbixSummary, refreshZabbix, loading } = useDashboardStore()

  const hosts = zabbixSummary?.hosts ?? []
  const hostsWithProblems = hosts
    .filter((h) => h.problems.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }))
  const totalProblems = hostsWithProblems.reduce(
    (sum, h) => sum + h.problems.reduce((s, p) => s + p.count, 0), 0
  )

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 backdrop-blur">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
          📡 Zabbix — Hôtes
          {zabbixSummary && (
            <span className={`px-2 py-0.5 rounded text-sm font-normal ${
              hostsWithProblems.length > 0
                ? 'bg-red-500/20 text-red-300'
                : 'bg-green-500/20 text-green-300'
            }`}>
              {hostsWithProblems.length > 0
                ? `${hostsWithProblems.length} problème${hostsWithProblems.length > 1 ? 's' : ''} · ${totalProblems} alerte${totalProblems > 1 ? 's' : ''}`
                : `${hosts.length} OK`}
            </span>
          )}
        </h2>
        <button
          onClick={refreshZabbix}
          disabled={loading}
          className="text-slate-400 hover:text-slate-300 disabled:opacity-50 transition-colors"
        >
          🔄
        </button>
      </div>

      {!zabbixSummary ? (
        <p className="text-slate-400 text-sm">Aucune donnée — cliquez sur 🔄</p>
      ) : (
        <div className="space-y-5">
          {/* Grille de points */}
          <div className="flex flex-wrap gap-1.5">
            {hosts.map((host) =>
              host.problems.length === 0 ? (
                // Point vert : tooltip natif suffit
                <span
                  key={host.id}
                  title={host.name}
                  className="w-3 h-3 rounded-full bg-green-500 cursor-default transition-transform hover:scale-125"
                />
              ) : (
                // Point rouge : tooltip riche + clignotement si < 30 min
                <span key={host.id} className="relative group">
                  {isRecent(host.lastChange) && (
                    <span className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-75" />
                  )}
                  <span className="block w-3 h-3 rounded-full bg-red-500 cursor-default transition-transform hover:scale-125" />
                  <div className="
                    pointer-events-none absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2
                    w-max max-w-xs
                    bg-slate-900 border border-red-500/40 rounded-lg shadow-xl px-3 py-2
                    opacity-0 group-hover:opacity-100 transition-opacity duration-150
                  ">
                    <p className="text-xs font-semibold text-slate-100 mb-1.5 font-mono whitespace-nowrap">
                      {host.name}
                    </p>
                    <div className="flex flex-col gap-1">
                      {host.problems
                        .sort((a, b) => b.severity - a.severity)
                        .map((p) => (
                          <span
                            key={p.severity}
                            className={`px-1.5 py-0.5 rounded text-xs ${SEVERITY_STYLE[p.severity] ?? SEVERITY_STYLE[0]}`}
                          >
                            {SEVERITY_LABEL[p.severity] ?? `Sev${p.severity}`} : {p.count}
                          </span>
                        ))}
                    </div>
                  </div>
                </span>
              )
            )}
          </div>

        </div>
      )}
    </div>
  )
}
