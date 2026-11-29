export const NAV = [
  { href: '/', label: 'Home', match: (p: string) => p === '/' },
  { href: '/quiz', label: 'My scent', match: (p: string) => p.startsWith('/quiz') },
  { href: '/shop', label: 'Shop', match: (p: string) => p.startsWith('/shop') || p.startsWith('/products') },
  { href: '/gifts', label: 'Gifts', match: (p: string) => p.startsWith('/gifts') },
  { href: '/bag', label: 'Bag', match: (p: string) => p.startsWith('/bag') || p.startsWith('/checkout') },
]
