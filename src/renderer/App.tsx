import React, { useEffect } from 'react'
import './main.css'
import { useDashboardStore } from './store'
import LoginPanel from './components/LoginPanel'
import EmailWidget from './components/EmailWidget'
import MeetingsWidget from './components/MeetingsWidget'
import RedmineWidget from './components/RedmineWidget'
import UptimeWidget from './components/UptimeWidget'
import ZabbixWidget from './components/ZabbixWidget'
import Header from './components/Header'

export default function App(): React.ReactElement {
  const { isAuthenticated, authLoading, checkAuth, loadInitialData, setupAutoRefresh, lastUpdated } =
    useDashboardStore()

  useEffect(() => {
    checkAuth()
    setupAutoRefresh()
  }, [])

  useEffect(() => {
    if (isAuthenticated) {
      loadInitialData()
    }
  }, [isAuthenticated])

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-slate-400 text-lg">Chargement...</div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <LoginPanel />
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8">
      <Header lastUpdated={lastUpdated} />

      <div className="flex flex-col gap-6 mt-8">
        {/* Ligne du haut : emails, réunions, infrastructure */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <EmailWidget />
          <MeetingsWidget />
          <UptimeWidget />
        </div>

        {/* Zabbix pleine largeur */}
        <ZabbixWidget />

        {/* Redmine pleine largeur */}
        <RedmineWidget />
      </div>
    </div>
  )
}
