import React from 'react'
import { useDashboardStore } from '../store'

interface HeaderProps {
  lastUpdated: string | null
}

export default function Header({ lastUpdated }: HeaderProps): React.ReactElement {
  const { refreshAll, loading, error, logout } = useDashboardStore()

  const formatTime = (iso: string | null): string => {
    if (!iso) return 'Jamais'
    return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          🎛️ Command Center
        </h1>
        <p className="text-slate-400 mt-2">
          Tableau de commande centralisé • Dernier refresh : {formatTime(lastUpdated)}
        </p>
      </div>

      <div className="flex items-center gap-3">
        {error && (
          <div className="bg-red-900/30 border border-red-700 text-red-200 px-4 py-2 rounded-lg text-sm max-w-xs truncate">
            {error}
          </div>
        )}

        <button
          onClick={refreshAll}
          disabled={loading}
          className="px-6 py-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-all duration-200 flex items-center gap-2"
        >
          <span className={loading ? 'animate-spin inline-block' : ''}>🔄</span>
          {loading ? 'Actualisation...' : 'Tout actualiser'}
        </button>

        <button
          onClick={logout}
          title="Déconnexion"
          className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg transition-colors duration-200"
        >
          ⏏️
        </button>
      </div>
    </div>
  )
}
