import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync, execSync } from 'node:child_process'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const release = path.join(root, 'release')
await rm(release, { recursive: true, force: true })
await mkdir(release, { recursive: true })

const status = execSync('git status --porcelain', {
  cwd: root,
  encoding: 'utf8',
}).trim()

if (status) {
  throw new Error(`Git working tree must be clean before packaging:\n${status}`)
}

const zipPath = path.join(release, 'vue-vapor-ports-source.zip')
execFileSync(
  'git',
  ['archive', '--format=zip', `--output=${zipPath}`, 'HEAD'],
  { cwd: root, stdio: 'inherit' },
)

for (const workspace of [
  '@vue-vapor-ports/qrcode-vue',
  '@vue-vapor-ports/vue-qrcode-reader',
  '@vue-vapor-ports/vite-svg-loader',
]) {
  execSync(`npm pack -w ${workspace} --pack-destination "${release}"`, {
    cwd: root,
    stdio: 'inherit',
  })
}

await writeFile(
  path.join(release, 'README.txt'),
  [
    'Vue Vapor Ports release',
    '',
    'vue-vapor-ports-source.zip: full repository source (run npm install && npm test).',
    'vue-vapor-ports.bundle: complete git repository; clone with:',
    '  git clone vue-vapor-ports.bundle vue-vapor-ports',
    '*.tgz: built npm packages. Install with npm install ./<file>.tgz.',
    '',
    'The source zip contains exactly the files tracked by Git at HEAD.',
    'Build output, dependencies and generated test fixtures are not included.',
    'Run npm run package again after committing and building to refresh the tarballs.',
  ].join('\n'),
)

console.log(`release written to ${release}`)
