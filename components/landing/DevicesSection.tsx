import { CONTAINER, SECTION, SECTION_LEAD, SECTION_TITLE } from '@/components/landing/styles'
import { cn } from '@/lib/utils'

const INSTALL_GUIDES = [
  {
    device: 'iPhone & iPad',
    how: 'Buka SaquIn di Safari, ketuk tombol Bagikan, lalu pilih “Tambah ke Home Screen”.',
  },
  {
    device: 'HP & tablet Android',
    how: 'Buka SaquIn di Chrome, ketuk menu titik tiga, lalu pilih “Install app”.',
  },
  {
    device: 'Laptop & desktop',
    how: 'Buka SaquIn di Chrome atau Edge, lalu klik ikon install di kolom alamat.',
  },
]

export function DevicesSection() {
  return (
    <section aria-labelledby="devices-title" className={cn(SECTION, 'border-t border-border')}>
      <div className={CONTAINER}>
        <div className="max-w-2xl">
          <h2 id="devices-title" className={SECTION_TITLE}>
            Catat di HP, cek lagi di laptop
          </h2>
          <p className={cn(SECTION_LEAD, 'mt-4')}>
            Satu akun untuk semua perangkatmu. Pasang langsung dari browser, tanpa lewat toko aplikasi.
          </p>
        </div>

        <img
          src="/mockups/devices.webp"
          alt="SaquIn terbuka di laptop, tablet, dan HP dengan saldo dan transaksi yang sama"
          width={1376}
          height={768}
          loading="lazy"
          decoding="async"
          className="mt-10 aspect-[16/10] h-auto w-full rounded-3xl border border-border bg-hero-deep object-cover sm:aspect-[1376/768] lg:mt-14"
        />

        <ul className="mt-10 grid gap-8 md:grid-cols-3">
          {INSTALL_GUIDES.map(({ device, how }) => (
            <li key={device}>
              <h3 className="font-semibold text-foreground">{device}</h3>
              <p className="mt-1.5 max-w-sm text-pretty text-sm text-muted-foreground">{how}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
