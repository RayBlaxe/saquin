/** A phone mockup cropped to its own dark backdrop, so it sits well in both themes. */
export function PhoneShot({ src, alt }: { src: string; alt: string }) {
  return (
    <img
      src={src}
      alt={alt}
      width={768}
      height={1376}
      loading="lazy"
      decoding="async"
      className="mx-auto aspect-[3/4] h-auto w-full max-w-lg rounded-3xl bg-hero-deep object-cover"
    />
  )
}
