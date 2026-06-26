import esbuild from 'esbuild'
import { spawn } from 'child_process'
import { fileURLToPath } from 'url'
import { dirname } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))

let electronProcess

const esbuildConfig = {
  entryPoints: ['src/main/index.ts'],
  bundle: true,
  platform: 'node',
  external: ['electron'],
  outfile: 'dist/main.js',
  format: 'esm',
  watch: {
    onRebuild(error) {
      if (error) {
        console.error('Build error:', error)
      } else {
        console.log('Main process rebuilt, restarting electron...')
        if (electronProcess) {
          electronProcess.kill()
        }
        startElectron()
      }
    },
  },
}

function startElectron() {
  electronProcess = spawn('electron', ['.'], {
    stdio: 'inherit',
    cwd: __dirname,
  })
}

esbuild.build(esbuildConfig).then(() => {
  console.log('Main process built, starting electron...')
  startElectron()
})
