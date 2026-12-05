import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const vite = path.join(root, 'node_modules/vite/bin/vite.js')

const builds = [
  ['tests/apps/qrcode-parity', ['build', '--outDir', 'dist']],
  ['tests/apps/reader-parity', ['build', '--outDir', 'dist']],
  ['tests/apps/svg-parity', ['build', '--config', 'vite.ref.config.js']],
  ['tests/apps/svg-parity', ['build', '--config', 'vite.cand.config.js']],
]

for (const [cwd, args] of builds) {
  const result = spawnSync(process.execPath, [vite, ...args], {
    cwd: path.join(root, cwd),
    stdio: 'inherit',
  })
  if (result.status !== 0) process.exit(result.status ?? 1)
}
