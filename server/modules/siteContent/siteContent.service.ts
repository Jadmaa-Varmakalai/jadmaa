import fs from 'fs';
import path from 'path';
import { prisma } from '../../db.js';
import {
  mergeSiteContent,
  sanitizeSiteContentUrls,
  structuredCloneSafe,
  type SiteContent,
} from '../../../src/types/siteContent.js';

const SITE_CONTENT_RECORD_ID = 'default';
const FALLBACK_SETTING_KEY = 'site_content_json';

// Fixed, non-user-controlled config path confined to the repo root
const CONFIG_DIR = path.resolve(process.cwd(), 'config');
const CONFIG_FILE_PATH = path.resolve(CONFIG_DIR, 'siteContent.json');

let cachedContent: { data: SiteContent; updatedAt: string } | null = null;
let cachedAt = 0;
const MEMORY_CACHE_TTL_MS = 1000 * 30; // Short 30s safety cache, invalidated immediately on save

function loadConfigFileDefaults(): SiteContent {
  const raw = fs.readFileSync(CONFIG_FILE_PATH, 'utf-8');
  return JSON.parse(raw) as SiteContent;
}

function writeConfigFileSafely(content: SiteContent): boolean {
  try {
    if (!fs.existsSync(CONFIG_DIR)) {
      fs.mkdirSync(CONFIG_DIR, { recursive: true });
    }
    const serialized = JSON.stringify(content, null, 2) + '\n';
    const tmpPath = path.resolve(CONFIG_DIR, `siteContent.${process.pid}.${Date.now()}.tmp`);
    fs.writeFileSync(tmpPath, serialized, 'utf-8');
    fs.renameSync(tmpPath, CONFIG_FILE_PATH);
    return true;
  } catch (err) {
    console.warn('[SiteContent] Could not sync config/siteContent.json on disk (read-only or restricted FS):', err);
    return false;
  }
}

export function invalidateSiteContentCache(): void {
  cachedContent = null;
  cachedAt = 0;
}

function isMissingTableError(err: any): boolean {
  const code = err?.code;
  const msg = String(err?.message || '');
  return (
    code === 'P2021' ||
    code === 'P2022' ||
    msg.includes('does not exist') ||
    msg.includes('SiteContent')
  );
}

let siteContentTableExists: boolean | null = null;

async function hasSiteContentTable(): Promise<boolean> {
  if (siteContentTableExists !== null) return siteContentTableExists;
  try {
    const rows = await prisma.$queryRaw<Array<{ tbl: string | null }>>`
      SELECT to_regclass('public."SiteContent"')::text AS tbl
    `;
    siteContentTableExists = Boolean(rows?.[0]?.tbl);
  } catch {
    siteContentTableExists = false;
  }
  return siteContentTableExists;
}

