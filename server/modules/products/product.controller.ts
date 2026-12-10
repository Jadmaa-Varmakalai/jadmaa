import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { prisma } from '../../db.js';
import { generateSeoSlug, getUniqueSlug } from '../../utils/slugify.js';

const slugify = (text: string) => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

const getStockStatus = (stockQuantity: number, lowStockThreshold: number = 5) => {
  if (stockQuantity <= 0) return 'OUT_OF_STOCK';
  if (stockQuantity <= lowStockThreshold) return 'LOW_STOCK';
  return 'IN_STOCK';
};

/**
 * Public: Get products for store browsing
 */
export const getProducts = async (req: Request, res: Response) => {
  try {
    const {
      search,
      category,
      minPrice,
      maxPrice,
      inStockOnly,
      sort = 'featured',
      page = '1',
      limit = '20',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const where: any = {
      isActive: true,
      category: {
        isActive: true,
      },
    };

    if (search && typeof search === 'string' && search.trim()) {
      const q = search.trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { sku: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (category && typeof category === 'string' && category.trim()) {
      where.category = {
        OR: [{ slug: category.trim() }, { id: category.trim() }],
        isActive: true,
      };
    }

    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = parseFloat(minPrice as string);
      if (maxPrice) where.price.lte = parseFloat(maxPrice as string);
    }

    if (inStockOnly === 'true') {
      where.stockQuantity = { gt: 0 };
    }

    let orderBy: any = { createdAt: 'desc' };
    if (sort === 'price_asc') {
      orderBy = { price: 'asc' };
    } else if (sort === 'price_desc') {
      orderBy = { price: 'desc' };
    } else if (sort === 'name_asc') {
      orderBy = { name: 'asc' };
    } else if (sort === 'newest') {
      orderBy = { createdAt: 'desc' };
    }

    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        skip,
        take: limitNum,
        orderBy,
        include: {
          category: {
            select: { id: true, name: true, slug: true },
          },
        },
      }),
    ]);

    const enriched = products.map((p) => {
      const stockStatus = getStockStatus(p.stockQuantity, p.lowStockThreshold);
      const discountPercentage =
        p.compareAtPrice && p.compareAtPrice > p.price
          ? Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100)
          : 0;

      return {
        ...p,
        stockStatus,
        discountPercentage,
      };
    });

    return res.status(200).json({
      success: true,
      data: enriched,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err: any) {
    console.error('[Products:getProducts:Error]', err);
    return res.status(500).json({ success: false, error: { message: err?.message || 'Failed to fetch products' } });
  }
};

/**
 * Public: Get single product by slug or ID
 */
export const getProductBySlug = async (req: Request, res: Response) => {
  try {
    const slug = String(req.params.slug);

    const product = await prisma.product.findFirst({
      where: {
        OR: [{ slug }, { id: slug }],
      },
      include: {
        category: true,
      },
    });

    if (!product) {
      return res.status(404).json({ success: false, error: { message: 'Product not found' } });
    }

    const stockStatus = getStockStatus(product.stockQuantity, product.lowStockThreshold);
    const discountPercentage =
      product.compareAtPrice && product.compareAtPrice > product.price
        ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
        : 0;

    // Fetch up to 4 related products in the same category
    const relatedProducts = await prisma.product.findMany({
      where: {
        categoryId: product.categoryId,
        id: { not: product.id },
        isActive: true,
      },
      take: 4,
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        compareAtPrice: true,
        images: true,
        stockQuantity: true,
        lowStockThreshold: true,
      },
    });

    return res.status(200).json({
      success: true,
      data: {
        ...product,
        stockStatus,
        discountPercentage,
        relatedProducts: relatedProducts.map((rp) => ({
          ...rp,
          stockStatus: getStockStatus(rp.stockQuantity, rp.lowStockThreshold),
        })),
      },
    });
  } catch (err: any) {
    console.error('[Products:getProductBySlug:Error]', err);
    return res.status(500).json({ success: false, error: { message: err?.message || 'Failed to fetch product' } });
  }
};

/**
 * Admin: Get all products with inventory summary and filters
 */
