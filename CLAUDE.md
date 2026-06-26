# 🎛️ Command Center - Codebase Guide

## Vue d'ensemble

Command Center est une application macOS (Electron + React + TypeScript) qui agrège des informations critiques :
- **Emails urgents** (Office 365)
- **Réunions** (Office 365 Calendar)
- **Tickets Redmine**
- **Statut infrastructure** (via API Uptime)

## Architecture

### Stack technique

- **Desktop**: Electron 27+ (native app macOS)
- **Frontend**: React 18 + TypeScript
- **State management**: Zustand (simple, rapide)
- **Styling**: Tailwind CSS
- **Cache**: SQLite via better-sqlite3
- **Build**: Vite (frontend) + esbuild (backend)
- **API**: axios + IPC Electron

### Flux de données

```
Electron Main Process (Node.js)
├── Config (tokens depuis .env)
├── Services API (office365, redmine, uptime)
├── Cache SQLite
└── IPC Handlers → Renderer Process

React Frontend (Chromium)
├── Store Zustand
├── Composants UI
├── Appels IPC via window.electronAPI
└── Auto-refresh configurable
```

## Dossiers clés

### `src/main/`
- **index.ts**: Point d'entrée Electron
- **preload.ts**: Context bridge IPC (sécurité)
- **ipc-handlers.ts**: Tous les handlers IPC
- **services/**: Logique métier
  - **config.ts**: Gestion tokens + validation
  - **cache.ts**: SQLite (getCached*, setCached*)
  - **office365.ts**: MS Graph API
  - **redmine.ts**: REST API
  - **uptime.ts**: Monitoring API

### `src/renderer/`
- **main.tsx**: Point d'entrée React
- **App.tsx**: Composant racine + layout grid
- **store.ts**: Zustand store (dashboard state + refresh functions)
- **components/**: Widgets React
  - **Header.tsx**: Bouton "Tout actualiser", affichage lastUpdated
  - **EmailWidget.tsx**: Emails urgents
  - **MeetingsWidget.tsx**: Réunions
  - **RedmineWidget.tsx**: Tickets
  - **UptimeWidget.tsx**: Infrastructure

### `src/types/`
- **index.ts**: Tous les types TypeScript partagés

## Flux clé : Actualisation à la demande

1. **Utilisateur clique "Tout actualiser"** (Header.tsx)
2. **store.refreshAll()** → appelle `window.electronAPI.refreshAll()`
3. **IPC** → `ipc-handlers.ts:refresh-all` handler
4. **Appels parallèles** → office365, redmine, uptime simultanément
5. **Cache** → chaque résultat stocké en SQLite
6. **IPC retour** → Renderer reçoit les RefreshResult[]
7. **Store update** → Zustand met à jour l'état
8. **React re-render** → Widgets affichent nouvelles données

## Patterns importants

### Sécurité IPC
- ❌ Jamais d'import de modules Node dans le renderer
- ✅ Tous les appels API passent par le main process
- ✅ Tokens restent en mémoire du main, jamais exposés au renderer
- ✅ Context bridge (preload.ts) expose une API sécurisée

### Gestion d'erreurs
- Services lancent des exceptions → handlers les attrapent
- Chaque RefreshResult a un boolean `success` et `error?`
- Store Zustand affiche les erreurs dans le Header

### Types TypeScript
- Tous les types sont dans `src/types/index.ts`
- Utilisé partout : services, store, composants
- Les types dérivent des réponses API réelles

### Cache
- SQLite stocke directement les JSON
- `setCached*()` remplace complètement (pas d'upsert)
- Utilisé au démarrage si les APIs sont down

## Ajouter une nouvelle source

**Exemple: intégrer Slack**

1. **Créer `src/main/services/slack.ts`**
   ```typescript
   export async function getUnreadMessages() { ... }
   ```

2. **Ajouter types dans `src/types/index.ts`**
   ```typescript
   export interface SlackMessage { ... }
   ```

3. **IPC handler dans `src/main/ipc-handlers.ts`**
   ```typescript
   ipcMain.handle('refresh-slack', async () => { ... })
   ```

4. **Exposer dans preload** `src/main/preload.ts`
   ```typescript
   refreshSlack: () => ipcRenderer.invoke('refresh-slack')
   ```

5. **Ajouter au store** `src/renderer/store.ts`
   ```typescript
   slackMessages: SlackMessage[]
   refreshSlack: async () => { ... }
   ```

6. **Créer composant** `src/renderer/components/SlackWidget.tsx`

7. **Intégrer dans App.tsx** dans le grid

## Configuration (`.env`)

```env
OFFICE365_CLIENT_ID=...
OFFICE365_CLIENT_SECRET=...
OFFICE365_TENANT_ID=...
OFFICE365_USER_EMAIL=...
REDMINE_BASE_URL=https://redmine.local
REDMINE_API_KEY=...
UPTIME_API_URL=https://monitoring.local/api
UPTIME_API_KEY=...
NODE_ENV=development
```

À créer depuis `.env.example` avant le premier lancement.

## Commandes npm

- **`npm run dev`**: Lance Vite (port 3000) + Electron avec hot reload
- **`npm run build`**: Build Vite + esbuild
- **`npm run dist`**: Crée DMG distributable

## Notes de dev

### Hot reload
- Vite recharge le frontend automatiquement
- esbuild recharge le main process automatiquement
- Ouvrir Dev Tools: `mainWindow.webContents.openDevTools()` en dev

### Tests
- Pas de tests configurés pour le moment
- À ajouter: Jest + React Testing Library pour composants
- À ajouter: Tests unitaires pour services

### Limitations Office 365
- Authentification: client credentials flow (app-only)
- Besoin des permissions: Mail.Read, Calendars.Read
- Azure AD: créer App Registration + client secret

### Limitations Redmine
- API Token au lieu d'OAuth
- GET /issues.json avec filtres standard
- Status ID dépend de la config Redmine (custom)

### Limitations Uptime
- API variable selon le provider (Robot, BetterStack, etc.)
- Adapter `src/main/services/uptime.ts` à votre endpoint

## Prochains améliorations recommandées

- [ ] Auto-refresh configurable par source (intervalle custom)
- [ ] Système de notifications macOS natives
- [ ] Thème clair/sombre
- [ ] Sauvegarde des préférences utilisateur
- [ ] Tests unitaires + E2E
- [ ] Gestion des secrets via Keychain macOS
- [ ] Sync multi-appareil (optionnel)
- [ ] Plugin system (module loading dynamique)
