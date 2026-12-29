import { PLAN } from '@/lib/billing'
import { formatRupiah } from '@/lib/formatters'

/** Price reminder under the login and register forms. */
export function PriceNote() {
  return (
    <div className="mt-5 border-t border-border pt-4 text-center">
      <p className="text-sm text-foreground">
        Sekali bayar <strong className="font-semibold tabular-nums">{formatRupiah(PLAN.price)}</strong>{' '}
        <s className="tabular-nums text-muted-foreground">
          <span className="sr-only">harga normal </span>
          {formatRupiah(PLAN.priceNormal)}
        </s>{' '}
        · akses selamanya
      </p>
      <p className="mt-1 text-xs text-muted-foreground">Bisa dipasang di HP, tablet &amp; laptop</p>
    </div>
  )
}
