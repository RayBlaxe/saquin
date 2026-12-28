'use client'

import { ErrorBanner } from '@/components/shared/StateFeedback'

/** Load error on a server-rendered page, where retrying means reloading. */
export function ReloadBanner({ message }: { message: string }) {
  return <ErrorBanner message={message} onRetry={() => window.location.reload()} />
}
