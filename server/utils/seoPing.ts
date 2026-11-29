/**
 * Non-blocking IndexNow ping helper to notify search engines immediately
 * when a Course, Product, or Blog is created or updated.
 */
export function pingIndexNow(urls: string[]): void {
  if (!urls.length || process.env.NODE_ENV !== 'production') return;

  const payload = {
    host: 'jadmaa.com',
    key: process.env.INDEXNOW_KEY || 'jadmaa-varmakalai-indexnow',
    urlList: urls,
  };

  fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  }).catch(() => {
    // Non-blocking: ignore network errors
  });
}
