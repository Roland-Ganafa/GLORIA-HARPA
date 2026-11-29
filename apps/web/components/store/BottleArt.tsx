/**
 * Placeholder bottle illustration from the design book. Used until real product photos
 * are uploaded — always announced as an illustration, never as a product photo.
 */
export function BottleArt({
  label,
  tone = 'light',
  size = 'md',
  tilt = false,
  className = '',
}: {
  label?: string
  tone?: 'light' | 'dark' | 'gold'
  size?: 'sm' | 'md' | 'lg'
  tilt?: boolean
  className?: string
}) {
  const w = size === 'lg' ? 168 : size === 'sm' ? 64 : 104
  const body = tone === 'dark' ? '#3B2418' : tone === 'gold' ? '#FFFAF5' : '#FFFAF5'
  const ink = tone === 'dark' ? '#F4C6CC' : '#8A6424'
  return (
    <svg
      width={w}
      height={w * 1.25}
      viewBox="0 0 100 125"
      role="img"
      aria-label={label ? `Illustration of a ${label} bottle (product photo coming soon)` : 'Bottle illustration'}
      className={`${tilt ? 'tilt' : ''} drop-shadow-[0_10px_18px_rgba(59,36,24,0.22)] ${className}`}
    >
      <rect x="40" y="4" width="20" height="14" rx="3" fill="#3B2418" />
      <rect x="44" y="17" width="12" height="9" fill="#3B2418" />
      <rect x="14" y="26" width="72" height="92" rx="12" fill={body} stroke="#3B2418" strokeWidth="2.5" />
      <text x="50" y="76" textAnchor="middle" fontFamily="var(--font-serif), Georgia, serif" fontSize="22" fill={ink}>
        GH
      </text>
      {label && size !== 'sm' && (
        <text
          x="50"
          y="94"
          textAnchor="middle"
          fontFamily="var(--font-sans), sans-serif"
          fontSize="6"
          letterSpacing="1.6"
          fill={tone === 'dark' ? '#FBF4EC' : '#3B2418'}
        >
          {label.toUpperCase()}
        </text>
      )}
    </svg>
  )
}
