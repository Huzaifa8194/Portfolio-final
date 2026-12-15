import type { MetadataRoute } from 'next';
import { projects, site } from '@/data/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/about', ...projects.map((p) => `/work/${p.slug}`)].map((path) => ({ url: `${site.url}${path}`, lastModified: new Date('2026-12-15') }));
}
