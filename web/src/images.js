import { useEffect, useState } from 'react';

// Photos are embedded as base64 WebP data URIs (one lazy chunk per photo in
// ./images/) so they display on GitHub Pages, where binary image files are
// not present in the repository. Each chunk loads only when its card/hero
// renders, keeping the initial bundle small. SVG scenic art stays behind as
// the placeholder/final fallback.
const loaders = import.meta.glob('./images/*.js');
const cache = {};

export function loadEmbeddedImage(slug) {
  if (!cache[slug]) {
    const load = loaders[`./images/${slug}.js`];
    cache[slug] = load ? load().then((m) => m.default).catch(() => null) : Promise.resolve(null);
  }
  return cache[slug];
}

export function useEmbeddedImage(slug) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let live = true;
    loadEmbeddedImage(slug).then((uri) => { if (live) setSrc(uri); });
    return () => { live = false; };
  }, [slug]);
  return src;
}
