import { db } from '../db'
import { appUrl, getSetting } from '../settings'
import { buildYoPlugProduct, yoPlugIssues, type YoPlugProduct } from './contract'

/**
 * Transport to the Yo Plug merchant API. No specification, SDK or credentials have been
 * provided, so no client exists yet and nothing is ever sent. When the spec arrives,
 * implement this interface and return it from getYoPlugClient().
 */
export interface YoPlugClient {
  upsertProducts(products: YoPlugProduct[]): Promise<{ accepted: string[]; rejected: { externalId: string; reason: string }[] }>
}

export function getYoPlugClient(): YoPlugClient | null {
  return null
}

export function yoPlugMissingRequirements(): string[] {
  return [
    'Yo Plug merchant API specification (endpoints, field mapping, rate limits)',
    'Merchant account / API credentials for Gloria Harpa',
    'Webhook or polling details for stock updates and Yo Plug-originated orders',
  ]
}

/**
 * Prepares every Yo Plug-listed product, records what needs attention, and — only if a real
 * client exists — sends the catalogue. Never reports a sync that did not happen.
 */
export async function runYoPlugSync() {
  const [products, store] = await Promise.all([
    db.product.findMany({
      where: { yoPlugListed: true },
      include: { collection: true, images: true, variants: true },
    }),
    getSetting('store'),
  ])
  const base = appUrl()
  const ready: YoPlugProduct[] = []
  let attention = 0

  for (const p of products) {
    const issues = yoPlugIssues(p)
    const blocking = issues.filter((i) => i === 'Product is a draft' || i === 'No active sizes' || i === 'A size has no price')
    if (!blocking.length) ready.push(buildYoPlugProduct(p, base, store.location))
    if (issues.length) attention++
    await db.product.update({
      where: { id: p.id },
      data: { yoPlugIssues: issues, yoPlugState: issues.length ? 'NEEDS_ATTENTION' : 'READY' },
    })
  }

  const client = getYoPlugClient()
  const now = new Date()
  if (!client) {
    const message = `Not connected — nothing was sent. ${ready.length} product(s) prepared, ${attention} need attention.`
    await db.$transaction([
      db.integrationState.upsert({
        where: { provider: 'yoplug' },
        create: { provider: 'yoplug', status: 'NOT_CONFIGURED', lastAttemptAt: now, message },
        update: { status: 'NOT_CONFIGURED', lastAttemptAt: now, message },
      }),
      db.integrationLog.create({
        data: { provider: 'yoplug', action: 'sync.dry_run', success: false, message, details: { prepared: ready.length, attention } },
      }),
    ])
    return { sent: false, prepared: ready.length, attention, message }
  }

  try {
    const result = await client.upsertProducts(ready)
    await db.$transaction([
      ...result.accepted.map((id) =>
        db.product.update({ where: { id }, data: { yoPlugState: 'SYNCED', yoPlugSyncedAt: now } }),
      ),
      ...result.rejected.map((r) =>
        db.product.update({ where: { id: r.externalId }, data: { yoPlugState: 'ERROR', yoPlugIssues: { push: r.reason } } }),
      ),
      db.integrationState.upsert({
        where: { provider: 'yoplug' },
        create: { provider: 'yoplug', status: 'CONNECTED', lastAttemptAt: now, lastSuccessAt: now },
        update: { status: 'CONNECTED', lastAttemptAt: now, lastSuccessAt: now, message: null },
      }),
      db.integrationLog.create({
        data: {
          provider: 'yoplug',
          action: 'sync',
          success: result.rejected.length === 0,
          message: `${result.accepted.length} synced, ${result.rejected.length} rejected`,
        },
      }),
    ])
    return { sent: true, prepared: ready.length, attention, message: 'Synced' }
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    await db.integrationState.update({ where: { provider: 'yoplug' }, data: { status: 'ERROR', lastAttemptAt: now, message } })
    await db.integrationLog.create({ data: { provider: 'yoplug', action: 'sync', success: false, message } })
    return { sent: false, prepared: ready.length, attention, message }
  }
}
