import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const revalidate = 300

/** Public, minimal data for the shareable quiz card (name + one line). */
export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  const p = await db.product.findFirst({
    where: { slug: params.slug, status: { in: ['LIVE', 'COMING_SOON'] } },
    select: { name: true, description: true, moodLine: true },
  })
  if (!p) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ name: p.name, line: p.description ?? p.moodLine ?? '' })
}
