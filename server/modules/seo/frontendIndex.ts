import fs from 'node:fs';
import path from 'node:path';

export function resolveFrontendIndex(
  cwd = process.cwd(),
  liveIndex = process.env.JADMAA_FRONTEND_INDEX || '/var/www/jadmaa/frontend/index.html',
) {
  // The public document root contains the hashed JS/CSS which the client will
  // actually request. A stale backend dist/index.html must never take priority.
  return [liveIndex, path.resolve(cwd, 'dist/index.html'), path.resolve(cwd, 'index.html')]
    .find(file => fs.statSync(file, { throwIfNoEntry: false })?.isFile());
}