export const adminGetProducts = async (req: Request, res: Response) => {
  try {
    const { search, categoryId, status, lowStockOnly, page = '1', limit = '50' } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const where: any = {};

    if (search && typeof search === 'string' && search.trim()) {
      const q = search.trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { sku: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (categoryId && typeof categoryId === 'string' && categoryId.trim()) {
      where.categoryId = categoryId.trim();
    }

    if (status === 'active') {
      where.isActive = true;
    } else if (status === 'inactive') {
      where.isActive = false;
    }

    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { updatedAt: 'desc' },
        include: {
          category: {
            select: { id: true, name: true, slug: true },
          },
          _count: {
            select: {
              orderItems: true,
              inventoryTransactions: true,
            },
          },
        },
      }),
    ]);

    let enriched = products.map((p) => {
      const stockStatus = getStockStatus(p.stockQuantity, p.lowStockThreshold);
      const isLowStock = p.stockQuantity <= p.lowStockThreshold;
      return {
        ...p,
        stockStatus,
        isLowStock,
      };
    });

    if (lowStockOnly === 'true') {
      enriched = enriched.filter((p) => p.isLowStock);
    }

    return res.status(200).json({
      success: true,
      data: enriched,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err: any) {
    console.error('[Products:adminGetProducts:Error]', err);
    return res.status(500).json({ success: false, error: { message: err?.message || 'Failed to fetch admin products' } });
  }
};

/**
 * Admin: Get single product by ID
 */
export const adminGetProductById = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
      },
    });

    if (!product) {
      return res.status(404).json({ success: false, error: { message: 'Product not found' } });
    }

    const stockStatus = getStockStatus(product.stockQuantity, product.lowStockThreshold);
    return res.status(200).json({
      success: true,
      data: {
        ...product,
        stockStatus,
      },
    });
  } catch (err: any) {
    console.error('[Products:adminGetProductById:Error]', err);
    return res.status(500).json({ success: false, error: { message: err?.message || 'Failed to fetch product' } });
  }
};

/**
 * Admin: Create product with initial inventory logging
 */
