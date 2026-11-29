import type { NotificationChannel, NotificationStatus } from '@prisma/client'
import { db } from '../db'
import { ugx, firstName } from '../format'
import { appUrl, getSetting } from '../settings'

export type OrderTemplate =
  | 'ORDER_RECEIVED'
  | 'ORDER_CONFIRMED'
  | 'PAYMENT_CONFIRMED'
  | 'ORDER_PACKED'
  | 'ORDER_ON_THE_WAY'
  | 'ORDER_DELIVERED'
  | 'ORDER_CANCELLED'
  | 'DELIVERY_FEE_SET'

/** Maps an order status change to the template sent to the customer. */
export const statusTemplate: Record<string, OrderTemplate | undefined> = {
  CONFIRMED: 'ORDER_CONFIRMED',
  PACKED: 'ORDER_PACKED',
  ON_THE_WAY: 'ORDER_ON_THE_WAY',
  DELIVERED: 'ORDER_DELIVERED',
  CANCELLED: 'ORDER_CANCELLED',
}

const settingKeyFor: Record<OrderTemplate, string> = {
  ORDER_RECEIVED: 'RECEIVED',
  ORDER_CONFIRMED: 'CONFIRMED',
  PAYMENT_CONFIRMED: 'PAYMENT_CONFIRMED',
  ORDER_PACKED: 'PACKED',
  ORDER_ON_THE_WAY: 'ON_THE_WAY',
  ORDER_DELIVERED: 'DELIVERED',
  ORDER_CANCELLED: 'CANCELLED',
  DELIVERY_FEE_SET: 'RECEIVED',
}

type OrderForMessage = {
  reference: string
  customerName: string
  trackingToken: string
  totalUgx: number
  deliveryFeePending: boolean
  riderName: string | null
}

export function trackingUrl(token: string) {
  return `${appUrl()}/track/${token}`
}

export function orderMessage(t: OrderTemplate, o: OrderForMessage): string {
  const hi = `Hi ${firstName(o.customerName)}!`
  const link = trackingUrl(o.trackingToken)
  switch (t) {
    case 'ORDER_RECEIVED':
      return o.deliveryFeePending
        ? `${hi} We got your Gloria Harpa order ${o.reference}. We'll confirm the courier fee on WhatsApp before you pay. Track it here: ${link}`
        : `${hi} We got your Gloria Harpa order ${o.reference} (${ugx(o.totalUgx)}). Track it here: ${link}`
    case 'ORDER_CONFIRMED':
      return `${hi} Your Gloria Harpa order ${o.reference} is confirmed. Track it here: ${link}`
    case 'PAYMENT_CONFIRMED':
      return `${hi} Payment received for order ${o.reference}. Thank you! Track it here: ${link}`
    case 'ORDER_PACKED':
      return `${hi} Your order ${o.reference} is packed and sealed. ${link}`
    case 'ORDER_ON_THE_WAY':
      return `${hi} Your scent is on the way${o.riderName ? ` with ${o.riderName}` : ''}. Order ${o.reference}: ${link}`
    case 'ORDER_DELIVERED':
      return `${hi} Order ${o.reference} has been delivered. Enjoy smelling like a million!`
    case 'ORDER_CANCELLED':
      return `${hi} Order ${o.reference} has been cancelled. Questions? Reply on WhatsApp.`
    case 'DELIVERY_FEE_SET':
      return `${hi} Your courier fee for order ${o.reference} is confirmed. New total: ${ugx(o.totalUgx)}. ${link}`
  }
}

export type SendResult = { status: NotificationStatus; provider: string | null; providerRef?: string; error?: string }

/** A messaging provider (SMS gateway, WhatsApp Business API). Must return SENT only when the provider accepted it. */
export interface MessageProvider {
  readonly name: string
  send(to: string, body: string): Promise<SendResult>
}

const logProvider: MessageProvider = {
  name: 'log',
  async send(to, body) {
    console.info(`[notification:log] to ${to}: ${body}`)
    return { status: 'LOGGED', provider: 'log' }
  },
}

/** Returns null when no provider is configured for the channel (the message is recorded, not sent). */
export function getMessageProvider(channel: NotificationChannel): MessageProvider | null {
  const specific =
    channel === 'SMS' ? process.env.SMS_PROVIDER : channel === 'WHATSAPP' ? process.env.WHATSAPP_PROVIDER : undefined
  const name = (specific || process.env.NOTIFY_PROVIDER || '').toLowerCase()
  if (name === 'log' && process.env.NODE_ENV !== 'production') return logProvider
  // Real providers (e.g. Africa's Talking SMS, Meta WhatsApp Cloud API) plug in here once accounts exist.
  return null
}

async function deliver(
  channel: NotificationChannel,
  template: string,
  recipient: string,
  body: string,
  orderId: string | null,
) {
  const provider = getMessageProvider(channel)
  const n = await db.notification.create({
    data: { orderId, channel, template, recipient, body, status: provider ? 'QUEUED' : 'NOT_CONFIGURED' },
  })
  if (!provider) return n
  try {
    const r = await provider.send(recipient, body)
    return db.notification.update({
      where: { id: n.id },
      data: {
        status: r.status,
        provider: r.provider,
        providerRef: r.providerRef,
        error: r.error,
        sentAt: r.status === 'SENT' ? new Date() : null,
      },
    })
  } catch (e) {
    return db.notification.update({
      where: { id: n.id },
      data: { status: 'FAILED', provider: provider.name, error: e instanceof Error ? e.message : String(e) },
    })
  }
}

/** Records (and, where a provider is connected, sends) the customer update for an order. Never throws. */
export async function notifyOrder(orderId: string, template: OrderTemplate) {
  try {
    const [order, settings] = await Promise.all([db.order.findUnique({ where: { id: orderId } }), getSetting('notifications')])
    if (!order) return
    if (template !== 'ORDER_RECEIVED' && !settings.notifyOn.includes(settingKeyFor[template])) return
    const body = orderMessage(template, order)
    if (settings.smsEnabled) await deliver('SMS', template, order.customerPhone, body, order.id)
    if (settings.whatsappEnabled) await deliver('WHATSAPP', template, order.customerPhone, body, order.id)
  } catch (e) {
    console.error('notifyOrder failed', e)
  }
}

export async function notifyWaitlist(recipient: string, channel: NotificationChannel) {
  try {
    await deliver(
      channel,
      'WAITLIST_CONFIRMED',
      recipient,
      "You're on the Gloria Harpa waitlist. We'll let you know the moment we launch.",
      null,
    )
  } catch (e) {
    console.error('notifyWaitlist failed', e)
  }
}
