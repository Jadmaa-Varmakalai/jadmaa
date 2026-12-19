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

The backend and Nginx must reference the same live frontend build. Express
prefers `/var/www/jadmaa/frontend/index.html` over its local `dist/index.html`.
If the production document root differs, set `JADMAA_FRONTEND_INDEX` to the
actual live index path and restart the backend. When deploying, confirm every
JS/CSS URL in the article HTML returns 200 and matches the current homepage build.