export const createProduct = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const {
      name,
      slug,
      metaTitle,
      metaDesc,
      keywords,
      description,
      categoryId,
      price,
      compareAtPrice,
      images,
      sku,
      stockQuantity = 0,
      lowStockThreshold = 5,
      isActive = true,
      productType = 'PHYSICAL',
      isDigital = false,
      downloadUrl = null,
      driveFileUrl = null,
      externalUrl = null,
      ctaLabel = null,
      shippingNote = null,
      fileType = null,
      fileSize = null,
      fileName = null,
    } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ success: false, error: { message: 'Product name is required' } });
    }

    const isExternalDigital = productType === 'DIGITAL_EXTERNAL';
    const numPrice = isExternalDigital ? 0 : parseFloat(price);
    if (!isExternalDigital && (isNaN(numPrice) || numPrice < 0)) {
      return res.status(400).json({ success: false, error: { message: 'Valid positive price is required' } });
    }

    const initialStock = isExternalDigital ? 0 : Math.max(0, parseInt(stockQuantity, 10) || 0);
    const threshold = Math.max(0, parseInt(lowStockThreshold, 10) || 5);

    // Auto-resolve or create category if needed
    let targetCategoryId = categoryId;
    if (targetCategoryId) {
      const exists = await prisma.productCategory.findUnique({ where: { id: targetCategoryId } });
      if (!exists) targetCategoryId = null;
    }
    if (!targetCategoryId) {
      let defaultCat = await prisma.productCategory.findFirst();
      if (!defaultCat) {
        defaultCat = await prisma.productCategory.create({
          data: {
            name: 'General Equipment',
            slug: 'general-equipment',
            description: 'Martial arts gear and equipment',
            isActive: true,
          },
        });
      }
      targetCategoryId = defaultCat.id;
    }

    // Auto-resolve unique SEO slug
    const baseSlug = generateSeoSlug(name, slug);
    const finalSlug = await getUniqueSlug(prisma.product, baseSlug);

    // Auto-resolve SEO metadata
    const finalMetaTitle = metaTitle?.trim() || `${name.trim()} | JADMAA`;
    const finalMetaDesc =
      metaDesc?.trim() ||
      description?.trim().slice(0, 160) ||
      `Buy ${name.trim()} at JADMAA. Authentic traditional products and wellness materials.`;
    const finalKeywords =
      keywords?.trim() ||
      `${name.trim().toLowerCase()}, buy ${name.trim().toLowerCase()}, jadmaa products, traditional store`;

    // Auto-resolve unique SKU
    let baseSku = (sku || `SKU-${Date.now().toString().slice(-6)}`).toUpperCase().trim();
    let finalSku = baseSku;
    while (await prisma.product.findUnique({ where: { sku: finalSku } })) {
      finalSku = `${baseSku}-${Math.floor(100 + Math.random() * 900)}`;
    }

    const cleanImages = Array.isArray(images) ? images.filter((img: any) => typeof img === 'string' && img.trim()) : [];

    // Atomic transaction for Product and Initial Stock Transaction
    const product = await prisma.$transaction(async (tx) => {
      const newProd = await tx.product.create({
        data: {
          name: name.trim(),
          slug: finalSlug,
          metaTitle: finalMetaTitle,
          metaDesc: finalMetaDesc,
          keywords: finalKeywords,
          description: description?.trim() || '',
          categoryId: targetCategoryId,
          price: numPrice,
          compareAtPrice: compareAtPrice ? parseFloat(compareAtPrice) : null,
          images: cleanImages,
          sku: finalSku,
          stockQuantity: initialStock,
          lowStockThreshold: threshold,
          isActive: Boolean(isActive),
          productType: ['PHYSICAL', 'DIGITAL_DIRECT', 'DIGITAL_EXTERNAL'].includes(productType) ? productType : (isDigital ? 'DIGITAL_DIRECT' : 'PHYSICAL'),
          isDigital: Boolean(isDigital || productType === 'DIGITAL_DIRECT' || productType === 'DIGITAL_EXTERNAL'),
          downloadUrl: downloadUrl ? downloadUrl.trim() : (driveFileUrl ? driveFileUrl.trim() : null),
          driveFileUrl: driveFileUrl ? driveFileUrl.trim() : (downloadUrl ? downloadUrl.trim() : null),
          externalUrl: externalUrl ? externalUrl.trim() : null,
          ctaLabel: ctaLabel ? ctaLabel.trim() : null,
          shippingNote: shippingNote ? shippingNote.trim() : null,
          fileType: fileType ? fileType.trim().toLowerCase() : null,
          fileSize: fileSize ? fileSize.trim() : null,
          fileName: fileName ? fileName.trim() : null,
        },
        include: {
          category: true,
        },
      });

      if (initialStock > 0) {
        await tx.inventoryTransaction.create({
          data: {
            productId: newProd.id,
            transactionType: 'STOCK_ADDITION',
            quantityChanged: initialStock,
            previousStock: 0,
            updatedStock: initialStock,
            reason: 'Initial stock on product creation',
            performedBy: user?.name || user?.email || 'Admin',
          },
        });
      }

      return newProd;
    });

    return res.status(201).json({ success: true, data: product });
  } catch (err: any) {
    console.error('[Products:createProduct:Error]', err);
    return res.status(500).json({ success: false, error: { message: err?.message || 'Failed to create product' } });
  }
};

/**
 * Admin: Update product details
 */
