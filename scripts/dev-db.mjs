// Local PostgreSQL for development and tests (no install needed).
// Usage: node scripts/dev-db.mjs            -> starts on port 5433, data in .pgdata/
//        PGPORT=5434 PGDATA_DIR=.pgdata-test node scripts/dev-db.mjs
import EmbeddedPostgres from 'embedded-postgres'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const port = Number(process.env.PGPORT || 5433)
const dataDir = path.resolve(root, process.env.PGDATA_DIR || '.pgdata')
const dbName = process.env.PGDATABASE || 'gloria_harpa'

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: 'postgres',
  password: 'postgres',
  port,
  persistent: true,
  onLog: () => {},
})

const fresh = !existsSync(path.join(dataDir, 'PG_VERSION'))
if (fresh) await pg.initialise()
await pg.start()
try {
  await pg.createDatabase(dbName)
} catch {
  /* already exists */
}
console.log(`Postgres ready: postgresql://postgres:postgres@localhost:${port}/${dbName}`)

const stop = async () => {
  await pg.stop()
  process.exit(0)
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
setInterval(() => {}, 1 << 30)
