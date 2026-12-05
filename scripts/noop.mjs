import { mkdir } from 'node:fs/promises'

await mkdir(new URL('../release', import.meta.url), { recursive: true })
console.log('no build step required')