export const updateProduct = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const id = String(req.params.id);
    const {
      name,
      slug,
      metaTitle,
      metaDesc,
      keywords,
      description,
      categoryId,
      price,
      compareAtPrice,
      images,
      sku,
      stockQuantity,
      lowStockThreshold,
      isActive,
      isDigital,
      downloadUrl,
      fileType,
      fileSize,
      fileName,
    } = req.body;

    const existing = await prisma.product.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({ success: false, error: { message: 'Product not found' } });
    }

    let finalSlug = existing.slug;
    if (slug && slug !== existing.slug) {
      const base = generateSeoSlug(name ?? existing.name, slug);
      finalSlug = await getUniqueSlug(prisma.product, base, id);
    }

    let finalSku = existing.sku;
    if (sku && sku.toUpperCase().trim() !== existing.sku) {
      finalSku = sku.toUpperCase().trim();
      const duplicateSku = await prisma.product.findUnique({ where: { sku: finalSku } });
      if (duplicateSku && duplicateSku.id !== id) {
        return res.status(400).json({ success: false, error: { message: 'SKU already taken' } });
      }
    }

    if (categoryId && categoryId !== existing.categoryId) {
      const cat = await prisma.productCategory.findUnique({ where: { id: categoryId } });
      if (!cat) {
        return res.status(400).json({ success: false, error: { message: 'Category not found' } });
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      // Check if stockQuantity is being updated manually
      let stockUpdate = undefined;
      if (stockQuantity !== undefined) {
        const newStock = Math.max(0, parseInt(stockQuantity, 10));
        if (newStock !== existing.stockQuantity) {
          const diff = newStock - existing.stockQuantity;
          await tx.inventoryTransaction.create({
            data: {
              productId: id,
              transactionType: 'MANUAL_ADJUSTMENT',
              quantityChanged: diff,
              previousStock: existing.stockQuantity,
              updatedStock: newStock,
              reason: 'Manual stock adjustment via product edit',
              performedBy: user?.name || user?.email || 'Admin',
            },
          });
          stockUpdate = newStock;
        }
      }

      return await tx.product.update({
        where: { id },
        data: {
          name: name !== undefined ? name.trim() : undefined,
          slug: finalSlug,
          metaTitle: metaTitle !== undefined ? (metaTitle ? metaTitle.trim() : null) : undefined,
          metaDesc: metaDesc !== undefined ? (metaDesc ? metaDesc.trim() : null) : undefined,
          keywords: keywords !== undefined ? (keywords ? keywords.trim() : null) : undefined,
          description: description !== undefined ? description.trim() : undefined,
          categoryId: categoryId !== undefined ? categoryId : undefined,
          price: price !== undefined ? parseFloat(price) : undefined,
          compareAtPrice: compareAtPrice !== undefined ? (compareAtPrice ? parseFloat(compareAtPrice) : null) : undefined,
          images: Array.isArray(images) ? images : undefined,
          sku: finalSku,
          stockQuantity: stockUpdate !== undefined ? stockUpdate : undefined,
          lowStockThreshold: lowStockThreshold !== undefined ? Math.max(0, parseInt(lowStockThreshold, 10)) : undefined,
          isActive: isActive !== undefined ? Boolean(isActive) : undefined,
          productType: req.body.productType !== undefined ? req.body.productType : undefined,
          isDigital: isDigital !== undefined ? Boolean(isDigital) : undefined,
          downloadUrl: downloadUrl !== undefined ? (downloadUrl ? downloadUrl.trim() : null) : undefined,
          driveFileUrl: req.body.driveFileUrl !== undefined ? (req.body.driveFileUrl ? String(req.body.driveFileUrl).trim() : null) : undefined,
          externalUrl: req.body.externalUrl !== undefined ? (req.body.externalUrl ? String(req.body.externalUrl).trim() : null) : undefined,
          ctaLabel: req.body.ctaLabel !== undefined ? (req.body.ctaLabel ? String(req.body.ctaLabel).trim() : null) : undefined,
          shippingNote: req.body.shippingNote !== undefined ? (req.body.shippingNote ? String(req.body.shippingNote).trim() : null) : undefined,
          fileType: fileType !== undefined ? (fileType ? fileType.trim().toLowerCase() : null) : undefined,
          fileSize: fileSize !== undefined ? (fileSize ? fileSize.trim() : null) : undefined,
          fileName: fileName !== undefined ? (fileName ? fileName.trim() : null) : undefined,
        },
        include: {
          category: true,
        },
      });
    });

    return res.status(200).json({ success: true, data: updated });
  } catch (err: any) {
    console.error('[Products:updateProduct:Error]', err);
    return res.status(500).json({ success: false, error: { message: err?.message || 'Failed to update product' } });
  }
};

/**
 * Admin: Delete product
 */
export const deleteProduct = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);

    const existing = await prisma.product.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({ success: false, error: { message: 'Product not found' } });
    }

    // Clean up dependent inventory transactions
    await prisma.inventoryTransaction.deleteMany({
      where: { productId: id },
    });

    // Detach from any order items (snapshot data remains preserved)
    await prisma.orderItem.updateMany({
      where: { productId: id },
      data: { productId: null },
    });

    // Delete the product permanently
    await prisma.product.delete({
      where: { id },
    });

    return res.status(200).json({ success: true, message: `Product "${existing.name}" successfully deleted` });
  } catch (err: any) {
    console.error('[Products:deleteProduct:Error]', err);
    return res.status(500).json({ success: false, error: { message: err?.message || 'Failed to delete product' } });
  }
};

/**
 * Check if the current user has access to download the digital product
 */
