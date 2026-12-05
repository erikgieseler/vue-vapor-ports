import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export default async function globalSetup() {
  execFileSync(process.execPath, [fileURLToPath(new URL('../scripts/generate-fixtures.mjs', import.meta.url))], { stdio: 'inherit' })
}
