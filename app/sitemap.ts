import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/seo'

/**
 * Last real change to the landing page's content. Update it by hand: a build
 * timestamp would claim a change on every deploy, and search engines stop
 * trusting dates that do that.
 */
const LANDING_UPDATED = '2026-12-29'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/welcome`, lastModified: LANDING_UPDATED, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/kontak`, changeFrequency: 'monthly', priority: 0.5 },
  ]
}
