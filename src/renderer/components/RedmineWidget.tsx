import React, { useState } from 'react'
import { useDashboardStore } from '../store'

const PRIORITY_STYLES: Record<string, string> = {
  urgent:   'bg-red-500/20 text-red-300 border border-red-500/30',
  critical: 'bg-red-500/20 text-red-300 border border-red-500/30',
  high:     'bg-orange-500/20 text-orange-300 border border-orange-500/30',
  normal:   'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30',
  low:      'bg-green-500/20 text-green-300 border border-green-500/30',
}

const STATUS_STYLES: Record<string, string> = {
  'new':         'bg-blue-500/20 text-blue-300',
  'in progress': 'bg-purple-500/20 text-purple-300',
  'en cours':    'bg-purple-500/20 text-purple-300',
  'resolved':    'bg-teal-500/20 text-teal-300',
  'résolu':      'bg-teal-500/20 text-teal-300',
  'feedback':    'bg-amber-500/20 text-amber-300',
}

const MY_NAME = 'Sébastien VASSEUR'

function priorityStyle(name: string): string {
  return PRIORITY_STYLES[name.toLowerCase()] ?? 'bg-slate-500/20 text-slate-300 border border-slate-500/30'
}

function statusStyle(name: string): string {
  return STATUS_STYLES[name.toLowerCase()] ?? 'bg-slate-500/20 text-slate-300'
}

function formatDate(iso?: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  const today = new Date()
  const diff = Math.ceil((d.getTime() - today.setHours(0,0,0,0)) / 86400000)
  const label = d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
  if (diff < 0)  return `⚠️ ${label}`
  if (diff === 0) return `🔴 Aujourd'hui`
  if (diff <= 3)  return `🟠 ${label}`
  return label
}

export default function RedmineWidget(): React.ReactElement {
  const { issues, refreshIssues, loading } = useDashboardStore()
  const [onlyMine, setOnlyMine] = useState(false)
  const [hideTerminated, setHideTerminated] = useState(false)

  const CLOSED_STATUSES    = ['closed', 'fermé', 'rejected', 'rejeté']
  const TERMINATED_STATUSES = ['resolved', 'résolu', 'terminé', 'done', 'fermé', 'closed']

  const openIssues = issues.filter(
    (i) => !CLOSED_STATUSES.includes(i.status.name.toLowerCase()),
  )

  const visibleIssues = openIssues
    .filter((i) => !onlyMine       || i.assignee?.name === MY_NAME)
    .filter((i) => !hideTerminated || !TERMINATED_STATUSES.includes(i.status.name.toLowerCase()))

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 backdrop-blur">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
          🎫 Tickets Redmine — norsysInfra
          <span className="bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded text-sm font-normal">
            {visibleIssues.length} ouverts
          </span>
        </h2>

        <div className="flex items-center gap-4">
          {/* Toggle "masquer terminés" */}
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <div
              onClick={() => setHideTerminated((v) => !v)}
              className={`relative w-9 h-5 rounded-full transition-colors ${
                hideTerminated ? 'bg-amber-500' : 'bg-slate-600'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                  hideTerminated ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </div>
            <span className="text-slate-400 text-sm">Masquer terminés</span>
          </label>

          {/* Toggle "mes tickets" */}
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <div
              onClick={() => setOnlyMine((v) => !v)}
              className={`relative w-9 h-5 rounded-full transition-colors ${
                onlyMine ? 'bg-purple-500' : 'bg-slate-600'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                  onlyMine ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </div>
            <span className="text-slate-400 text-sm">Mes tickets</span>
          </label>

          <button
            onClick={refreshIssues}
            disabled={loading}
            className="text-slate-400 hover:text-slate-300 disabled:opacity-50 transition-colors"
          >
            🔄
          </button>
        </div>
      </div>

      {visibleIssues.length === 0 ? (
        <p className="text-slate-400 text-sm">
          {onlyMine ? 'Aucun ticket ouvert assigné à vous' : 'Aucun ticket ouvert'}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-400 border-b border-slate-700">
                <th className="pb-2 pr-4 font-medium w-16">#</th>
                <th className="pb-2 pr-4 font-medium">Sujet</th>
                <th className="pb-2 pr-4 font-medium w-32">Tracker</th>
                <th className="pb-2 pr-4 font-medium w-32">Statut</th>
                <th className="pb-2 pr-4 font-medium w-28">Priorité</th>
                <th className="pb-2 pr-4 font-medium w-28">Assigné à</th>
                <th className="pb-2 font-medium w-24">Échéance</th>
              </tr>
            </thead>
          </table>
          {/* Zone scrollable limitée à 5 lignes */}
          <div className="overflow-y-auto" style={{ maxHeight: '13rem' }}>
            <table className="w-full text-sm">
              <tbody>
                {visibleIssues.map((issue) => (
                  <tr
                    key={issue.id}
                    className="border-b border-slate-700/50 hover:bg-slate-700/30 transition-colors"
                  >
                    <td className="py-2.5 pr-4 text-slate-400 font-mono w-16">#{issue.id}</td>
                    <td className="py-2.5 pr-4 text-slate-100">
                      <span className="line-clamp-1 leading-snug">{issue.subject}</span>
                    </td>
                    <td className="py-2.5 pr-4 text-slate-300 w-32">{issue.tracker.name}</td>
                    <td className="py-2.5 pr-4 w-32">
                      <span className={`px-2 py-0.5 rounded text-xs ${statusStyle(issue.status.name)}`}>
                        {issue.status.name}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 w-28">
                      <span className={`px-2 py-0.5 rounded text-xs ${priorityStyle(issue.priority.name)}`}>
                        {issue.priority.name}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-slate-300 text-xs w-28">
                      {issue.assignee?.name ?? '—'}
                    </td>
                    <td className="py-2.5 text-xs text-slate-300 w-24">
                      {formatDate(issue.dueDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
