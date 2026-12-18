# Search index rollout (JADMAA)

The URL shown in search should be the published detail page, not the homepage.
This change aligns product canonicals with the store's `/products/:slug` links,
keeps course and blog detail URLs in the XML sitemap, and adds public image URLs
to their detail pages' sitemap entries. About uses the existing founder/mentor
photo for its visible image, open graph preview and primary image metadata.

## Before any production release

1. Confirm the public hostname used in `FRONTEND_URL` is the canonical site
   host. Check the Bluehost edge routes `/robots.txt`, `/sitemap.xml` and
   the retired `/faq`, `/careers` and `/online-course` paths to the Node
   service rather than the static SPA fallback. Keep normal APIs and assets
   routed as before. Keep the search crawler-rendering route in effect.
2. Check one published product, one blog, one course, About, and each legacy
   pattern at the public edge. Verify that a known migrated course redirects
   only if its exact successor is confirmed; removed FAQs/careers should
   return 410, unmatched old classes 404, and all published detail pages
   should show their own content and canonical URL. Fetch the mapped image
   URLs without credentials. Do not rename or remove old asset files solely
   for SEO.
3. After the site is live and verified, submit the current sitemap through
   the verified Google Search Console property. Inspect and, if needed,
   request indexing for the About page and the exact rare-books detail URL.
   Track Page Indexing and crawl results instead of repeatedly submitting.
   Search may take time to replace old records. Google chooses which result,
   snippet and thumbnail to show; none are guaranteed.
