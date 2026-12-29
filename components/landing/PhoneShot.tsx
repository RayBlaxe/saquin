/** A phone mockup cropped to its own dark backdrop, so it sits well in both themes. */
export function PhoneShot({ src, alt }: { src: string; alt: string }) {
  return (
    <img
      src={src}
      alt={alt}
      width={960}
      height={1720}
      loading="lazy"
      decoding="async"
      className="mx-auto aspect-[960/1720] h-auto w-full max-w-md rounded-3xl bg-hero-deep object-cover"
    />
  )
}
