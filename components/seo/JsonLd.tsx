import type { JsonLdNode } from '@/lib/seo'

/** Structured data for search engines and AI assistants, as one JSON-LD graph. */
export function JsonLd({ nodes }: { nodes: JsonLdNode[] }) {
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes })
  return (
    <script
      type="application/ld+json"
      // Escaping "<" keeps a "</script>" inside the data from closing the tag.
      dangerouslySetInnerHTML={{ __html: json.replace(/</g, '\\u003c') }}
    />
  )
}
