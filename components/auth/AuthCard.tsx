import type { ReactNode } from 'react'
import Link from 'next/link'

interface Props {
  title: string
  description: string
  children: ReactNode
}

/** Centered card for the login and register pages, under the SaquIn brand mark. */
export function AuthCard({ title, description, children }: Props) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col justify-center overflow-hidden px-4 pb-[calc(2.5rem+env(safe-area-inset-bottom))] pt-[calc(2.5rem+env(safe-area-inset-top))]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-hero/20 blur-3xl dark:bg-primary/15" />
        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-hero-accent/20 blur-3xl dark:bg-hero-accent/10" />
      </div>

      <div className="mx-auto w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2">
          <Link href="/welcome" className="flex min-h-11 items-center gap-2.5 rounded-lg px-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon.svg" alt="" width={36} height={36} className="h-9 w-9" />
            <span className="text-xl font-semibold tracking-tight text-foreground">SaquIn</span>
          </Link>
          <p className="text-center text-xs text-muted-foreground">Personal finance · AI Advisor · Split Bill</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-sm md:p-5">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          <div className="mt-5">{children}</div>
        </div>
      </div>
    </div>
  )
}