export const checkProductAccess = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const user = (req as any).user;

    const product = await prisma.product.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
      },
      select: {
        id: true,
        name: true,
        isDigital: true,
        fileType: true,
        fileSize: true,
        fileName: true,
      },
    });

    if (!product) {
      return res.status(404).json({ success: false, error: { message: 'Product not found' } });
    }

    if (!product.isDigital) {
      return res.status(200).json({
        success: true,
        data: {
          hasAccess: false,
          isDigital: false,
        },
      });
    }

    if (!user || !user.id) {
      return res.status(200).json({
        success: true,
        data: {
          hasAccess: false,
          isDigital: true,
          fileName: product.fileName,
          fileType: product.fileType,
          fileSize: product.fileSize,
        },
      });
    }

    // Admins always have access
    if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
      return res.status(200).json({
        success: true,
        data: {
          hasAccess: true,
          isAdmin: true,
          isDigital: true,
          fileName: product.fileName,
          fileType: product.fileType,
          fileSize: product.fileSize,
        },
      });
    }

    // Check if user has an order with SUCCESS paymentStatus containing this product
    const orderItem = await prisma.orderItem.findFirst({
      where: {
        productId: product.id,
        order: {
          userId: user.id,
          paymentStatus: 'SUCCESS',
        },
      },
    });

    return res.status(200).json({
      success: true,
      data: {
        hasAccess: Boolean(orderItem),
        isDigital: true,
        fileName: product.fileName,
        fileType: product.fileType,
        fileSize: product.fileSize,
      },
    });
  } catch (err: any) {
    console.error('[Products:checkProductAccess:Error]', err);
    return res.status(500).json({ success: false, error: { message: err?.message || 'Failed to check access' } });
  }
};

/**
 * Download product file
 */
export const downloadProductFile = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const user = (req as any).user;

    if (!user || !user.id) {
      return res.status(401).json({ success: false, error: { message: 'Authentication required to download this asset.' } });
    }

    const product = await prisma.product.findFirst({
      where: {
        OR: [{ id }, { slug: id }],
      },
    });

    if (!product) {
      return res.status(404).json({ success: false, error: { message: 'Product not found' } });
    }

    if (!product.isDigital) {
      return res.status(400).json({ success: false, error: { message: 'This item is not a digital downloadable product.' } });
    }

    const isAdmin = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN';

    if (!isAdmin) {
      const orderItem = await prisma.orderItem.findFirst({
        where: {
          productId: product.id,
          order: {
            userId: user.id,
            paymentStatus: 'SUCCESS',
          },
        },
      });

      if (!orderItem) {
        return res.status(403).json({
          success: false,
          error: { message: 'You have not purchased this eBook yet. Please complete checkout to download.' },
        });
      }
    }

    if (!product.downloadUrl) {
      return res.status(404).json({
        success: false,
        error: { message: 'The digital download file has not been uploaded yet. Please contact support.' },
      });
    }

    const downloadTarget = product.downloadUrl.trim();

    // If external URL (Google Drive, Cloud Storage, S3, Dropbox, etc.)
    if (downloadTarget.startsWith('http://') || downloadTarget.startsWith('https://')) {
      return res.redirect(downloadTarget);
    }

    // Local file delivery
    const sanitizedRelative = downloadTarget.replace(/^\/+/, '');
    const cleanFilename = sanitizedRelative.replace(/^uploads\/?/, '');

    const candidates = [
      path.join('/opt/jadmaa/uploads', cleanFilename),
      path.join('/opt/jadmaa/uploads', sanitizedRelative),
      path.join(process.cwd(), 'public', sanitizedRelative),
      path.join(process.cwd(), sanitizedRelative),
      path.join(process.cwd(), 'uploads', cleanFilename),
    ];
    if (process.env.UPLOADS_DIR) {
      candidates.unshift(path.join(process.env.UPLOADS_DIR, cleanFilename));
      candidates.unshift(path.join(process.env.UPLOADS_DIR, sanitizedRelative));
    }

    let resolvedPath: string | null = null;
    for (const cand of candidates) {
      if (fs.existsSync(cand)) {
        resolvedPath = cand;
        break;
      }
    }

    if (resolvedPath) {
      const exportName = product.fileName || path.basename(resolvedPath);
      return res.download(resolvedPath, exportName);
    }

    return res.status(404).json({
      success: false,
      error: { message: 'File asset is currently unavailable on server. Please contact support.' },
    });
  } catch (err: any) {
    console.error('[Products:downloadProductFile:Error]', err);
    return res.status(500).json({ success: false, error: { message: err?.message || 'Download failed' } });
  }
};

