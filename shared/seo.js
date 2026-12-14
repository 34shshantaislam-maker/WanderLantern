// Shared SEO data + structured-data builders. Used by the web app (useSeo),
// the API (/sitemap.xml, /robots.txt) and the prerender script, so titles,
// descriptions and URLs never drift between them.
export const SITE_URL = 'https://wanderlantern.com';
export const SITE_NAME = 'WanderLantern';
export const SITE_DESC = 'Bangladesh local tours: 25 famous spots, 75 packages from budget to luxury. Book tours easily at best price — 20% advance online, 80% cash on tour day.';
export const CONTACT = { phone: '+8801617105850', email: '34sh.shantaislam@gmail.com', address: 'Dhaka, Bangladesh' };

export const STATIC_ROUTES = [
  { path: '/', title: 'WanderLantern — Book Tours Easily at Best Price', desc: SITE_DESC, priority: '1.0', changefreq: 'daily' },
  { path: '/tours', title: 'Bangladesh Tour Packages — 75 Tours, Budget to Luxury | WanderLantern', desc: 'Browse 75 Bangladesh tour packages across 25 famous spots. Group, private, family, honeymoon and corporate tours with fixed dates and live seats.', priority: '0.9', changefreq: 'daily' },
  { path: '/destinations', title: '25 Famous Bangladesh Destinations | WanderLantern', desc: "Cox's Bazar, Saint Martin, Sajek, Bandarban, Sundarbans, Sylhet and 19 more famous Bangladesh spots — sea, hills, forest, haor and tea gardens.", priority: '0.9', changefreq: 'weekly' },
  { path: '/offers', title: 'Tour Offers & Coupon Codes | WanderLantern', desc: 'Coupon, seasonal, early-bird, group and referral offers on Bangladesh tours. Save on your 20% advance booking.', priority: '0.7', changefreq: 'weekly' },
  { path: '/blog', title: 'Bangladesh Travel Guides & Blog | WanderLantern', desc: 'Travel guides, tips and packing lists for Sajek, Cox\'s Bazar, Sundarbans, Tanguar Haor and more.', priority: '0.7', changefreq: 'weekly' },
  { path: '/tips', title: 'Travel Tips & Packing Lists | WanderLantern', desc: 'Practical Bangladesh travel tips and packing lists for beach, hill, haor and forest trips.', priority: '0.6', changefreq: 'weekly' },
  { path: '/about', title: 'About WanderLantern — Bangladesh Local Tours', desc: 'WanderLantern is built for Bangladesh travellers: 75 packages, 25 spots, clear prices, 20% advance and 80% cash on tour day.', priority: '0.5', changefreq: 'monthly' },
  { path: '/contact', title: 'Contact WanderLantern — Dhaka, Bangladesh', desc: `Call ${CONTACT.phone} or email ${CONTACT.email}. WanderLantern, ${CONTACT.address}.`, priority: '0.5', changefreq: 'monthly' },
  { path: '/corporate', title: 'Corporate Custom Tours in Bangladesh | WanderLantern', desc: 'Office tours, team outings and retreats anywhere in Bangladesh — custom plan and quotation for your team size and budget.', priority: '0.7', changefreq: 'monthly' },
  { path: '/faq', title: 'Frequently Asked Questions | WanderLantern', desc: 'How booking, the 20% advance, cancellation refunds, fixed dates and inclusions work on WanderLantern tours.', priority: '0.6', changefreq: 'monthly' },
  { path: '/terms', title: 'Terms & Conditions | WanderLantern', desc: 'Booking, payment, cancellation and traveller responsibility terms for WanderLantern tours.', priority: '0.3', changefreq: 'yearly' },
  { path: '/privacy', title: 'Privacy Policy | WanderLantern', desc: 'What WanderLantern collects, how it is used, and your rights over your data.', priority: '0.3', changefreq: 'yearly' },
  { path: '/refund', title: 'Refund Policy | WanderLantern', desc: 'Cancel 5+ days before your tour for a 50% advance refund. Inside 5 days: no refund, no date change.', priority: '0.3', changefreq: 'yearly' },
];
export const routeMeta = (path) => STATIC_ROUTES.find((r) => r.path === path);

