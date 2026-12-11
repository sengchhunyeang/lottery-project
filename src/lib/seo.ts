// Search-engine tags for every page: <title>, description, canonical URL,
// robots, Open Graph / Twitter cards and schema.org JSON-LD.
//
// The site is a single-page app, so index.html only carries default tags.
// Google renders JavaScript and reads the tags this hook writes into <head>
// after the menu loads. Public pages (home, menu, each product, about,
// contact) are indexable; cart, checkout, order pages, tracking, the back
// office and "not found" pages are marked noindex.
//
// The canonical host comes from SITE_URL (set in Vercel, exposed by
// vite.config.ts) so preview and *.vercel.app addresses all point Google at
// one address. Without it the current origin is used.
import { useEffect } from 'react';
import { useRouter, matchPath } from './router';
import { useStore } from '../context/StoreContext';
import { ASSET_IMAGES } from '../data/seed';
import type { Category, Product, ShopSettings } from '../types';

export const SITE_URL = (import.meta.env.SITE_URL || window.location.origin).replace(/\/+$/, '');

export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

interface SeoData {
  title: string;
  description: string;
  /** Canonical path; omitted for noindex pages. */
  path?: string;
  image?: string;
  imageAlt?: string;
  type?: 'website' | 'product';
  noindex?: boolean;
  jsonLd?: object[];
}

const MAX_DESCRIPTION = 160;

function clip(text: string, max = MAX_DESCRIPTION): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

function setMeta(attr: 'name' | 'property', key: string, content: string | null) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (content === null) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(href: string | null) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (href === null) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = href;
}

function setJsonLd(items: object[]) {
  document.head.querySelectorAll('script[data-seo="jsonld"]').forEach((el) => el.remove());
  for (const item of items) {
    const el = document.createElement('script');
    el.type = 'application/ld+json';
    el.dataset.seo = 'jsonld';
    el.textContent = JSON.stringify(item);
    document.head.appendChild(el);
  }
}

function applySeo(seo: SeoData, settings: ShopSettings) {
  const fullTitle = seo.title.includes(settings.shopName) ? seo.title : `${seo.title} | ${settings.shopName}`;
  const description = clip(seo.description);
  const canonical = seo.noindex || !seo.path ? null : absoluteUrl(seo.path);
  const image = absoluteUrl(seo.image || ASSET_IMAGES.hero);

  document.title = fullTitle;
  setMeta('name', 'description', description);
  setMeta('name', 'robots', seo.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
  setCanonical(canonical);

  setMeta('property', 'og:site_name', settings.shopName);
  setMeta('property', 'og:locale', 'km_KH');
  setMeta('property', 'og:type', seo.type === 'product' ? 'product' : 'website');
  setMeta('property', 'og:title', fullTitle);
  setMeta('property', 'og:description', description);
  setMeta('property', 'og:url', canonical ?? absoluteUrl(window.location.pathname));
  setMeta('property', 'og:image', image);
  setMeta('property', 'og:image:alt', seo.imageAlt ?? settings.shopName);
  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:title', fullTitle);
  setMeta('name', 'twitter:description', description);
  setMeta('name', 'twitter:image', image);

  setJsonLd(seo.noindex ? [] : seo.jsonLd ?? []);
}

// ---- schema.org ------------------------------------------------------------

function restaurantLd(settings: ShopSettings) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    '@id': `${SITE_URL}/#restaurant`,
    name: settings.shopName,
    description: settings.tagline,
    url: `${SITE_URL}/`,
    image: absoluteUrl(ASSET_IMAGES.hero),
    logo: absoluteUrl('/icons/icon-512.png'),
    telephone: settings.phone,
    email: settings.email || undefined,
    servesCuisine: ['Cambodian', 'ខ្មែរ'],
    priceRange: '៛',
    currenciesAccepted: 'KHR, USD',
    paymentAccepted: 'Cash, ABA KHQR, Wing',
    hasMenu: `${SITE_URL}/products`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: settings.address,
      addressLocality: 'Phnom Penh',
      addressCountry: 'KH',
    },
    areaServed: settings.deliveryZones.length ? settings.deliveryZones : 'Phnom Penh',
  };
}

function websiteLd(settings: ShopSettings) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: settings.shopName,
    url: `${SITE_URL}/`,
    inLanguage: 'km',
    publisher: { '@id': `${SITE_URL}/#restaurant` },
  };
}

function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

function productLd(product: Product, category: Category | undefined, settings: ShopSettings) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${SITE_URL}/products/${product.id}#product`,
    name: product.name,
    description: product.description || settings.tagline,
    sku: product.sku,
    image: [absoluteUrl(product.imageUrl || ASSET_IMAGES.hero)],
    category: category?.name,
    brand: { '@type': 'Brand', name: settings.shopName },
    offers: {
      '@type': 'Offer',
      url: `${SITE_URL}/products/${product.id}`,
      priceCurrency: 'KHR',
      price: product.priceKhr,
      availability:
        product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': `${SITE_URL}/#restaurant` },
    },
  };
}

