import React from 'react'
import { useDashboardStore } from '../store'

export default function MeetingsWidget(): React.ReactElement {
  const { meetings, refreshMeetings, loading } = useDashboardStore()

  const handleRefresh = async (e: React.MouseEvent) => {
    e.stopPropagation()
    await refreshMeetings()
  }

  const formatTime = (iso: string): string => {
    const date = new Date(iso)
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  }

  const formatDate = (iso: string): string => {
    const date = new Date(iso)
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    if (date.toDateString() === today.toDateString()) {
      return "Aujourd'hui"
    }
    if (date.toDateString() === tomorrow.toDateString()) {
      return 'Demain'
    }
    return date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })
  }

  const upcomingMeetings = meetings
    .filter((m) => new Date(m.start) >= new Date())
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 backdrop-blur hover:bg-slate-800/70 transition-all">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
          📅 Réunions
          <span className="bg-blue-500/20 text-blue-300 px-2 py-1 rounded text-sm font-normal">
            {upcomingMeetings.length}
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
        {upcomingMeetings.length === 0 ? (
          <p className="text-slate-400 text-sm">Aucune réunion prévue</p>
        ) : (
          upcomingMeetings.slice(0, 8).map((meeting) => (
            <div key={meeting.id} className="bg-slate-900/50 p-3 rounded border border-slate-700/50">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-100 text-sm truncate">
                    {meeting.subject}
                  </p>
                  <p className="text-slate-400 text-xs">
                    {formatDate(meeting.start)} • {formatTime(meeting.start)}
                  </p>
                </div>
                {meeting.onlineMeetingUrl && (
                  <a
                    href={meeting.onlineMeetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:text-blue-300 text-sm"
                  >
                    🔗
                  </a>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
