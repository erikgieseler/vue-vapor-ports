import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const self = 'scripts/check-release.mjs'
const binaryExtensions = /\.(png|jpe?g|gif|ico|wasm|zip|tgz|gz|woff2?|ttf|otf|pdf|y4m|mp4|webm)$/i
const forbiddenFiles = /(^\.env($|\.)|\.(pem|key|p12|pfx|jks)$|^id_(rsa|ed25519)$)/i

const forbiddenTerms = (process.env.FORBIDDEN_TERMS || '')
  .split(',')
  .map((term) => term.trim())
  .filter(Boolean)

const contentRules = [
  {
    name: 'private key block',
    pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  },
  {
    name: 'GitHub token',
    pattern: /\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/,
  },
  {
    name: 'npm token',
    pattern: /\bnpm_[A-Za-z0-9]{20,}\b/,
  },
  {
    name: 'AWS access key',
    pattern: /\bAKIA[0-9A-Z]{16}\b/,
  },
  {
    name: 'API key',
    pattern: /\bsk-[A-Za-z0-9_-]{20,}\b/,
  },
  {
    name: 'bearer token',
    pattern: /\bBearer\s+[A-Za-z0-9._~+/-]{20,}=*/,
  },
  {
    name: 'absolute Windows user path',
    pattern: /[A-Za-z]:\\{1,2}(Users|Documents and Settings)\\/i,
  },
  {
    name: 'absolute Unix home path',
    pattern: /\/(Users|home)\/[^/\s]+\//,
  },
  {
    name: 'UNC path',
    pattern: /\\\\[A-Za-z0-9._-]+\\/,
  },
  {
    name: 'email address',
    pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,
  },
]

const files = execSync('git ls-files -z', {
  cwd: root,
  encoding: 'utf8',
})
  .split('\0')
  .filter(Boolean)

if (files.length === 0) {
  throw new Error('git ls-files returned no files; run from the repository checkout')
}

const issues = []

for (const file of files) {
  if (forbiddenFiles.test(path.basename(file))) {
    issues.push({ file, line: 1, rule: 'forbidden file type' })
  }

  if (file === self || binaryExtensions.test(file)) {
    continue
  }

  const content = readFileSync(path.join(root, file))
  if (content.includes(0)) {
    continue
  }

  const text = content.toString('utf8')
  const lines = text.split(/\r?\n/)

  for (const rule of contentRules) {
    const match = rule.pattern.exec(text)
    if (!match) continue
    const line = text.slice(0, match.index).split(/\r?\n/).length
    issues.push({ file, line, rule: rule.name })
  }

  for (const term of forbiddenTerms) {
    const index = text.toLowerCase().indexOf(term.toLowerCase())
    if (index === -1) continue
    const line = text.slice(0, index).split(/\r?\n/).length
    issues.push({ file, line, rule: 'forbidden term' })
  }
}

if (issues.length > 0) {
  console.error('Release safety check failed:')
  for (const issue of issues) {
    console.error(`- ${issue.file}:${issue.line} [${issue.rule}]`)
  }
  process.exit(1)
}

console.log(
  `Release safety check passed for ${files.length} tracked files` +
    (forbiddenTerms.length > 0
      ? ` and ${forbiddenTerms.length} forbidden term(s)`
      : ''),
)
