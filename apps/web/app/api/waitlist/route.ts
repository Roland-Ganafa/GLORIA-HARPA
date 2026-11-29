import { NextResponse } from 'next/server'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { normalizeUgPhone } from '@/lib/phone'
import { notifyWaitlist } from '@/lib/notifications/service'
import { rateLimit } from '@/lib/rate-limit'
import { clientIpFrom, jsonError } from '@/lib/http'

const schema = z.object({
  name: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(20).optional(),
  email: z.string().trim().max(120).optional(),
  interest: z.string().trim().max(60).optional(),
  marketingOptIn: z.boolean().optional(),
  website: z.string().max(0).optional(), // honeypot: must stay empty
})

export async function POST(req: Request) {
  const limited = rateLimit(`waitlist:${clientIpFrom(req)}`, 8, 10 * 60 * 1000)
  if (!limited.ok) return jsonError('RATE_LIMITED', 'Too many tries. Please wait a few minutes.', 429)

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return jsonError('VALIDATION', 'Please check your details.', 422)
  const d = parsed.data

  const phone = d.phone ? normalizeUgPhone(d.phone) : null
  if (d.phone && !phone) return jsonError('INVALID_PHONE', 'Enter a Ugandan mobile number, e.g. 0772 123 456.', 422)
  const email = d.email ? d.email.toLowerCase() : null
  if (email && !z.string().email().safeParse(email).success) return jsonError('INVALID_EMAIL', 'Enter a valid email address.', 422)
  if (!phone && !email) return jsonError('CONTACT_REQUIRED', 'Add a phone number or an email so we can reach you.', 422)

  try {
    const existing = await db.waitlistEntry.findFirst({
      where: { OR: [...(phone ? [{ phone }] : []), ...(email ? [{ email }] : [])] },
    })
    if (!existing) {
      await db.waitlistEntry.create({
        data: {
          name: d.name || null,
          phone,
          email,
          interest: d.interest || null,
          marketingOptIn: d.marketingOptIn === true,
          source: 'website',
        },
      })
      await notifyWaitlist(phone ?? email!, phone ? 'SMS' : 'EMAIL')
    }
  } catch (e) {
    if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002')) throw e
  }
  // Same answer whether or not they were already on the list (no account enumeration).
  return NextResponse.json({ ok: true })
}
