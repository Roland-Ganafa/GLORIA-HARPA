import { db } from './db'

export type StoreSettings = { name: string; domain: string; location: string; email: string; phone: string }
export type WhatsAppSettings = { number: string }
export type SocialSettings = { tiktok: string; instagram: string }
export type NotificationSettings = { smsEnabled: boolean; whatsappEnabled: boolean; notifyOn: string[] }
export type StockSettings = { defaultReorderLevel: number }

type SettingsMap = {
  store: StoreSettings
  whatsapp: WhatsAppSettings
  social: SocialSettings
  notifications: NotificationSettings
  stock: StockSettings
}

export const settingDefaults: SettingsMap = {
  store: { name: 'Gloria Harpa', domain: 'gloriaharpa.store', location: 'Kampala, Uganda', email: '', phone: '' },
  whatsapp: { number: '' },
  social: { tiktok: '', instagram: '' },
  notifications: {
    smsEnabled: true,
    whatsappEnabled: true,
    notifyOn: ['CONFIRMED', 'PACKED', 'ON_THE_WAY', 'DELIVERED', 'PAYMENT_CONFIRMED'],
  },
  stock: { defaultReorderLevel: 3 },
}

export async function getSetting<K extends keyof SettingsMap>(key: K): Promise<SettingsMap[K]> {
  const row = await db.setting.findUnique({ where: { key } })
  return { ...settingDefaults[key], ...((row?.value as object) ?? {}) } as SettingsMap[K]
}

export async function setSetting<K extends keyof SettingsMap>(key: K, value: SettingsMap[K]) {
  await db.setting.upsert({ where: { key }, create: { key, value }, update: { value } })
}

/** The one business WhatsApp number (digits only, e.g. 256772123456), or null if not set yet. */
export async function getWhatsAppNumber(): Promise<string | null> {
  const s = await getSetting('whatsapp')
  const raw = s.number || process.env.WHATSAPP_NUMBER || ''
  const digits = raw.replace(/\D/g, '')
  return digits.length >= 10 ? digits : null
}

export function appUrl(): string {
  return (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '')
}
