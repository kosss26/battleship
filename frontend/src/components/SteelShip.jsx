const BEAM = { 1: 53, 2: 69, 3: 79, 4: 87 }
const ART = import.meta.env.BASE_URL + 'art/naval/'

/** One separate top-down silhouette per class. The same art is used in battle,
 * placement, the shop and post-battle reconstructions. */
export default function IllustratedShip({ size, vertical, state, className = '', style, variant = 'steel' }) {
  const length = size * 100
  const beam = BEAM[size]
  const sunk = state === 'sunk'
  const ghost = state === 'ghost' || state === 'invalid'
  return (
    <svg viewBox={vertical ? `0 0 100 ${length}` : `0 0 ${length} 100`}
      preserveAspectRatio="none" aria-hidden="true" className={className}
      data-steel-ship={variant === 'steel' ? size : undefined}
      data-steel-state={variant === 'steel' ? state : undefined}
      data-steel-vertical={variant === 'steel' && vertical ? 'true' : undefined}
      data-cinnabar-ship={variant === 'cinnabar' ? size : undefined}
      data-cinnabar-state={variant === 'cinnabar' ? state : undefined}
      data-meridian-ship={variant === 'meridian' ? size : undefined}
      data-meridian-state={variant === 'meridian' ? state : undefined}
      style={{ ...style,
        opacity: ghost ? .82 : 1,
        filter: sunk ? 'grayscale(.82) brightness(.66)' : state === 'invalid'
          ? 'sepia(1) saturate(4) hue-rotate(317deg) drop-shadow(0 0 4px #fb7185)'
          : ghost ? 'drop-shadow(0 0 3px #79e7ff)' : 'drop-shadow(0 2px 2px #031623b8)',
      }}>
      <g transform={vertical ? 'translate(100,0) rotate(90)' : undefined}>
        <image href={`${ART}${variant}-${size}.webp`} x="2" y={(100 - beam) / 2}
          width={length - 4} height={beam} preserveAspectRatio="none" />
      </g>
    </svg>
  )
}
