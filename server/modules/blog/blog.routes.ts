import { Router } from 'express';
import { getBlogs, getBlogBySlug, createBlog, updateBlog, deleteBlog, getOptimizedImage, updateBlogThumbnail, getBlogOgImage } from './blog.controller.js';
import { authenticate, optionalAuthenticate, requireAdmin } from '../../middleware/auth.middleware.js';

const router = Router();

// High-performance image optimization endpoint (must come before /:slug)
router.get('/optimized-image', getOptimizedImage);
// Dynamic 4:3 OpenGraph preview card endpoint
router.get('/og-image/:slug', getBlogOgImage);

router.get('/', optionalAuthenticate, getBlogs);
router.get('/:slug', optionalAuthenticate, getBlogBySlug);
router.put('/:id/thumbnail', authenticate, requireAdmin, updateBlogThumbnail);
router.patch('/:id/thumbnail', authenticate, requireAdmin, updateBlogThumbnail);
router.post('/', authenticate, requireAdmin, createBlog);
router.put('/:id', authenticate, requireAdmin, updateBlog);
router.delete('/:id', authenticate, requireAdmin, deleteBlog);

export default router;