/**
 * Admin: Upload eBook / digital file (.rar, .zip, .pdf)
 */
export const adminUploadEbookFile = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    if (!user || (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN')) {
      return res.status(403).json({ success: false, error: { message: 'Admin access required' } });
    }

    const baseUploadsDir = process.env.UPLOADS_DIR && fs.existsSync(process.env.UPLOADS_DIR)
      ? process.env.UPLOADS_DIR
      : fs.existsSync('/opt/jadmaa/uploads')
        ? '/opt/jadmaa/uploads'
        : path.join(process.cwd(), 'public', 'uploads');
    const uploadsDir = path.join(baseUploadsDir, 'ebooks');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // Check if JSON body with base64 data
    if (req.body && req.body.fileData) {
      const { fileData, filename, fileSize } = req.body;
      const cleanName = (filename || `ebook_${Date.now()}.rar`).replace(/[^a-zA-Z0-9._-]/g, '_');
      const targetExt = path.extname(cleanName).toLowerCase().replace('.', '');
      if (!['rar', 'zip', 'pdf'].includes(targetExt)) {
        return res.status(400).json({ success: false, error: { message: 'Only .rar, .zip, and .pdf formats are permitted.' } });
      }

      const match = fileData.match(/^data:application\/([a-zA-Z0-9+.-]+);base64,(.+)$/) || fileData.match(/^data:[^;]+;base64,(.+)$/);
      const base64Content = match ? match[match.length - 1] : fileData;
      const fileBuffer = Buffer.from(base64Content, 'base64');
      const finalFileName = `${Date.now()}_${cleanName}`;
      const filePath = path.join(uploadsDir, finalFileName);
      fs.writeFileSync(filePath, fileBuffer);

      const sizeStr = fileSize || (fileBuffer.length > 1024 * 1024 * 1024
        ? `${(fileBuffer.length / (1024 * 1024 * 1024)).toFixed(2)} GB`
        : `${(fileBuffer.length / (1024 * 1024)).toFixed(2)} MB`);

      return res.status(200).json({
        success: true,
        data: {
          fileUrl: `/uploads/ebooks/${finalFileName}`,
          fileName: cleanName,
          fileSize: sizeStr,
          fileType: targetExt,
        },
      });
    }

    // Streaming body with x-filename header
    const rawFileName = (req.headers['x-filename'] as string) || (req.query.filename as string);
    if (rawFileName) {
      const cleanName = decodeURIComponent(rawFileName).replace(/[^a-zA-Z0-9._-]/g, '_');
      const targetExt = path.extname(cleanName).toLowerCase().replace('.', '');
      if (!['rar', 'zip', 'pdf'].includes(targetExt)) {
        return res.status(400).json({ success: false, error: { message: 'Only .rar, .zip, and .pdf formats are permitted.' } });
      }

      const finalFileName = `${Date.now()}_${cleanName}`;
      const filePath = path.join(uploadsDir, finalFileName);
      const writeStream = fs.createWriteStream(filePath);

      let bytesReceived = 0;
      req.on('data', (chunk) => {
        bytesReceived += chunk.length;
      });

      req.pipe(writeStream);

      writeStream.on('finish', () => {
        const sizeStr = bytesReceived > 1024 * 1024 * 1024
          ? `${(bytesReceived / (1024 * 1024 * 1024)).toFixed(2)} GB`
          : `${(bytesReceived / (1024 * 1024)).toFixed(2)} MB`;

        return res.status(200).json({
          success: true,
          data: {
            fileUrl: `/uploads/ebooks/${finalFileName}`,
            fileName: cleanName,
            fileSize: sizeStr,
            fileType: targetExt,
          },
        });
      });

      writeStream.on('error', (err) => {
        console.error('[UploadEbook:StreamError]', err);
        return res.status(500).json({ success: false, error: { message: 'File upload stream failed' } });
      });

      return;
    }

    return res.status(400).json({ success: false, error: { message: 'No file data or filename provided.' } });
  } catch (err: any) {
    console.error('[Products:adminUploadEbookFile:Error]', err);
    return res.status(500).json({ success: false, error: { message: err?.message || 'Upload failed' } });
  }
};

/**
 * Fetch metadata (title, coverImage, description) from an external Amazon/Kindle/book URL
 * Protected against SSRF (https:// only, blocks private/loopback IPs)
 */
