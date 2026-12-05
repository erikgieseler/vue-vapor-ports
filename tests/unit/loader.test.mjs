import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import refLoader from 'vite-svg-loader'
import candLoader from '../../packages/vite-svg-loader/index.mjs'

const require = createRequire(import.meta.url)
const candCjs = require('../../packages/vite-svg-loader/index.cjs')
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const fixture = path.join(root, 'tests/apps/svg-parity/src/assets/simple.svg')
const skipFixture = path.join(root, 'tests/apps/svg-parity/src/assets/skip.svg')

const load = async (loader, id) => loader.load.call({ warn() {} }, id)

test('CJS and ESM plugin entry points expose the same function', () => {
  assert.equal(typeof refLoader, 'function')
  assert.equal(typeof candLoader, 'function')
  assert.equal(typeof candCjs, 'function')
  assert.equal(candCjs.default, candCjs)
})

test('?raw is byte-identical to the reference', async () => {
  const id = `${fixture}?raw`
  assert.equal(await load(candLoader(), id), await load(refLoader(), id))
})

test('defaultImport raw is byte-identical to the reference', async () => {
  const id = fixture
  const ref = refLoader({ defaultImport: 'raw' })
  const cand = candLoader({ defaultImport: 'raw' })
  assert.equal(await load(cand, id), await load(ref, id))
})

test('?url and defaultImport url delegate to Vite', async () => {
  for (const options of [{}, { defaultImport: 'url' }]) {
    const ref = refLoader(options)
    const cand = candLoader(options)
    assert.equal(await load(cand, `${fixture}?url`), await load(ref, `${fixture}?url`))
    if (options.defaultImport) {
      assert.equal(await load(cand, fixture), await load(ref, fixture))
    }
  }
})

test('?component compiles to a component in both implementations', async () => {
  const id = `${fixture}?component`
  const refCode = await load(refLoader(), id)
  const candCode = await load(candLoader(), id)
  assert.match(refCode, /export default \{ render: render \}/)
  assert.match(candCode, /__vapor: true/)
  assert.match(candCode, /export default/)
  assert.match(candCode, /<svg/)
})

test('?skipsvgo keeps the original id in both implementations', async () => {
  const id = `${skipFixture}?skipsvgo`
  const refCode = await load(refLoader(), id)
  const candCode = await load(candLoader(), id)
  assert.match(refCode, /skip-root/)
  assert.match(candCode, /skip-root/)
})

test('svgoConfig is forwarded to SVGO', async () => {
  const id = `${fixture}?component`
  const svgoConfig = {
    plugins: [
      { name: 'preset-default' },
      { name: 'removeAttrs', params: { attrs: '(width|height)' } },
    ],
  }
  const refCode = await load(refLoader({ svgoConfig }), id)
  const candCode = await load(candLoader({ svgoConfig }), id)
  assert.doesNotMatch(refCode, /width=/)
  assert.doesNotMatch(candCode, /width=/)
})

test('missing files fall back without throwing', async () => {
  const id = `${fixture}.missing.svg?component`
  assert.equal(await load(candLoader(), id), undefined)
  assert.equal(await load(refLoader(), id), undefined)
})

test('unknown queries are ignored like the reference', async () => {
  const id = `${fixture}?unknown`
  assert.equal(await load(candLoader(), id), undefined)
  assert.equal(await load(refLoader(), id), undefined)
})
