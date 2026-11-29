import type { StockReason } from '@prisma/client'
import { db } from './db'
import { AppError } from './errors'

/** Records a stock change and the resulting balance. Stock can never go below zero. */
export async function adjustStock(variantId: string, delta: number, reason: StockReason, userId: string, note?: string) {
  if (!Number.isInteger(delta) || delta === 0) throw new AppError('VALIDATION', 'Enter a whole number other than zero.')
  if (reason === 'SALE' || reason === 'CANCELLATION') throw new AppError('VALIDATION', 'Sales are recorded through orders.')
  return db.$transaction(async (tx) => {
    const res = await tx.productVariant.updateMany({
      where: { id: variantId, ...(delta < 0 ? { stockQty: { gte: -delta } } : {}) },
      data: { stockQty: { increment: delta } },
    })
    if (res.count === 0) throw new AppError('INSUFFICIENT_STOCK', "You can't remove more than what's in stock.")
    const v = await tx.productVariant.findUniqueOrThrow({ where: { id: variantId } })
    await tx.stockMovement.create({
      data: { variantId, delta, reason, balance: v.stockQty, note: note || null, userId },
    })
    return v
  })
}

/** Sets an exact count (after a stock take). Records the difference as an adjustment. */
export async function setStockCount(variantId: string, count: number, userId: string, note?: string) {
  if (!Number.isInteger(count) || count < 0) throw new AppError('VALIDATION', 'Stock must be zero or more.')
  return db.$transaction(async (tx) => {
    const v = await tx.productVariant.findUniqueOrThrow({ where: { id: variantId } })
    const delta = count - v.stockQty
    if (delta === 0) return v
    const updated = await tx.productVariant.update({ where: { id: variantId }, data: { stockQty: count } })
    await tx.stockMovement.create({
      data: { variantId, delta, reason: 'ADJUSTMENT', balance: count, note: note || 'Stock count', userId },
    })
    return updated
  })
}
