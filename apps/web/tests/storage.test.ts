import crypto from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { storeProductImage } from '@/lib/storage'

const png = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: { r: 200, g: 150, b: 140 } } }).png().toBuffer()

const jpegWithExif = () =>
  sharp({ create: { width: 400, height: 300, channels: 3, background: { r: 90, g: 60, b: 50 } } })
    .jpeg()
    .withExif({ IFD0: { Make: 'TestCam', Artist: 'Someone' } })
    .toBuffer()

const file = (buf: Buffer | Uint8Array, name = 'photo.jpg', type = 'image/jpeg') => new File([new Uint8Array(buf)], name, { type })

let tmp: string

beforeEach(async () => {
  tmp = await mkdtemp(path.join(os.tmpdir(), 'gh-uploads-'))
  vi.spyOn(process, 'cwd').mockReturnValue(tmp)
  vi.stubEnv('CLOUDINARY_CLOUD_NAME', '')
  vi.stubEnv('CLOUDINARY_API_KEY', '')
  vi.stubEnv('CLOUDINARY_API_SECRET', '')
})

afterEach(async () => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  await rm(tmp, { recursive: true, force: true })
})

describe('product photo uploads', () => {
  it('re-encodes to WebP, caps the size at 1600 px and stores it locally in development', async () => {
    const stored = await storeProductImage(file(await png(3200, 2000), 'big.png', 'image/png'))
    expect(stored.url).toMatch(/^\/uploads\/products\/[0-9a-f]{24}\.webp$/)
    expect(stored).toMatchObject({ width: 1600, height: 1000 })
    const saved = await readFile(path.join(tmp, 'public', stored.url))
    const meta = await sharp(saved).metadata()
    expect(meta.format).toBe('webp')
    expect(meta.width).toBe(1600)
  })

  it('never enlarges small photos', async () => {
    const stored = await storeProductImage(file(await png(500, 700), 'small.png', 'image/png'))
    expect(stored).toMatchObject({ width: 500, height: 700 })
  })

  it('strips camera metadata', async () => {
    const input = await jpegWithExif()
    expect((await sharp(input).metadata()).exif).toBeDefined()
    const stored = await storeProductImage(file(input))
    const meta = await sharp(await readFile(path.join(tmp, 'public', stored.url))).metadata()
    expect(meta.exif).toBeUndefined()
  })

  it('judges the file by its contents, not its name or browser type', async () => {
    const fake = file(Buffer.from('<?php echo "hi"; ?>'), 'bottle.jpg', 'image/jpeg')
    await expect(storeProductImage(fake)).rejects.toMatchObject({ code: 'BAD_TYPE' })
    const gif = file(Buffer.from('GIF89a\x01\x00\x01\x00\x00\x00\x00;'), 'bottle.png', 'image/png')
    await expect(storeProductImage(gif)).rejects.toMatchObject({ code: 'BAD_TYPE' })
  })

  it('rejects a file that looks like a JPEG but is broken', async () => {
    const broken = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), crypto.randomBytes(2000)])
    await expect(storeProductImage(file(broken))).rejects.toMatchObject({ code: 'BAD_IMAGE' })
  })

  it('rejects empty and oversized files before reading them', async () => {
    await expect(storeProductImage(file(Buffer.alloc(0)))).rejects.toMatchObject({ code: 'EMPTY' })
    const big = Buffer.alloc(5 * 1024 * 1024 + 1)
    big.set([0xff, 0xd8, 0xff])
    await expect(storeProductImage(file(big))).rejects.toMatchObject({ code: 'TOO_LARGE' })
  })

  it('refuses local disk storage in production', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    await expect(storeProductImage(file(await png(100, 100), 'a.png', 'image/png'))).rejects.toMatchObject({
      code: 'STORAGE_NOT_CONFIGURED',
      status: 503,
    })
  })

  describe('with Cloudinary configured', () => {
    beforeEach(() => {
      vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'demo-cloud')
      vi.stubEnv('CLOUDINARY_API_KEY', 'key123')
      vi.stubEnv('CLOUDINARY_API_SECRET', 'shh-secret')
    })

    it('sends a signed upload of the re-encoded photo and returns the hosted URL', async () => {
      const fetchMock = vi.fn(async (_url: string, _init: RequestInit) =>
        new Response(JSON.stringify({ secure_url: 'https://res.cloudinary.com/demo-cloud/image/upload/x.webp' }), { status: 200 }),
      )
      vi.stubGlobal('fetch', fetchMock)

      const stored = await storeProductImage(file(await png(2000, 2000), 'a.png', 'image/png'))
      expect(stored).toEqual({ url: 'https://res.cloudinary.com/demo-cloud/image/upload/x.webp', width: 1600, height: 1600 })

      expect(fetchMock).toHaveBeenCalledOnce()
      const [url, init] = fetchMock.mock.calls[0]
      expect(url).toBe('https://api.cloudinary.com/v1_1/demo-cloud/image/upload')
      const form = init.body as FormData
      expect(form.get('api_key')).toBe('key123')
      expect(form.get('folder')).toBe('gloria-harpa/products')
      expect(form.get('api_secret')).toBeNull()
      const toSign = `folder=${form.get('folder')}&public_id=${form.get('public_id')}&timestamp=${form.get('timestamp')}`
      expect(form.get('signature')).toBe(crypto.createHash('sha1').update(toSign + 'shh-secret').digest('hex'))
      const sent = form.get('file') as Blob
      expect(sent.type).toBe('image/webp')
      expect((await sharp(Buffer.from(await sent.arrayBuffer())).metadata()).format).toBe('webp')
    })

    it('reports a failed upload instead of saving a broken photo', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 401 })))
      await expect(storeProductImage(file(await png(100, 100), 'a.png', 'image/png'))).rejects.toMatchObject({
        code: 'UPLOAD_FAILED',
        status: 502,
      })
    })
  })
})
