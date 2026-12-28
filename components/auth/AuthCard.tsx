import type { ReactNode } from 'react'

interface Props {
  title: string
  description: string
  children: ReactNode
}

/** Centered card for the login and register pages, under the same brand mark as the sidebar. */
export function AuthCard({ title, description, children }: Props) {
  return (
    <div className="flex min-h-dvh flex-col justify-center px-4 pb-[calc(2.5rem+env(safe-area-inset-bottom))] pt-[calc(2.5rem+env(safe-area-inset-top))]">
      <div className="mx-auto w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon.svg" alt="" width={32} height={32} className="h-8 w-8" />
          <span className="text-lg font-semibold tracking-tight text-foreground">SaquIn</span>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 md:p-5">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          <div className="mt-5">{children}</div>
        </div>
      </div>
    </div>
  )
}
