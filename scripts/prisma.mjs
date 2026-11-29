// Runs the Prisma CLI against the right database.
// DATABASE_URL comes from the environment, or from apps/web/.env.development.local.
// Destructive commands refuse to run against a non-local database unless ALLOW_REMOTE_DB=1.
import { spawnSync } from 'node:child_process'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const schema = path.join(root, 'packages/database/prisma/schema.prisma')
const args = process.argv.slice(2)

let url = process.env.DATABASE_URL
if (!url) {
  const envFile = path.join(root, 'apps/web/.env.development.local')
  if (existsSync(envFile)) {
    const m = readFileSync(envFile, 'utf8').match(/^DATABASE_URL\s*=\s*"?([^"\n]+)"?/m)
    if (m) url = m[1]
  }
}
if (!url && args[0] !== 'generate') {
  console.error('DATABASE_URL is not set (and apps/web/.env.development.local has none).')
  process.exit(1)
}

const destructive =
  (args[0] === 'migrate' && ['dev', 'reset'].includes(args[1])) || (args[0] === 'db' && args[1] === 'push')
const isLocal = url ? /@(localhost|127\.0\.0\.1)(:\d+)?\//.test(url) : true
if (destructive && !isLocal && process.env.ALLOW_REMOTE_DB !== '1') {
  console.error(`Refusing to run "prisma ${args.join(' ')}" against a remote database. Use "migrate deploy", or set ALLOW_REMOTE_DB=1.`)
  process.exit(1)
}

const quote = (a) => (/[\s"]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a)
const res = spawnSync('npx', ['prisma', ...args, '--schema', schema].map(quote), {
  stdio: 'inherit',
  shell: true,
  cwd: root,
  env: { ...process.env, ...(url ? { DATABASE_URL: url } : {}) },
})
process.exit(res.status ?? 1)
