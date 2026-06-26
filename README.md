# 🎛️ Command Center

Tableau de commande centralisé pour macOS — agrégateur de mails urgents, réunions, tickets Redmine et statut infrastructure.

## 🚀 Démarrage rapide

### 1. Installation des dépendances

```bash
npm install
```

### 2. Configuration

Créez un fichier `.env` à la racine du projet :

```bash
cp .env.example .env
```
![command](./command.png)
Zabbix
![zabbix](./zabbix.png)

Remplissez les variables d'environnement :

```env
# Office 365
OFFICE365_CLIENT_ID=your_client_id
OFFICE365_CLIENT_SECRET=your_client_secret
OFFICE365_TENANT_ID=your_tenant_id
OFFICE365_USER_EMAIL=your_email@example.com

# Redmine
REDMINE_BASE_URL=https://redmine.example.com
REDMINE_API_KEY=your_api_key

# Uptime/Infrastructure
UPTIME_API_URL=https://uptime.example.com/api
UPTIME_API_KEY=your_api_key

#zabbix 
ZABBIX_URL=https://zabbix.example.com
ZABBIX_API_TOKEN=zabbix_token

# =sync settings en minutes 
SYNC_MAIL=10
SYNC_REDMINE=2
SYNC_UPTIME=1
SYNC_ZABBIX=1
```
### 3. Lancer l'application en développement

```bash
npm run dev
```

Cela lancera Vite pour le frontend (http://localhost:3000) et Electron pour l'app desktop avec hot reload.

## 🔧 Configuration des APIs

### Office 365

1. Allez à [Azure Portal](https://portal.azure.com)
2. Créez une **App Registration**
3. Générez un client secret
4. Donnez les permissions : `Mail.Read`, `Calendars.Read`
5. Utilisez le `client_id`, `client_secret` et `tenant_id`

### Redmine

1. Allez dans les paramètres de votre compte Redmine
2. Copier la **clé API**

### Uptime Monitoring

Configuration dépend de votre provider (Uptime Robot, Better Stack, etc.). Adaptez le service `src/main/services/uptime.ts` selon votre API.

## 📁 Structure du projet

```
command-center/
├── src/
│   ├── main/
│   │   ├── index.ts              # Electron main process
│   │   ├── preload.ts            # IPC context bridge
│   │   ├── ipc-handlers.ts       # IPC event handlers
│   │   └── services/
│   │       ├── config.ts         # Gestion des tokens
│   │       ├── cache.ts          # Cache SQLite
│   │       ├── office365.ts      # Office 365 API
│   │       ├── redmine.ts        # Redmine API
│   │       └── uptime.ts         # Uptime API
│   ├── renderer/
│   │   ├── index.html            # Point d'entrée HTML
│   │   ├── App.tsx               # Composant racine
│   │   ├── store.ts              # Zustand store
│   │   └── components/
│   │       ├── Header.tsx
│   │       ├── EmailWidget.tsx
│   │       ├── MeetingsWidget.tsx
│   │       ├── RedmineWidget.tsx
│   │       └── UptimeWidget.tsx
│   └── types/
│       └── index.ts              # Types TypeScript
├── .env.example                  # Variables d'environnement exemple
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
└── esbuild-dev.mjs
```

## 🔄 Mise à jour des données

### À la demande

Cliquez sur le bouton **"Tout actualiser"** en haut à droite pour rafraîchir toutes les données immédiatement.

Chaque widget a aussi un bouton 🔄 pour actualiser individuellement.

### Auto-refresh (configurable)

À implémenter : chaque source peut avoir un interval d'auto-refresh dans le store Zustand.

## 🛠️ Build et distribution

```bash
# Build pour production
npm run build

# Créer un DMG pour distribution
npm run dist
```

L'application sera générée dans le dossier `out/`.

## 🎨 Personnalisation

### Ajouter un nouveau widget

1. Créez un composant React dans `src/renderer/components/`
2. Connectez-le à la store Zustand
3. Ajoutez-le à `src/renderer/App.tsx` dans le grid

### Ajouter une nouvelle source de données

1. Créez un nouveau service dans `src/main/services/`
2. Définissez les types dans `src/types/`
3. Ajoutez les IPC handlers dans `src/main/ipc-handlers.ts`
4. Exposez dans le preload script `src/main/preload.ts`
5. Utilisez dans la store et les composants

## 📋 TODO

- [ ] Auto-refresh configurable par source
- [ ] Historique des changements
- [ ] Notifications système pour alertes critiques
- [ ] Thème clair/sombre configurable
- [ ] Export des données
- [ ] Intégration avec plus de services (Slack, GitHub, etc.)
- [ ] Raccourcis clavier
- [ ] Synchronisation multi-appareil

## 📝 License

MIT
