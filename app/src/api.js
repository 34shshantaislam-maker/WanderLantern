
import { SPOTS, PACKAGES, BLOG, OFFERS, REVIEWS, spotById } from './seed';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, '');
export const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL || '').replace(/\/$/, '');
// Photos load from the remote source first: the deployed website when
// EXPO_PUBLIC_SITE_URL is set, otherwise the GitHub repo. If the remote
// photo cannot load, components fall back to the embedded copy.
export const IMAGE_BASE_URL = (
  process.env.EXPO_PUBLIC_IMAGE_BASE_URL
  || (SITE_URL ? `${SITE_URL}/images` : 'https://raw.githubusercontent.com/34shshantaislam-maker/WanderLantern/main/web/public/images')
).replace(/\/$/, '');
export const spotImageUrl = (spotId) => `${IMAGE_BASE_URL}/spots/${spotId}.webp`;
export const heroImageUrl = () => `${IMAGE_BASE_URL}/hero.webp`;

let authToken = null;
export const setAuthToken = (token) => { authToken = token; };

export class ApiError extends Error {
  constructor(message, status, data) { super(message); this.status = status; this.data = data; }
}

export async function api(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeout || 12000);
  try {
    const res = await fetch(API_URL + path, {
      method: options.method || 'GET',
      headers: {
        'content-type': 'application/json',
        ...(authToken ? { authorization: `Bearer ${authToken}` } : {}),
        ...(options.headers || {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(data.error || `Request failed (${res.status})`, res.status, data);
    return data;
  } finally { clearTimeout(timer); }
}

// Catalog loading with offline seed fallback. Returns {spots, tours, online}.
export async function loadCatalog() {
  try {
    const [spots, tours] = await Promise.all([api('/api/spots'), api('/api/tours')]);
    if (Array.isArray(spots) && spots.length && Array.isArray(tours) && tours.length) {
      return { spots, tours, online: true };
    }
    throw new Error('empty catalog');
  } catch {
    return {
      spots: SPOTS.map((s) => ({ ...s, active: true })),
      tours: PACKAGES.map((p) => ({ ...p, active: true, spot: spotById(p.spotId) })),
      online: false,
    };
  }
}

export const seedContent = () => ({
  blog: BLOG.map((b) => ({ ...b, kind: 'blog' })),
  offers: OFFERS,
  reviews: REVIEWS,
});

export async function loadWeather(spot) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${spot.lat}&longitude=${spot.lon}&current=temperature_2m,weather_code,wind_speed_10m&timezone=Asia%2FDhaka`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('weather unavailable');
  const data = await res.json();
  return data.current;
}
