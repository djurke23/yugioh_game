import { DM_CARDS_LIST } from '@yugioh/shared';

const CACHE_NAME = 'ygo-card-art-cache-v1';

/**
 * Registers the card-art Service Worker (when supported on HTTPS/localhost)
 * and silently warms the browser/WebView image cache for the top starter cards
 * in idle chunks so cards open in ~0 ms on iPhone & Web!
 */
export function initOfflineCardImageCache(): void {
  if (typeof window === 'undefined') return;

  if ('serviceWorker' in navigator && window.location.protocol !== 'capacitor:') {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // ignore SW registration failure in restricted environments
    });
  }

  // Gently warm top 40 signature cards after initial paint so first duel & deck builder feel instant
  const warmTopCards = () => {
    const urls = DM_CARDS_LIST.slice(0, 40)
      .map((c) => c.imageUrl)
      .filter((u): u is string => Boolean(u));

    if ('caches' in window) {
      void caches
        .open(CACHE_NAME)
        .then(async (cache) => {
          for (const url of urls) {
            try {
              const existing = await cache.match(url);
              if (!existing) {
                const res = await fetch(url, { mode: 'no-cors' });
                await cache.put(url, res);
              }
            } catch {
              // ignore individual offline fetch errors
            }
          }
        })
        .catch(() => {});
    } else {
      // Fallback: browser HTTP image cache warm-up
      urls.slice(0, 18).forEach((url, idx) => {
        setTimeout(() => {
          const img = new Image();
          img.src = url;
        }, idx * 120);
      });
    }
  };

  setTimeout(warmTopCards, 2500);
}
