import esbuild from 'esbuild'
import { spawn } from 'child_process'
import { fileURLToPath } from 'url'
import { dirname } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const VITE_URL = 'http://localhost:3000'

let electronProcess

async function waitForVite(url, timeout = 30000) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    try {
      const res = await fetch(url)
      if (res.ok || res.status < 500) return
    } catch {
      // not ready yet
    }
    await new Promise((r) => setTimeout(r, 300))
  }
  throw new Error(`Vite did not start at ${url} within ${timeout}ms`)
}

function startElectron() {
  console.log('Starting Electron...')
  electronProcess = spawn('electron', ['.'], {
    stdio: 'inherit',
    cwd: __dirname,
    env: { ...process.env, NODE_ENV: 'development' },
  })
  electronProcess.on('exit', () => process.exit(0))
}

async function main() {
  console.log('Building main process...')

  await esbuild.build({
    entryPoints: ['src/main/preload.ts'],
    bundle: true,
    platform: 'node',
    external: ['electron'],
    outfile: 'dist/preload.js',
    format: 'cjs',
  })

  const ctx = await esbuild.context({
    entryPoints: ['src/main/index.ts'],
    bundle: true,
    platform: 'node',
    external: ['electron', 'better-sqlite3'],
    outfile: 'dist/main.js',
    format: 'cjs',
  })

  await ctx.rebuild()
  console.log('Main process built — waiting for Vite...')

  await waitForVite(VITE_URL)
  console.log('Vite ready.')

  startElectron()
  await ctx.watch()
}

main().catch(console.error)
