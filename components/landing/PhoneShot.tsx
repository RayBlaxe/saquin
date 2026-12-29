import { PhoneFrame } from '@/components/landing/PhoneFrame'
import { cn } from '@/lib/utils'

interface PhoneShotProps {
  src: string
  alt: string
  /** The side the screen turns to on desktop: where the text is. */
  facing: 'left' | 'right'
}

/** A phone standing out of a dark panel, so it sits well in both themes. Flat below `lg`. */
export function PhoneShot({ src, alt, facing }: PhoneShotProps) {
  return (
    <div className="relative mx-auto w-full max-w-md perspective-[1600px]">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 inset-y-[9%] overflow-hidden rounded-3xl border border-hero-foreground/10 bg-linear-to-br from-hero to-hero-deep"
      >
        <div className="absolute inset-x-[12%] inset-y-[18%] rounded-full bg-hero-accent/15 blur-3xl" />
      </div>
      <PhoneFrame
        src={src}
        alt={alt}
        className={cn(
          'mx-auto w-[66%] lg:rotate-x-4',
          facing === 'left' ? 'lg:-rotate-y-12 lg:rotate-z-1' : 'lg:rotate-y-12 lg:-rotate-z-1'
        )}
      />
    </div>
  )
}
