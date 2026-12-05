import { cp, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const name = process.argv[2]
if (!name) throw new Error('package name required')
const packageRoot = path.join(root, 'packages', name)
await mkdir(path.join(packageRoot, 'dist'), { recursive: true })
await cp(
  path.join(packageRoot, 'types'),
  path.join(packageRoot, 'dist'),
  { recursive: true, force: true },
)
console.log(`types copied for ${name}`)
