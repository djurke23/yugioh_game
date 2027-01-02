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

/**
 * 1-Click Full Catalog Offline HD Cache (for 100% offline iPhone / airplane play!).
 * Downloads and caches all 271+ card artworks in parallel batches of 8 with live progress.
 */
export async function cacheAllCatalogCards(
  onProgress?: (done: number, total: number) => void,
): Promise<{ cached: number; total: number }> {
  const urls = Array.from(
    new Set(
      DM_CARDS_LIST.map((c) => c.imageUrl).filter((u): u is string => Boolean(u)),
    ),
  );
  const total = urls.length;
  let done = 0;
  onProgress?.(0, total);

  if (typeof window === 'undefined') return { cached: 0, total };

  const cache = 'caches' in window ? await caches.open(CACHE_NAME).catch(() => null) : null;
  const BATCH = 8;

  for (let i = 0; i < urls.length; i += BATCH) {
    const slice = urls.slice(i, i + BATCH);
    await Promise.all(
      slice.map(async (url) => {
        try {
          if (cache) {
            const hit = await cache.match(url);
            if (!hit) {
              const res = await fetch(url, { mode: 'no-cors' });
              await cache.put(url, res);
            }
          } else {
            await new Promise<void>((resolve) => {
              const img = new Image();
              img.onload = () => resolve();
              img.onerror = () => resolve();
              img.src = url;
            });
          }
        } catch {
          // continue on individual error
        } finally {
          done += 1;
          onProgress?.(done, total);
        }
      }),
    );
  }

  return { cached: done, total };
}
