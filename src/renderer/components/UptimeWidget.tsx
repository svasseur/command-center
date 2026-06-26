import React from 'react'
import { useDashboardStore } from '../store'

interface CounterProps {
  label: string
  value: number
  color: string
  dot: string
}

function Counter({ label, value, color, dot }: CounterProps): React.ReactElement {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className={`text-3xl font-bold ${color}`}>{value}</span>
      <div className="flex items-center gap-1.5">
        <span className={`w-2 h-2 rounded-full ${dot}`} />
        <span className="text-slate-400 text-sm">{label}</span>
      </div>
    </div>
  )
}

export default function UptimeWidget(): React.ReactElement {
  const { uptimeSummary, refreshInfrastructure, loading } = useDashboardStore()

  const isAllGood = uptimeSummary ? uptimeSummary.offline === 0 : null

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 backdrop-blur hover:bg-slate-800/70 transition-all">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
          🏗️ Infrastructure
          {isAllGood !== null && (
            <span className={`px-2 py-0.5 rounded text-sm font-normal ${
              isAllGood ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'
            }`}>
              {isAllGood ? 'Tout est OK' : `${uptimeSummary?.offline} hors ligne`}
            </span>
          )}
        </h2>
        <button
          onClick={refreshInfrastructure}
          disabled={loading}
          className="text-slate-400 hover:text-slate-300 disabled:opacity-50 transition-colors"
        >
          🔄
        </button>
      </div>

      {!uptimeSummary ? (
        <p className="text-slate-400 text-sm">Aucune donnée — cliquez sur 🔄</p>
      ) : (
        <div className="grid grid-cols-5 gap-4 divide-x divide-slate-700">
          <Counter
            label="En ligne"
            value={uptimeSummary.online}
            color="text-green-400"
            dot="bg-green-400"
          />
          <div className="pl-4">
            <Counter
              label="Hors ligne"
              value={uptimeSummary.offline}
              color={uptimeSummary.offline > 0 ? 'text-red-400' : 'text-slate-300'}
              dot={uptimeSummary.offline > 0 ? 'bg-red-400' : 'bg-slate-500'}
            />
          </div>
          <div className="pl-4">
            <Counter
              label="Maintenance"
              value={uptimeSummary.maintenance}
              color="text-yellow-400"
              dot="bg-yellow-400"
            />
          </div>
          <div className="pl-4">
            <Counter
              label="Inconnu"
              value={uptimeSummary.unknown}
              color="text-slate-400"
              dot="bg-slate-500"
            />
          </div>
          <div className="pl-4">
            <Counter
              label="En pause"
              value={uptimeSummary.paused}
              color="text-blue-400"
              dot="bg-blue-400"
            />
          </div>
        </div>
      )}
    </div>
  )
}
