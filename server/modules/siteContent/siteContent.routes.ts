import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth.middleware.js';
import { getPublicSiteContent, updateSiteContent } from './siteContent.controller.js';

const router = Router();

// Public read endpoint: GET /api/v1/site-content
router.get('/', getPublicSiteContent);

// Admin write endpoint: PUT /api/v1/site-content
router.put('/', authenticate, requireAdmin, updateSiteContent);

export const adminSiteContentRouter = Router();
adminSiteContentRouter.get('/', authenticate, requireAdmin, getPublicSiteContent);
adminSiteContentRouter.patch('/', authenticate, requireAdmin, updateSiteContent);
adminSiteContentRouter.put('/', authenticate, requireAdmin, updateSiteContent);

export default router;
