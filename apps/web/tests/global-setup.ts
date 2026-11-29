import EmbeddedPostgres from 'embedded-postgres'
import { execSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import path from 'node:path'

// A throwaway PostgreSQL (port 5434) migrated from the real migrations. Never touches dev or production data.
const root = path.resolve(__dirname, '../../..')
const dataDir = path.join(root, '.pgdata-test')
let pg: EmbeddedPostgres | null = null

export async function setup() {
  rmSync(dataDir, { recursive: true, force: true })
  pg = new EmbeddedPostgres({ databaseDir: dataDir, user: 'postgres', password: 'postgres', port: 5434, persistent: false, onLog: () => {} })
  await pg.initialise()
  await pg.start()
  await pg.createDatabase('gloria_harpa_test')
  const schema = path.join(root, 'packages/database/prisma/schema.prisma')
  execSync(`npx prisma migrate deploy --schema "${schema}"`, {
    cwd: root,
    stdio: 'pipe',
    env: { ...process.env, DATABASE_URL: 'postgresql://postgres:postgres@localhost:5434/gloria_harpa_test' },
  })
}

export async function teardown() {
  await pg?.stop()
  rmSync(dataDir, { recursive: true, force: true })
}
