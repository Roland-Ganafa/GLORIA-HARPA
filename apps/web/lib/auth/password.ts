import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'

export const hashPassword = (pw: string) => bcrypt.hash(pw, 12)
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash)

/** Human-friendly access code for resellers, e.g. "K7QF-9MXD-2TPA". No ambiguous characters. */
export function generateAccessCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = crypto.randomBytes(12)
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length])
  return [chars.slice(0, 4), chars.slice(4, 8), chars.slice(8, 12)].map((c) => c.join('')).join('-')
}

/** Unguessable token for customer tracking links (192 bits). */
export function generateTrackingToken(): string {
  return crypto.randomBytes(24).toString('base64url')
}