function menuListLd(products: Product[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: products.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${SITE_URL}/products/${p.id}`,
      name: p.name,
    })),
  };
}

// ---- per-route tags ----------------------------------------------------------

const NOINDEX_TITLES: [string, string][] = [
  ['/cart', 'រទេះទិញ'],
  ['/checkout', 'បង់ប្រាក់ និងបញ្ជាក់ការបញ្ជាទិញ'],
  ['/track-order', 'តាមដានការបញ្ជាទិញ'],
  ['/error', 'ទំព័រមានបញ្ហាបច្ចេកទេស'],
];

function seoForRoute(
  pathname: string,
  products: Product[],
  categories: Category[],
  settings: ShopSettings,
  ready: boolean
): SeoData | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  const home = { name: 'ទំព័រដើម', path: '/' };
  const menu = { name: 'បញ្ជីចាបហួយ', path: '/products' };
  const active = products.filter((p) => p.active);

  if (path === '/') {
    return {
      title: `${settings.shopName} — ចាបអាំង ចាបចៀន កុម្ម៉ង់អនឡាញ ដឹកដល់ផ្ទះ`,
      description: `${settings.tagline}។ កុម្ម៉ង់ចាបហួយអនឡាញនៅភ្នំពេញ ដឹកជញ្ជូនដល់ផ្ទះ បង់ប្រាក់ពេលទទួល ឬ ABA KHQR។ ${settings.openingHours}។`,
      path: '/',
      jsonLd: [restaurantLd(settings), websiteLd(settings)],
    };
  }

  if (path === '/products') {
    return {
      title: 'បញ្ជីចាបហួយ និងឈុតពិសេស — តម្លៃ និងកុម្ម៉ង់អនឡាញ',
      description: `មើលម៉ឺនុយ ${settings.shopName}៖ ${active.map((p) => p.name).join(', ')}។ កុម្ម៉ង់អនឡាញ ដឹកដល់ផ្ទះក្នុងភ្នំពេញ។`,
      path: '/products',
      jsonLd: [breadcrumbLd([home, menu]), ...(active.length ? [menuListLd(active)] : [])],
    };
  }

  const productMatch = matchPath('/products/:id', path);
  if (productMatch) {
    const product = active.find((p) => p.id === productMatch.id);
    if (!product) {
      // Before the menu loads we don't know yet: write nothing rather than a
      // wrong "noindex" that Google could read on its first render.
      if (!ready) return null;
      return { title: 'រកមិនឃើញផលិតផលនេះទេ', description: settings.tagline, noindex: true };
    }
    const category = categories.find((c) => c.id === product.categoryId);
    return {
      title: `${product.name} — ${product.priceKhr.toLocaleString('en-US')}៛`,
      description: product.description || `${product.name} ពី ${settings.shopName}។ ${settings.tagline}។`,
      path: `/products/${product.id}`,
      image: product.imageUrl,
      imageAlt: product.name,
      type: 'product',
      jsonLd: [
        productLd(product, category, settings),
        breadcrumbLd([home, menu, { name: product.name, path: `/products/${product.id}` }]),
      ],
    };
  }

  if (path === '/about') {
    return {
      title: `អំពីហាង ${settings.shopName}`,
      description: `${settings.shopName} — ${settings.tagline}។ រក្សារសជាតិចាបអាំង និងចាបចៀនខ្មែរដើម ដោយភាពស្អាតបាត និងគុណភាពខ្ពស់។`,
      path: '/about',
      jsonLd: [breadcrumbLd([home, { name: 'អំពីយើង', path: '/about' }])],
    };
  }

  if (path === '/contact') {
    return {
      title: `ទាក់ទង ${settings.shopName} — លេខទូរស័ព្ទ និងអាសយដ្ឋាន`,
      description: `ទូរស័ព្ទ ${settings.phone}។ អាសយដ្ឋាន៖ ${settings.address}។ ម៉ោងបើក៖ ${settings.openingHours}។`,
      path: '/contact',
      jsonLd: [restaurantLd(settings), breadcrumbLd([home, { name: 'ទំនាក់ទំនង', path: '/contact' }])],
    };
  }

  const known = NOINDEX_TITLES.find(([p]) => p === path);
  if (known) return { title: known[1], description: settings.tagline, noindex: true };
  if (path.startsWith('/order-success/')) {
    return { title: 'ការបញ្ជាទិញបានជោគជ័យ', description: settings.tagline, noindex: true };
  }
  if (path === '/admin' || path.startsWith('/admin/')) {
    return { title: 'ផ្ទៃគ្រប់គ្រង', description: settings.tagline, noindex: true };
  }
  return { title: 'រកមិនឃើញទំព័រ (404)', description: settings.tagline, noindex: true };
}

/** Keeps <head> in step with the current route. Call once, inside the app's providers. */
export function useRouteSeo() {
  const { pathname } = useRouter();
  const { products, categories, settings, ready } = useStore();

  useEffect(() => {
    const seo = seoForRoute(pathname, products, categories, settings, ready);
    if (seo) applySeo(seo, settings);
  }, [pathname, products, categories, settings, ready]);
}
