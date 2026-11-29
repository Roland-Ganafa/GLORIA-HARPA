import type {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductStatus,
  QuizBudget,
  QuizOccasion,
  SalesChannel,
  ScentFamily,
  Strength,
} from '@prisma/client'

export const familyLabel: Record<ScentFamily, string> = {
  SWEET: 'Sweet',
  FRESH: 'Fresh',
  FLORAL: 'Floral',
  WARM_SPICY: 'Warm & spicy',
}

export const strengthLabel: Record<Strength, string> = { SOFT: 'Soft', BALANCED: 'Balanced', BOLD: 'Bold' }
export const strengthLevel: Record<Strength, number> = { SOFT: 1, BALANCED: 2, BOLD: 3 }

export const occasionLabel: Record<QuizOccasion, string> = {
  WORK: 'Work',
  EVERYDAY: 'Every day',
  DATE_NIGHT: 'Date night',
  GIFT: 'A gift',
}

export const budgetLabel: Record<QuizBudget, string> = {
  UNDER_50K: 'Under UGX 50,000',
  FROM_70K_TO_90K: 'UGX 70,000–90,000',
  FROM_120K: 'UGX 120,000 and above',
}

export const orderStatusLabel: Record<OrderStatus, string> = {
  PENDING: 'Received',
  CONFIRMED: 'Confirmed',
  PACKED: 'Packed',
  ON_THE_WAY: 'On the way',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
}

export const paymentMethodLabel: Record<PaymentMethod, string> = {
  MTN_MOMO: 'MTN MoMo',
  AIRTEL_MONEY: 'Airtel Money',
  CASH_ON_DELIVERY: 'Cash on delivery',
  CARD: 'Card',
}

export const paymentStatusLabel: Record<PaymentStatus, string> = {
  UNPAID: 'Not paid yet',
  PENDING: 'Waiting for payment',
  PAID: 'Paid',
  FAILED: 'Payment failed',
  REFUNDED: 'Refunded',
}

export const channelLabel: Record<SalesChannel, string> = {
  WEBSITE: 'Website',
  WHATSAPP: 'WhatsApp',
  YO_PLUG: 'Yo Plug',
}

export const productStatusLabel: Record<ProductStatus, string> = {
  DRAFT: 'Draft',
  COMING_SOON: 'Coming soon',
  LIVE: 'Live',
}
