import { PLAN } from '@/lib/billing'
import { formatRupiah } from '@/lib/formatters'

/** Price reminder under the login and register forms. */
export function PriceNote() {
  return (
    <div className="mt-5 border-t border-border pt-4 text-center">
      <p className="text-sm font-medium text-foreground">
        Sekali bayar {formatRupiah(PLAN.price)}{' '}
        <s className="font-normal text-muted-foreground">
          <span className="sr-only">harga normal </span>
          {formatRupiah(PLAN.priceNormal)}
        </s>{' '}
        · akses selamanya
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Setelah daftar, kamu akan diarahkan ke halaman aktivasi.
      </p>
    </div>
  )
}
