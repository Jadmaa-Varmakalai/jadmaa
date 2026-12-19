# Blog link previews

Public article requests must reach the existing Express backend, including when the
user agent looks like Chrome or is missing. If Bluehost Nginx serves these paths
from the static SPA, proxy `/blog/<slug>` and `/blogs/<slug>` to the same upstream as
`/api/` (preserve the path and query). Keep the article listing and static assets
on their current routes. No database migration is needed.

After rollout, compare the initial HTML for an article using a standard browser
user agent and a WhatsApp user agent. Both must have exactly one `og:image`,
pointing to `/api/blog/<slug>/og-image.jpg`. Fetch the image too: it should be a
public JPEG with the same photo, title and logo used by the site’s article card.
Already-shared messages may retain their existing preview.
