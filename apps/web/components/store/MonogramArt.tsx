/**
 * Neutral placeholder for non-fragrance products (e.g. Glow Skincare) until real photos are
 * uploaded: the GH monogram on a round label, so a soap or lotion is never drawn as a perfume bottle.
 */
export function MonogramArt({ label, size = 'md', className = '' }: { label?: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const w = size === 'lg' ? 176 : size === 'sm' ? 64 : 112
  return (
    <svg
      width={w}
      height={w}
      viewBox="0 0 100 100"
      role="img"
      aria-label={label ? `${label} (product photo coming soon)` : 'Gloria Harpa'}
      className={`drop-shadow-[0_10px_18px_rgba(59,36,24,0.18)] ${className}`}
    >
      <circle cx="50" cy="50" r="46" fill="#FFFAF5" stroke="#3B2418" strokeWidth="2.5" />
      <circle cx="50" cy="50" r="39" fill="none" stroke="#8A6424" strokeWidth="0.8" />
      <text x="50" y="59" textAnchor="middle" fontFamily="var(--font-serif), Georgia, serif" fontSize="28" fill="#8A6424">
        GH
      </text>
    </svg>
  )
}