// Tips/packing posts seeded by the API (server CONTENT_SEED). Listed here so
// the static sitemap + prerender cover them before the API is reachable.
export const EXTRA_CONTENT = [
  { id: 'tip-best-time', title: 'Best Time to Visit Each Spot', excerpt: 'Sea in winter, haor in monsoon, hills almost all year — the simple season map.' },
  { id: 'tip-advance-booking', title: 'How the 20% Advance Works', excerpt: 'Pay 20% online to confirm seats, 80% cash on tour day — no hidden charges.' },
  { id: 'tip-hill-road', title: 'Hill Road Travel: Stay Comfortable', excerpt: 'Motion sickness, jeep rides and what to keep in your day bag for Sajek and Bandarban.' },
  { id: 'packing-beach', title: 'Beach Trip Packing List', excerpt: "For Cox's Bazar, Saint Martin, Kuakata and island trips." },
  { id: 'packing-hills', title: 'Hill Trip Packing List', excerpt: 'For Sajek, Bandarban, Nilgiri, Boga Lake and Keokradong.' },
];

export const FAQS = [
  ['How do I book a tour?', 'Choose a package, pick a departure date and seats, and submit the booking form. Pay 20% advance to confirm; the remaining 80% is cash on tour day.'],
  ['How can I pay the 20% advance?', 'bKash, Nagad, Rocket, card and bank are supported. Online gateway activation is pending, so our team currently confirms advance payment by phone/email — no payment is taken on the website yet.'],
  ['What is the cancellation policy?', 'Cancel before 5 days of the tour and 50% of your advance is refunded. Inside 5 days there is no refund and no date change.'],
  ['Are tours fixed-date or any date?', 'Group packages run on fixed departure dates with live seat counts. Private, honeymoon and corporate tours can be arranged on your preferred dates — contact us.'],
  ['What is included in the price?', 'It depends on tier: Budget covers shared transport, budget stay, guide, tickets and breakfast. Standard adds AC transport, 3-star hotel and lunch. Luxury includes private transport, resort stay and all meals. Each tour page lists exact inclusions.'],
  ['Do you arrange corporate tours?', 'Yes — corporate custom tours are our specialty. Send the corporate form with team size, destination and date for a custom quotation.'],
];

const abs = (base, path) => `${String(base).replace(/\/$/, '')}${path}`;
export const spotTitle = (s) => `${s.name} Tour Packages — ${s.region}, Bangladesh | WanderLantern`;
export const spotDesc = (s) => `${s.desc} Budget, standard and luxury packages from ৳${s.basePrice.toLocaleString('en-IN')} per person. 20% advance, 80% cash on tour day.`;
export const tourPrice = (p) => Math.round(p.price * (1 - p.discount / 100));
export const tourTitle = (p, s) => `${p.name} — ${p.days} ${p.days > 1 ? 'Days' : 'Day'}, ৳${tourPrice(p).toLocaleString('en-IN')} | WanderLantern`;
export const tourDesc = (p, s) => `${p.name}: ${p.days}-day ${p.tier} ${p.type} tour to ${s.name}, ${s.region}. ${s.desc} Price ৳${tourPrice(p).toLocaleString('en-IN')} per person — 20% advance online, 80% cash on tour day.`;
export const blogTitle = (b) => `${b.title} | WanderLantern`;
export const spotImage = (base, s) => abs(base, `/images/spots/${s.id}.webp`);

