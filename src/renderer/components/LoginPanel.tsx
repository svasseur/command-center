import React from 'react'
import { useDashboardStore } from '../store'

export default function LoginPanel(): React.ReactElement {
  const { login, authLoading, authError } = useDashboardStore()

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
      <div className="bg-slate-800/60 border border-slate-700 rounded-2xl p-12 w-full max-w-md text-center backdrop-blur">
        <div className="text-6xl mb-6">🎛️</div>
        <h1 className="text-3xl font-bold text-white mb-2">Command Center</h1>
        <p className="text-slate-400 mb-10">
          Connectez-vous avec votre compte Microsoft pour accéder à vos emails et réunions.
        </p>

        {authError && (
          <div className="bg-red-900/40 border border-red-700 text-red-200 px-4 py-3 rounded-lg text-sm mb-6">
            {authError}
          </div>
        )}

        <button
          onClick={login}
          disabled={authLoading}
          className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-[#0078d4] hover:bg-[#106ebe] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors duration-200"
        >
          {authLoading ? (
            <>
              <span className="animate-spin">⟳</span>
              Connexion en cours...
            </>
          ) : (
            <>
              <MicrosoftIcon />
              Se connecter avec Microsoft
            </>
          )}
        </button>

        <p className="text-slate-500 text-xs mt-6">
          Permissions demandées : lecture des emails et du calendrier uniquement.
        </p>
      </div>
    </div>
  )
}

function MicrosoftIcon(): React.ReactElement {
  return (
    <svg width="20" height="20" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="1" y="1" width="9" height="9" fill="#F25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
      <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
      <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
    </svg>
  )
}
