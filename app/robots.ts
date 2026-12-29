import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/seo'

/**
 * Pages behind the login. "/" is left out on purpose: signed-out visitors and
 * crawlers are redirected from it to /welcome, so blocking it would hide the
 * landing page from every link that points to the bare domain.
 */
const PRIVATE_PATHS = [
  '/api/',
  '/advisor',
  '/billing',
  '/bills',
  '/budgets',
  '/goals',
  '/insights',
  '/profile',
  '/reports',
  '/scanner',
  '/settings',
  '/split-bill',
  '/transactions',
  '/wallets',
]

/** A crawler named here ignores the "*" group, so both groups carry the same rules. */
const SEARCH_AND_AI_CRAWLERS = [
  'Googlebot',
  'Google-Extended',
  'Bingbot',
  'Applebot',
  'Applebot-Extended',
  'OAI-SearchBot',
  'ChatGPT-User',
  'GPTBot',
  'ClaudeBot',
  'Claude-User',
  'PerplexityBot',
  'CCBot',
  'cohere-ai',
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: PRIVATE_PATHS },
      { userAgent: SEARCH_AND_AI_CRAWLERS, allow: '/', disallow: PRIVATE_PATHS },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
