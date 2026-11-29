// Thin mocha line icons (1.6 px stroke, currentColor). Decorative by default.
import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement> & { size?: number }

function Base({ size = 22, children, ...rest }: P & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  )
}

export const IconHome = (p: P) => (
  <Base {...p}><path d="M3.5 10.5 12 4l8.5 6.5" /><path d="M5.5 9.5V20h13V9.5" /><path d="M10 20v-5h4v5" /></Base>
)
export const IconSparkle = (p: P) => (
  <Base {...p}><path d="M12 3.5 13.8 9 19.5 10.8 13.8 12.6 12 18.5 10.2 12.6 4.5 10.8 10.2 9Z" /><path d="M18.5 16.5 19.2 18.3 21 19l-1.8.7-.7 1.8-.7-1.8L16 19l1.8-.7Z" /></Base>
)
export const IconGrid = (p: P) => (
  <Base {...p}><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></Base>
)
export const IconGift = (p: P) => (
  <Base {...p}><rect x="3.5" y="8.5" width="17" height="4" rx="1" /><path d="M5 12.5V20h14v-7.5" /><path d="M12 8.5V20" /><path d="M12 8.5c-1.5-3-5-3.5-5-1.2 0 1.2 2 1.2 5 1.2Zm0 0c1.5-3 5-3.5 5-1.2 0 1.2-2 1.2-5 1.2Z" /></Base>
)
export const IconBag = (p: P) => (
  <Base {...p}><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 10V7a3 3 0 0 1 6 0v3" /></Base>
)
export const IconMenu = (p: P) => (
  <Base {...p}><path d="M4 7h16M4 12h16M4 17h10" /></Base>
)
export const IconClose = (p: P) => (
  <Base {...p}><path d="M6 6l12 12M18 6 6 18" /></Base>
)
export const IconChevronLeft = (p: P) => <Base {...p}><path d="M15 5l-7 7 7 7" /></Base>
export const IconChevronRight = (p: P) => <Base {...p}><path d="M9 5l7 7-7 7" /></Base>
export const IconArrowRight = (p: P) => <Base {...p}><path d="M5 12h14M13 6l6 6-6 6" /></Base>
export const IconShield = (p: P) => (
  <Base {...p}><path d="M12 3.5 19 6v6c0 4.2-3 7.2-7 8.5-4-1.3-7-4.3-7-8.5V6l7-2.5Z" /><path d="m9 12 2 2 4-4" /></Base>
)
export const IconPhone = (p: P) => (
  <Base {...p}><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M11 18h2" /></Base>
)
export const IconTruck = (p: P) => (
  <Base {...p}><path d="M3 6.5h11v9H3z" /><path d="M14 9.5h3.5L21 13v2.5h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></Base>
)
export const IconWhatsApp = (p: P) => (
  <Base {...p}><path d="M4 20l1.2-3.9A8 8 0 1 1 8 19.1L4 20Z" /><path d="M9.2 8.6c.2-.5.5-.5.8-.5h.5c.2 0 .4.1.5.4l.6 1.5c.1.3 0 .5-.2.7l-.5.5c.6 1.1 1.4 2 2.6 2.6l.5-.5c.2-.2.4-.3.7-.2l1.5.6c.3.1.4.3.4.5v.5c0 .3 0 .6-.5.8-.6.3-1.6.4-3-.3a8.2 8.2 0 0 1-3.6-3.6c-.6-1.3-.6-2.3-.3-2.9Z" /></Base>
)
export const IconCheck = (p: P) => <Base {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Base>
export const IconPlus = (p: P) => <Base {...p}><path d="M12 5v14M5 12h14" /></Base>
export const IconMinus = (p: P) => <Base {...p}><path d="M5 12h14" /></Base>
export const IconTrash = (p: P) => (
  <Base {...p}><path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13" /></Base>
)
export const IconShare = (p: P) => (
  <Base {...p}><path d="M12 15V4M8 8l4-4 4 4" /><path d="M6 12v7h12v-7" /></Base>
)
export const IconPlay = (p: P) => <Base {...p}><path d="M8 5.5v13l10.5-6.5L8 5.5Z" /></Base>
export const IconInfo = (p: P) => (
  <Base {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5M12 8h.01" /></Base>
)
export const IconRefresh = (p: P) => (
  <Base {...p}><path d="M19 7v4h-4" /><path d="M18.5 11A6.5 6.5 0 1 0 17 16.5" /></Base>
)
export const IconPackage = (p: P) => (
  <Base {...p}><path d="M4 7.5 12 4l8 3.5v9L12 20l-8-3.5v-9Z" /><path d="M4 7.5 12 11l8-3.5M12 11v9" /></Base>
)
export const IconList = (p: P) => (
  <Base {...p}><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" /></Base>
)
export const IconChart = (p: P) => (
  <Base {...p}><path d="M4 20V4" /><path d="M4 20h16" /><path d="M8 16v-4M12 16V8M16 16v-6" /></Base>
)
export const IconUsers = (p: P) => (
  <Base {...p}><circle cx="9" cy="8.5" r="3" /><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5" /><path d="M15.5 6a3 3 0 0 1 0 5.5M17.5 14.8c1.6.6 2.7 2 3 4.2" /></Base>
)
export const IconStore = (p: P) => (
  <Base {...p}><path d="M4 9.5 5.5 4h13L20 9.5" /><path d="M4 9.5c0 1.4 1.1 2.5 2.7 2.5S9.3 10.9 9.3 9.5c0 1.4 1.2 2.5 2.7 2.5s2.7-1.1 2.7-2.5c0 1.4 1.1 2.5 2.6 2.5S20 10.9 20 9.5" /><path d="M5.5 12v8h13v-8" /></Base>
)
export const IconPlug = (p: P) => (
  <Base {...p}><path d="M9 3.5v4M15 3.5v4" /><path d="M6.5 7.5h11v3a5.5 5.5 0 0 1-11 0v-3Z" /><path d="M12 16v4.5" /></Base>
)
export const IconSettings = (p: P) => (
  <Base {...p}><circle cx="12" cy="12" r="3" /><path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M18 6l-1.6 1.6M7.6 16.4 6 18M18 18l-1.6-1.6M7.6 7.6 6 6" /></Base>
)
export const IconLogout = (p: P) => (
  <Base {...p}><path d="M10 5H5v14h5" /><path d="M14 8l4 4-4 4M18 12H9" /></Base>
)
export const IconClipboard = (p: P) => (
  <Base {...p}><rect x="6" y="4.5" width="12" height="16" rx="2" /><path d="M9.5 4.5h5v2.5h-5z" /><path d="M9 12h6M9 15.5h4" /></Base>
)
export const IconMail = (p: P) => (
  <Base {...p}><rect x="3.5" y="5.5" width="17" height="13" rx="2" /><path d="m4 7 8 6 8-6" /></Base>
)
export const IconAlert = (p: P) => (
  <Base {...p}><path d="M12 4 21 19.5H3L12 4Z" /><path d="M12 10v4.5M12 17h.01" /></Base>
)
export const IconCall = (p: P) => (
  <Base {...p}><path d="M6.5 4h3l1.5 4-2 1.3a10 10 0 0 0 5.7 5.7L16 13l4 1.5v3A2.5 2.5 0 0 1 17.5 20 14 14 0 0 1 4 6.5 2.5 2.5 0 0 1 6.5 4Z" /></Base>
)
