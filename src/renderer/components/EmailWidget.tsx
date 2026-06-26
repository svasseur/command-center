import React from 'react'
import { useDashboardStore } from '../store'

export default function EmailWidget(): React.ReactElement {
  const { emails, refreshEmails, loading } = useDashboardStore()

  const handleRefresh = async (e: React.MouseEvent) => {
    e.stopPropagation()
    await refreshEmails()
  }

  const formatDate = (iso: string): string => {
    const date = new Date(iso)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    if (date.toDateString() === today.toDateString()) {
      return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    }
    if (date.toDateString() === yesterday.toDateString()) {
      return 'Hier'
    }
    return date.toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' })
  }

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 backdrop-blur hover:bg-slate-800/70 transition-all">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
          📧 Derniers mails
          <span className="bg-red-500/20 text-red-300 px-2 py-1 rounded text-sm font-normal">
            {emails.length}
          </span>
        </h2>
        <button
          onClick={handleRefresh}
          disabled={loading}
          className="text-slate-400 hover:text-slate-300 disabled:opacity-50"
        >
          🔄
        </button>
      </div>

      <div className="space-y-2 max-h-64 overflow-y-auto">
        {emails.length === 0 ? (
          <p className="text-slate-400 text-sm">Aucun email urgent</p>
        ) : (
          emails.slice(0, 10).map((email) => (
            <div key={email.id} className="bg-slate-900/50 p-3 rounded border border-slate-700/50">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-100 text-sm truncate">
                    {email.from.split('@')[0]}
                  </p>
                  <p className="text-slate-300 text-xs truncate">{email.subject}</p>
                </div>
                <span className="text-slate-400 text-xs whitespace-nowrap">
                  {formatDate(email.receivedDateTime)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
