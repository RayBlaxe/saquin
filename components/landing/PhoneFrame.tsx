import { cn } from '@/lib/utils'

/** Layers stacked behind the face to give the body real thickness when it turns. */
const EDGE_LAYERS = 10
const EDGE_STEP_PX = 2

/** The phone's corner radius, as a share of its width and height. */
const BODY_RADIUS = 'rounded-[13.4%_/_6.15%]'

const BUTTON = 'absolute w-[1.6%] rounded-full bg-hero-muted/45 [transform:translateZ(-8px)]'

interface PhoneFrameProps {
  /** A 960×1720 shot from public/mockups: the phone centered on a dark backdrop. */
  src: string
  alt: string
  /** Load right away, for a shot above the fold. */
  priority?: boolean
  /** Width and tilt of the phone. An ancestor sets the perspective. */
  className?: string
}

/**
 * The phone of a mockup shot, cut out of its backdrop and rebuilt as a solid
 * body. The tilt is CSS, so the screen stays a sharp, untouched screenshot.
 */
export function PhoneFrame({ src, alt, priority = false, className }: PhoneFrameProps) {
  return (
    <div className={cn('relative aspect-[650/1417] transform-3d', className)}>
      <div
        aria-hidden="true"
        className="absolute inset-x-[4%] bottom-[-5%] top-[8%] rounded-[4rem] bg-black/55 blur-2xl [transform:translateZ(-60px)]"
      />

      {Array.from({ length: EDGE_LAYERS }, (_, i) => (
        <div
          key={i}
          aria-hidden="true"
          style={{ transform: `translateZ(${(i - EDGE_LAYERS) * EDGE_STEP_PX}px)` }}
          className={cn(
            'absolute inset-0 bg-hero-deep bg-linear-to-b from-hero-muted/60 via-hero-muted/20 to-hero-muted/45',
            BODY_RADIUS
          )}
        />
      ))}
      <span aria-hidden="true" className={cn(BUTTON, '-left-[0.8%] top-[14.8%] h-[6.8%]')} />
      <span aria-hidden="true" className={cn(BUTTON, '-left-[0.8%] top-[23.5%] h-[10.6%]')} />
      <span aria-hidden="true" className={cn(BUTTON, '-right-[0.8%] top-[21.2%] h-[12%]')} />

      <div className={cn('absolute inset-0 overflow-hidden bg-hero-deep', BODY_RADIUS)}>
        {/* Offsets crop the shot to the phone: 650×1417 at (155, 146). */}
        <img
          src={src}
          alt={alt}
          width={960}
          height={1720}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          className="absolute -left-[23.846%] -top-[10.303%] h-auto w-[147.692%] max-w-none"
        />
        {/* Glass: a soft reflection across the top corner and a lit rim. */}
        <div
          aria-hidden="true"
          className={cn(
            'absolute inset-0 bg-linear-[125deg] from-hero-foreground/[0.13] from-0% via-hero-foreground/[0.03] via-28% to-transparent to-[28.5%] ring-1 ring-inset ring-hero-foreground/20',
            BODY_RADIUS
          )}
        />
      </div>
    </div>
  )
}
