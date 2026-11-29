import crypto from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { AppError } from './errors'

const MAX_BYTES = 5 * 1024 * 1024

/** Checks the real file signature, not the extension or the browser-supplied type. */
function sniff(buf: Buffer): 'jpeg' | 'png' | 'webp' | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg'
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png'
  if (buf.length > 12 && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'webp'
  return null
}

export type StoredImage = { url: string; width: number; height: number }

/**
 * Validates, re-encodes (strips metadata, max 1600 px, WebP) and stores a product photo.
 * Uses Cloudinary when configured; otherwise local disk (development only).
 */
export async function storeProductImage(file: File): Promise<StoredImage> {
  if (file.size === 0) throw new AppError('EMPTY', 'That file is empty.')
  if (file.size > MAX_BYTES) throw new AppError('TOO_LARGE', 'Photos must be 5 MB or smaller.')
  const input = Buffer.from(await file.arrayBuffer())
  if (!sniff(input)) throw new AppError('BAD_TYPE', 'Upload a JPG, PNG or WebP photo.')

  const sharp = (await import('sharp')).default
  let out: { data: Buffer; info: { width: number; height: number } }
  try {
    out = await sharp(input, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true })
  } catch {
    throw new AppError('BAD_IMAGE', "We couldn't read that image.")
  }

  const id = crypto.randomBytes(12).toString('hex')
  const cloud = process.env.CLOUDINARY_CLOUD_NAME
  const key = process.env.CLOUDINARY_API_KEY
  const secret = process.env.CLOUDINARY_API_SECRET
  if (cloud && key && secret) {
    const timestamp = Math.floor(Date.now() / 1000)
    const folder = 'gloria-harpa/products'
    const toSign = `folder=${folder}&public_id=${id}&timestamp=${timestamp}`
    const signature = crypto.createHash('sha1').update(toSign + secret).digest('hex')
    const form = new FormData()
    form.append('file', new Blob([new Uint8Array(out.data)], { type: 'image/webp' }))
    form.append('api_key', key)
    form.append('timestamp', String(timestamp))
    form.append('folder', folder)
    form.append('public_id', id)
    form.append('signature', signature)
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: 'POST', body: form })
    if (!res.ok) throw new AppError('UPLOAD_FAILED', 'Image upload failed. Please try again.', 502)
    const json = (await res.json()) as { secure_url: string }
    return { url: json.secure_url, width: out.info.width, height: out.info.height }
  }

  if (process.env.NODE_ENV === 'production') {
    throw new AppError('STORAGE_NOT_CONFIGURED', 'Image storage is not configured (set the Cloudinary variables).', 503)
  }
  const dir = path.join(process.cwd(), 'public', 'uploads', 'products')
  await mkdir(dir, { recursive: true })
  await writeFile(path.join(dir, `${id}.webp`), out.data)
  return { url: `/uploads/products/${id}.webp`, width: out.info.width, height: out.info.height }
}
