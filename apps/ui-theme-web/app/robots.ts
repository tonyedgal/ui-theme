import type { MetadataRoute } from 'next';
import { absoluteUrl, siteUrl } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // open to all crawlers; a vercel firewall rule denies ai crawlers on /docs/components/ only
      { userAgent: '*', allow: '/', disallow: ['/api/', '/dev/'] },
    ],
    sitemap: absoluteUrl('/sitemap.xml'),
    host: siteUrl,
  };
}