export const fetchLinkMetadata = async (req: Request, res: Response) => {
  try {
    const { url } = req.body || {};
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ success: false, error: { message: 'Valid HTTPS URL is required.' } });
    }

    let parsed: URL;
    try {
      parsed = new URL(url.trim());
    } catch {
      return res.status(400).json({ success: false, error: { message: 'Invalid URL format.' } });
    }

    if (parsed.protocol !== 'https:') {
      return res.status(400).json({ success: false, error: { message: 'Only HTTPS URLs are allowed.' } });
    }

    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('172.16.') ||
      host.endsWith('.local')
    ) {
      return res.status(400).json({ success: false, error: { message: 'Private or local network URLs are not permitted.' } });
    }

    const isAmazon = host.includes('amazon.');
    const suggestedCta = isAmazon ? 'Buy this Book on Amazon' : 'Buy Book Externally';

    // Derive a clean fallback title from URL slug if external site blocks/times out
    const slugSegment = parsed.pathname
      .split('/')
      .find((seg) => seg.length > 3 && !['dp', 'gp', 'product', 'ebook'].includes(seg.toLowerCase()) && !/^B0[A-Z0-9]{8}$/i.test(seg));
    const fallbackTitle = slugSegment
      ? decodeURIComponent(slugSegment).replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
      : '';

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    let response: globalThis.Response;
    try {
      response = await fetch(parsed.toString(), {
        signal: controller.signal,
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
    } catch (fetchErr: any) {
      clearTimeout(timeout);
      console.warn('[Products:fetchLinkMetadata:FetchFallback]', fetchErr?.message || fetchErr);
      return res.json({
        success: true,
        data: {
          title: fallbackTitle,
          description: '',
          coverImage: '',
          suggestedCta,
          partial: true,
          message: 'External site timed out or blocked automated fetch. Title pre-filled from URL — please complete remaining details.',
        },
      });
    }
    clearTimeout(timeout);

    if (!response.ok) {
      return res.json({
        success: true,
        data: {
          title: fallbackTitle,
          description: '',
          coverImage: '',
          suggestedCta,
          partial: true,
          message: `External site returned HTTP ${response.status}. Title pre-filled from URL — please complete remaining details.`,
        },
      });
    }

    const html = await response.text();
    const decodeHtml = (str: string) =>
      str
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/\s+/g, ' ')
        .trim();

    const extractMeta = (prop: string) => {
      const m1 = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`, 'i'));
      if (m1?.[1]) return decodeHtml(m1[1]);
      const m2 = html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`, 'i'));
      return m2?.[1] ? decodeHtml(m2[1]) : '';
    };

    let title = extractMeta('og:title');
    if (!title) {
      const amzTitle = html.match(/id=["'](?:productTitle|ebooksProductTitle)["'][^>]*>([^<]+)</i);
      if (amzTitle?.[1]) title = decodeHtml(amzTitle[1]);
    }
    if (!title) {
      const titleTag = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      if (titleTag?.[1]) title = decodeHtml(titleTag[1]);
    }

    let coverImage = extractMeta('og:image');
    if (!coverImage) {
      const hiresMatch = html.match(/data-old-hires=["']([^"']+)["']/i);
      if (hiresMatch?.[1]) coverImage = hiresMatch[1].trim();
    }
    if (!coverImage) {
      const imgMatch = html.match(/id=["'](?:landingImage|imgBlkFront|ebooksImgBlkFront)["'][^>]+src=["']([^"']+)["']/i);
      if (imgMatch?.[1]) coverImage = imgMatch[1].trim();
    }

    const description = extractMeta('og:description') || extractMeta('description') || '';

    return res.json({
      success: true,
      data: {
        title: (title || fallbackTitle)
          .replace(/\s*:\s*Amazon\.(?:in|com)[^:]*:\s*Kindle Store.*$/i, '')
          .replace(/\s*:\s*Amazon\.in.*$/i, '')
          .replace(/\s*\|\s*Amazon\.com.*$/i, '')
          .trim(),
        description,
        coverImage,
        suggestedCta,
      },
    });
  } catch (err: any) {
    console.error('[Products:fetchLinkMetadata:Error]', err?.message || err);
    return res.json({
      success: true,
      data: {
        title: '',
        description: '',
        coverImage: '',
        suggestedCta: 'Buy Book Externally',
        partial: true,
        message: 'Could not auto-fetch metadata. Please enter the book details manually.',
      },
    });
  }
};
