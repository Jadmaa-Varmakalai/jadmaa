import { Request, Response } from 'express';
import { logAdminAction } from '../../utils/audit.js';
import {
  getSiteContentRecord,
  saveSiteContentRecord,
  invalidateSiteContentCache,
} from './siteContent.service.js';
import { invalidateSettingsCache } from '../../services/settingsCache.service.js';

const MAX_PAYLOAD_BYTES = 512 * 1024; // 512 KB cap for site copy JSON

export const getPublicSiteContent = async (_req: Request, res: Response) => {
  try {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    const result = await getSiteContentRecord();
    return res.json({
      success: true,
      data: result.data,
      updatedAt: result.updatedAt,
      source: result.source,
    });
  } catch (err: any) {
    console.error('[SiteContent] GET error:', err);
    return res.status(500).json({
      success: false,
      error: { message: 'Failed to load site content.' },
    });
  }
};

export const updateSiteContent = async (req: Request, res: Response) => {
  try {
    const rawBody = req.body?.data ?? req.body;
    if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
      return res.status(400).json({
        success: false,
        error: { message: 'Invalid site content payload. Expected a JSON object.' },
      });
    }

    const serializedSize = Buffer.byteLength(JSON.stringify(rawBody), 'utf8');
    if (serializedSize > MAX_PAYLOAD_BYTES) {
      return res.status(413).json({
        success: false,
        error: { message: 'Site content payload exceeds maximum allowed size (512 KB).' },
      });
    }

    const result = await saveSiteContentRecord(rawBody);
    invalidateSettingsCache();
    invalidateSiteContentCache();

    // Reload fresh into memory cache
    const actorId = (req as any).user?.id;
    if (actorId) {
      await logAdminAction(
        actorId,
        'UPDATE_SITE_CONTENT',
        'SiteContent',
        'default',
        {
          persistedTo: result.persistedTo,
          syncedToDisk: result.syncedToDisk,
          sections: Object.keys(rawBody),
        },
        req
      ).catch(() => {});
    }

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    return res.json({
      success: true,
      data: result.data,
      updatedAt: result.updatedAt,
      persistedTo: result.persistedTo,
      syncedToDisk: result.syncedToDisk,
    });
  } catch (err: any) {
    console.error('[SiteContent] SAVE error:', err);
    return res.status(500).json({
      success: false,
      error: { message: err?.message || 'Failed to save site content.' },
    });
  }
};
