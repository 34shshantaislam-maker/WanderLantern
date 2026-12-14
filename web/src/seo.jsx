import { useEffect } from 'react';
import { SITE } from './config.js';
import { SITE_URL } from '../../shared/seo.js';

export const BASE = (SITE.siteUrl || SITE_URL).replace(/\/$/, '');
const abs = (path) => `${BASE}${path.startsWith('/') ? path : `/${path}`}`;

// Per-page SEO: title, description, canonical, Open Graph, Twitter card,
// EN/BN hreflang (?lang=bn on the same URL) and JSON-LD structured data.
// Managed tags carry data-seo so each page replaces the previous page's set.
export function useSeo({ title, description, path = '/', image = '/images/hero.webp', type = 'website', lang = 'en', noindex = false, jsonLd = [] }) {
  const key = JSON.stringify([title, description, path, image, type, lang, noindex, jsonLd]);
  useEffect(() => {
    const { title, description, path, image, type, lang, noindex, jsonLd } = JSON.parse(key);
    document.title = title;
    document.documentElement.lang = lang === 'bn' ? 'bn' : 'en';
    document.head.querySelectorAll('[data-seo]').forEach((el) => el.remove());
    const add = (tag, attrs, text) => {
      const el = document.createElement(tag);
      el.setAttribute('data-seo', '1');
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      if (text) el.textContent = text;
      document.head.appendChild(el);
    };
    const url = abs(path);
    const img = image.startsWith('http') ? image : abs(image);
    add('meta', { name: 'description', content: description });
    add('meta', { name: 'robots', content: noindex ? 'noindex, nofollow' : 'index, follow' });
    add('link', { rel: 'canonical', href: lang === 'bn' ? `${url}?lang=bn` : url });
    add('link', { rel: 'alternate', hreflang: 'en', href: url });
    add('link', { rel: 'alternate', hreflang: 'bn', href: `${url}?lang=bn` });
    add('link', { rel: 'alternate', hreflang: 'x-default', href: url });
    add('meta', { property: 'og:site_name', content: 'WanderLantern' });
    add('meta', { property: 'og:type', content: type });
    add('meta', { property: 'og:title', content: title });
    add('meta', { property: 'og:description', content: description });
    add('meta', { property: 'og:url', content: url });
    add('meta', { property: 'og:image', content: img });
    add('meta', { property: 'og:locale', content: lang === 'bn' ? 'bn_BD' : 'en_US' });
    add('meta', { property: 'og:locale:alternate', content: lang === 'bn' ? 'en_US' : 'bn_BD' });
    add('meta', { name: 'twitter:card', content: 'summary_large_image' });
    add('meta', { name: 'twitter:title', content: title });
    add('meta', { name: 'twitter:description', content: description });
    add('meta', { name: 'twitter:image', content: img });
    for (const ld of jsonLd) add('script', { type: 'application/ld+json' }, JSON.stringify(ld));
  }, [key]);
}
