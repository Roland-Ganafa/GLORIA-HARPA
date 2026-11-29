import { ImageResponse } from 'next/og'

export const runtime = 'edge'

const serif = fetch(new URL('../../../../fonts/cormorant-garamond-latin-700-normal.woff', import.meta.url)).then((r) => r.arrayBuffer())
const sans = fetch(new URL('../../../../fonts/dm-sans-latin-500-normal.woff', import.meta.url)).then((r) => r.arrayBuffer())

/** Shareable "Your match" card (1080×1350) for WhatsApp status, TikTok and Instagram. */
export async function GET(req: Request, { params }: { params: { slug: string } }) {
  if (!/^[a-z0-9-]{1,80}$/.test(params.slug)) return new Response('Not found', { status: 404 })
  const res = await fetch(new URL(`/api/share/${params.slug}`, req.url))
  if (!res.ok) return new Response('Not found', { status: 404 })
  const p = (await res.json()) as { name: string; line: string }

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#F4C6CC', color: '#3B2418', padding: 80, fontFamily: 'DM Sans' }}>
        <div style={{ display: 'flex', fontFamily: 'Cormorant', fontSize: 40, letterSpacing: 14, color: '#8A6424' }}>GLORIA HARPA</div>
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', transform: 'rotate(-6deg)' }}>
            <div style={{ width: 90, height: 60, background: '#3B2418', borderRadius: 10 }} />
            <div
              style={{
                width: 300,
                height: 380,
                marginTop: -4,
                background: '#FFFAF5',
                border: '8px solid #3B2418',
                borderRadius: 44,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'Cormorant',
                fontSize: 110,
                color: '#8A6424',
              }}
            >
              GH
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignSelf: 'flex-start', background: '#3B2418', color: '#FBF4EC', borderRadius: 999, padding: '10px 26px', fontSize: 26, letterSpacing: 4 }}>
          MY MATCH
        </div>
        <div style={{ display: 'flex', fontFamily: 'Cormorant', fontSize: 104, marginTop: 24, lineHeight: 1 }}>{`I'm a ${p.name} girl`}</div>
        {p.line ? <div style={{ display: 'flex', fontSize: 36, marginTop: 22, lineHeight: 1.35 }}>{p.line}</div> : null}
        <div style={{ display: 'flex', fontSize: 30, marginTop: 36 }}>Find yours at gloriaharpa.store</div>
      </div>
    ),
    {
      width: 1080,
      height: 1350,
      fonts: [
        { name: 'Cormorant', data: await serif, weight: 700, style: 'normal' },
        { name: 'DM Sans', data: await sans, weight: 500, style: 'normal' },
      ],
      headers: { 'Cache-Control': 'public, max-age=3600' },
    },
  )
}