export async function getSiteContentRecord(): Promise<{
  data: SiteContent;
  updatedAt: string;
  source: 'database' | 'settings_fallback' | 'config_file';
}> {
  const defaults = loadConfigFileDefaults();

  if (cachedContent && Date.now() - cachedAt < MEMORY_CACHE_TTL_MS) {
    return {
      data: structuredCloneSafe(cachedContent.data),
      updatedAt: cachedContent.updatedAt,
      source: 'database',
    };
  }

  // 1. Primary store: SiteContent table in PostgreSQL (only queried if table exists)
  if (await hasSiteContentTable()) {
    try {
      const row = await prisma.siteContent.findUnique({
        where: { id: SITE_CONTENT_RECORD_ID },
      });

      if (row && row.data) {
        const merged = sanitizeSiteContentUrls(mergeSiteContent(defaults, row.data), defaults);
        const updatedAt = row.updatedAt.toISOString();
        cachedContent = { data: merged, updatedAt };
        cachedAt = Date.now();
        return { data: structuredCloneSafe(merged), updatedAt, source: 'database' };
      }
    } catch (err: any) {
      if (isMissingTableError(err)) {
        siteContentTableExists = false;
      } else {
        console.warn('[SiteContent] Primary table read failed, trying fallback:', err?.message || err);
      }
    }
  }

  // 2. Fallback store: SystemSetting row (handles deployments before `prisma db push`)
  try {
    const fallbackRow = await prisma.systemSetting.findUnique({
      where: { key: FALLBACK_SETTING_KEY },
    });

    if (fallbackRow && fallbackRow.value) {
      const parsed = JSON.parse(fallbackRow.value);
      const merged = sanitizeSiteContentUrls(mergeSiteContent(defaults, parsed), defaults);
      const updatedAt = fallbackRow.updatedAt.toISOString();
      cachedContent = { data: merged, updatedAt };
      cachedAt = Date.now();
      return { data: structuredCloneSafe(merged), updatedAt, source: 'settings_fallback' };
    }
  } catch (err: any) {
    console.warn('[SiteContent] SystemSetting fallback read failed, using config/siteContent.json:', err?.message || err);
  }

  // 3. Canonical repo file fallback
  const sanitizedDefaults = sanitizeSiteContentUrls(defaults, defaults);
  const updatedAt = new Date().toISOString();
  cachedContent = { data: sanitizedDefaults, updatedAt };
  cachedAt = Date.now();
  return { data: structuredCloneSafe(sanitizedDefaults), updatedAt, source: 'config_file' };
}

export async function saveSiteContentRecord(incomingPayload: unknown): Promise<{
  data: SiteContent;
  updatedAt: string;
  persistedTo: 'database' | 'settings_fallback';
  syncedToDisk: boolean;
}> {
  if (!incomingPayload || typeof incomingPayload !== 'object' || Array.isArray(incomingPayload)) {
    throw new Error('Site content payload must be a JSON object.');
  }

  const defaults = loadConfigFileDefaults();
  const merged = sanitizeSiteContentUrls(mergeSiteContent(defaults, incomingPayload), defaults);

  let updatedAt = new Date().toISOString();
  let persistedTo: 'database' | 'settings_fallback' = 'settings_fallback';

  if (await hasSiteContentTable()) {
    try {
      const saved = await prisma.siteContent.upsert({
        where: { id: SITE_CONTENT_RECORD_ID },
        update: { data: merged as any },
        create: { id: SITE_CONTENT_RECORD_ID, data: merged as any },
      });
      updatedAt = saved.updatedAt.toISOString();
      persistedTo = 'database';
    } catch (err: any) {
      if (!isMissingTableError(err)) {
        throw err;
      }
      siteContentTableExists = false;
    }
  }

  if (persistedTo !== 'database') {
    const savedSetting = await prisma.systemSetting.upsert({
      where: { key: FALLBACK_SETTING_KEY },
      update: {
        value: JSON.stringify(merged),
        description: 'Canonical full-site JSON content backup',
      },
      create: {
        key: FALLBACK_SETTING_KEY,
        value: JSON.stringify(merged),
        description: 'Canonical full-site JSON content backup',
      },
    });
    updatedAt = savedSetting.updatedAt.toISOString();
    persistedTo = 'settings_fallback';
  }

  // Also keep SystemSetting backup in sync when primary table succeeds (non-blocking)
  if (persistedTo === 'database') {
    prisma.systemSetting
      .upsert({
        where: { key: FALLBACK_SETTING_KEY },
        update: { value: JSON.stringify(merged) },
        create: {
          key: FALLBACK_SETTING_KEY,
          value: JSON.stringify(merged),
          description: 'Canonical full-site JSON content mirror',
        },
      })
      .catch(() => {});
  }

  // Sync canonical repo config/siteContent.json on disk when writable
  const syncedToDisk = writeConfigFileSafely(merged);

  // Immediately update/invalidate server cache so live reads reflect changes instantly
  cachedContent = { data: structuredCloneSafe(merged), updatedAt };
  cachedAt = Date.now();

  return {
    data: merged,
    updatedAt,
    persistedTo,
    syncedToDisk,
  };
}
