export const SITE = {
  name: 'WanderLantern',
  tagline: 'Book tours easily at best price',
  phone: '01568244774',
  phoneHref: 'tel:+8801568244774',
  email: '34sh.shantaislam@gmail.com',
  address: 'Dhaka, Bangladesh',
  facebook: 'https://facebook.com/wanderlantern',
  instagram: 'https://instagram.com/wanderlantern',
  apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:4000',
  // Social login is config-ready: set these (free app IDs) to enable the buttons.
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
  facebookAppId: import.meta.env.VITE_FACEBOOK_APP_ID || '',
  // Google Analytics measurement ID (G-XXXX). Empty = no tracking script at all.
  gaId: import.meta.env.VITE_GA_ID || '',
  // Public site origin for canonical/OG URLs. Set VITE_SITE_URL after the
  // domain is connected; defaults to the target domain.
  siteUrl: import.meta.env.VITE_SITE_URL || 'https://wanderlantern.com',
  turnstileSiteKey: import.meta.env.VITE_TURNSTILE_SITE_KEY || '',
  hcaptchaSiteKey: import.meta.env.VITE_HCAPTCHA_SITE_KEY || '',
};
export const fmtBDT = (n) => '৳' + Math.round(n).toLocaleString('en-IN');