export const organizationLd = (base = SITE_URL) => ({
  '@context': 'https://schema.org', '@type': 'TravelAgency', name: SITE_NAME, url: abs(base, '/'),
  slogan: 'Book tours easily at best price', description: SITE_DESC,
  logo: abs(base, '/favicon.svg'), image: abs(base, '/images/hero.webp'),
  telephone: CONTACT.phone, email: CONTACT.email,
  address: { '@type': 'PostalAddress', addressLocality: 'Dhaka', addressCountry: 'BD' },
  areaServed: 'Bangladesh', priceRange: '৳৳',
  sameAs: ['https://facebook.com/wanderlantern', 'https://instagram.com/wanderlantern'],
});
export const websiteLd = (base = SITE_URL) => ({
  '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: abs(base, '/'),
  inLanguage: ['en', 'bn'],
  potentialAction: { '@type': 'SearchAction', target: `${abs(base, '/tours')}?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
});
export const breadcrumbLd = (base, items) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(base, path) })),
});
export const spotLd = (base, s) => ({
  '@context': 'https://schema.org', '@type': 'TouristAttraction', name: s.name, description: s.desc,
  url: abs(base, `/spot/${s.id}`), image: spotImage(base, s),
  geo: { '@type': 'GeoCoordinates', latitude: s.lat, longitude: s.lon },
  address: { '@type': 'PostalAddress', addressRegion: s.region, addressCountry: 'BD' },
  aggregateRating: { '@type': 'AggregateRating', ratingValue: s.rating, reviewCount: 120 },
  touristType: ['Group', 'Private', 'Family', 'Honeymoon', 'Corporate'],
});
export const tourLd = (base, p, s) => ({
  '@context': 'https://schema.org', '@type': 'TouristTrip', name: p.name, description: tourDesc(p, s),
  url: abs(base, `/tour/${p.id}`), image: spotImage(base, s), touristType: p.type,
  itinerary: { '@type': 'ItemList', itemListElement: p.itinerary.map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: d.title })) },
  provider: { '@type': 'TravelAgency', name: SITE_NAME, url: abs(base, '/') },
  offers: {
    '@type': 'Offer', price: tourPrice(p), priceCurrency: 'BDT', availability: 'https://schema.org/InStock',
    url: abs(base, `/tour/${p.id}`),
    priceSpecification: { '@type': 'UnitPriceSpecification', price: tourPrice(p), priceCurrency: 'BDT', unitText: 'per person' },
  },
  aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating, reviewCount: p.reviews },
});
export const productLd = (base, p, s) => ({
  '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: tourDesc(p, s),
  image: spotImage(base, s), brand: { '@type': 'Brand', name: SITE_NAME },
  aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating, reviewCount: p.reviews },
  offers: { '@type': 'Offer', price: tourPrice(p), priceCurrency: 'BDT', availability: 'https://schema.org/InStock', url: abs(base, `/tour/${p.id}`) },
});
export const faqLd = () => ({
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: FAQS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});
export const blogLd = (base, b) => ({
  '@context': 'https://schema.org', '@type': 'BlogPosting', headline: b.title, description: b.excerpt,
  url: abs(base, `/blog/${b.id}`), inLanguage: ['en', 'bn'],
  author: { '@type': 'Organization', name: SITE_NAME }, publisher: { '@type': 'Organization', name: SITE_NAME, url: abs(base, '/') },
  ...(b.createdAt ? { datePublished: b.createdAt } : {}),
});

// Sitemap entries: static pages + 25 spots + 75 tours + published blog/tips.
export function sitemapEntries({ spots = [], packages = [], posts = [] } = {}) {
  return [
    ...STATIC_ROUTES.map((r) => ({ path: r.path, priority: r.priority, changefreq: r.changefreq })),
    ...spots.map((s) => ({ path: `/spot/${s.id}`, priority: '0.8', changefreq: 'weekly' })),
    ...packages.map((p) => ({ path: `/tour/${p.id}`, priority: '0.8', changefreq: 'weekly' })),
    ...posts.map((b) => ({ path: `/blog/${b.id}`, priority: '0.6', changefreq: 'monthly', lastmod: (b.createdAt || '').slice(0, 10) })),
  ];
}
const xmlEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Each URL is listed once; xhtml:link alternates carry the EN/BN hreflang pair
// (Bangla lives on the same URL with ?lang=bn, honoured by the web app).
export function buildSitemapXml(base, entries) {
  const urls = entries.map((e) => {
    const loc = xmlEsc(abs(base, e.path));
    const bn = xmlEsc(`${abs(base, e.path)}?lang=bn`);
    return `  <url><loc>${loc}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}<changefreq>${e.changefreq}</changefreq><priority>${e.priority}</priority>`
      + `<xhtml:link rel="alternate" hreflang="en" href="${loc}"/><xhtml:link rel="alternate" hreflang="bn" href="${bn}"/><xhtml:link rel="alternate" hreflang="x-default" href="${loc}"/></url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
}
export const buildRobotsTxt = (base) => `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /my-bookings\nDisallow: /profile\nDisallow: /book/\n\nSitemap: ${abs(base, '/sitemap.xml')}\n`;
