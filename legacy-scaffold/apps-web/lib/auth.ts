import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export async function getUserByEmail(email: string) {
  return prisma.user.findFirst({
    where: { email },
    include: { merchant: true },
  })
}

export async function createUser(
  merchantId: string,
  email: string,
  password: string,
  name: string
) {
  const passwordHash = await hashPassword(password)

  return prisma.user.create({
    data: {
      merchantId,
      email,
      passwordHash,
      name,
      role: 'admin',
      isActive: true,
    },
    include: { merchant: true },
  })
}

export async function verifyUserPassword(
  email: string,
  password: string
) {
  const user = await getUserByEmail(email)

  if (!user) {
    return null
  }

  const isValid = await verifyPassword(password, user.passwordHash)

  if (!isValid) {
    return null
  }

  return user
}
