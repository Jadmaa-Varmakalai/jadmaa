import { Request, Response } from 'express';
import type { Prisma } from '@prisma/client';
import { prisma } from '../../db.js';
import { logAdminAction } from '../../utils/audit.js';
import bcrypt from 'bcryptjs';
import { sendNewCourseSuggestionEmail, sendEnquiryAdminNotificationEmail, sendEnquiryUserAcknowledgementEmail } from '../../services/email/email.service.js';
import { BrevoService } from '../../services/email/brevo.service.js';
import { invalidateUserCache } from '../../middleware/auth.middleware.js';
import { invalidateCoursesCache } from '../courses/course.controller.js';
import { isCourseAvailable, setCourseAvailability } from '../../services/courseAvailability.service.js';
import { generateSeoSlug, getUniqueSlug } from '../../utils/slugify.js';

const extractYouTubeId = (input: string): string => {
  if (!input) return '';
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  const match = trimmed.match(
    /(?:youtu\.be\/|youtube\.com\/(?:shorts\/|embed\/|v\/|live\/|watch\?v=|watch\?.+&v=))([a-zA-Z0-9_-]{11})/i
  );
  if (match && match[1]) {
    return match[1];
  }
  const fallback = trimmed.match(
    /(?:youtu\.be\/|youtube\.com\/(?:shorts\/|embed\/|v\/|live\/|watch\?v=|watch\?.+&v=))([^&?#/]+)/i
  );
  return fallback && fallback[1] ? fallback[1] : trimmed;
};

const getPagination = (req: Request) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const totalStudents = await prisma.user.count({ where: { role: 'STUDENT' } });
    const activeStudents = await prisma.user.count({ where: { role: 'STUDENT', isActive: true } });
    const totalInstructors = await prisma.user.count({ where: { role: 'INSTRUCTOR' } });
    const publishedCourses = await prisma.course.count({ where: { status: 'PUBLISHED' } });
    const draftCourses = await prisma.course.count({ where: { status: 'DRAFT' } });
    
    const totalEnrollments = await prisma.enrollment.count();
    const completedCourses = await prisma.enrollment.count({ where: { status: 'COMPLETED' } });
    const certificatesIssued = await prisma.certificate.count({ where: { status: 'ISSUED' } });
    
    const successfulPaymentsCount = await prisma.payment.count({ where: { status: 'SUCCESS' } });
    const pendingPaymentsCount = await prisma.payment.count({ where: { status: 'PENDING' } });
    
    const successfulPayments = await prisma.payment.aggregate({
      where: { status: 'SUCCESS' },
      _sum: { amount: true }
    });
    
    const refundedPayments = await prisma.payment.aggregate({
      where: { status: 'REFUNDED' },
      _sum: { amount: true }
    });
    
    const totalRevenue = (successfulPayments._sum.amount || 0) - (refundedPayments._sum.amount || 0);

    res.json({
      success: true,
      data: {
        totalStudents, activeStudents, totalInstructors, publishedCourses, draftCourses,
        totalEnrollments, completedCourses, certificatesIssued,
        successfulPayments: successfulPaymentsCount,
        pendingPayments: pendingPaymentsCount,
        totalRevenue
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

export const getAnalytics = async (req: Request, res: Response) => {
  // A simplified analytics implementation
  try {
    // For now, return basic mock structures representing the shape
    // In production, this would use group by queries based on date ranges
    res.json({
      success: true,
      data: {
        enrollmentsOverTime: [],
        revenueOverTime: [],
        courseCompletionRate: 0
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

export const getStudents = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = getPagination(req);
    const search = req.query.search as string;
    const status = req.query.status as string;
    
    const where: any = { role: 'STUDENT' };
    
    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { email: { contains: search as string, mode: 'insensitive' } },
        { phone: { contains: search as string, mode: 'insensitive' } }
      ];
    }
    if (status === 'active') where.isActive = true;
    if (status === 'inactive') where.isActive = false;

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        select: { id: true, name: true, email: true, phone: true, isActive: true, createdAt: true, lastLoginAt: true },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.user.count({ where })
    ]);

    res.json({
      success: true,
      data: {
        items,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

export const getStudentById = async (req: Request, res: Response) => {
  try {
    const student = await prisma.user.findUnique({
      where: { id: (req.params.id as string) },
      select: { 
        id: true, name: true, email: true, phone: true, isActive: true, createdAt: true, lastLoginAt: true, role: true,
        enrollments: { 
          include: { 
            course: { 
              select: { 
                id: true,
                title: true,
                modules: {
                  select: {
                    lessons: {
                      select: { id: true, title: true, durationSeconds: true, isRequired: true }
                    }
                  }
                }
              } 
            } 
          },
          orderBy: { createdAt: 'desc' }
        },
        payments: { orderBy: { createdAt: 'desc' } },
        certificates: { include: { course: { select: { title: true } } } },
        lessonProgress: true
      }
    });
    if (!student || (student.role !== 'STUDENT' && student.role !== 'ADMIN' && student.role !== 'SUPER_ADMIN')) {
      return res.status(404).json({ success: false, error: { message: 'Student not found' } });
    }

    const userLessonProgress = student.lessonProgress || [];
    const progressMap = new Map<string, { completed: boolean; watchedSeconds: number }>();
    for (const lp of userLessonProgress) {
      progressMap.set(lp.lessonId, { completed: Boolean(lp.completed), watchedSeconds: lp.watchedSeconds || 0 });
    }

    const enrichedEnrollments = student.enrollments.map((enr: any) => {
      let totalLessons = 0;
      let completedLessons = 0;
      let totalDurationSeconds = 0;
      let totalWatchedSeconds = 0;
      let hasValidDurations = true;
      let partialUnits = 0;

      const modules = enr.course?.modules || [];
      for (const mod of modules) {
        for (const lesson of mod.lessons || []) {
          totalLessons++;
          const dur = lesson.durationSeconds || 0;
          if (dur <= 0) hasValidDurations = false;
          totalDurationSeconds += dur;

          const prog = progressMap.get(lesson.id);
          if (prog?.completed) {
            completedLessons++;
            totalWatchedSeconds += (dur > 0 ? dur : 0);
            partialUnits += 1;
          } else if (prog && prog.watchedSeconds > 0) {
            const watched = dur > 0 ? Math.min(dur, prog.watchedSeconds) : prog.watchedSeconds;
            totalWatchedSeconds += watched;
            partialUnits += dur > 0 ? Math.min(0.99, watched / dur) : 0.5;
          }
        }
      }

      const isCompleted = enr.status === 'COMPLETED' || (totalLessons > 0 && completedLessons === totalLessons);
      let percentage = 0;
      if (isCompleted) {
        percentage = 100;
      } else if (totalLessons > 0) {
        if (hasValidDurations && totalDurationSeconds > 0) {
          percentage = Math.min(99, Math.round((totalWatchedSeconds / totalDurationSeconds) * 100));
        } else {
          percentage = Math.min(99, Math.round((partialUnits / totalLessons) * 100));
        }
      }

      return {
        id: enr.id,
        courseId: enr.courseId,
        userId: enr.userId,
        status: enr.status,
        enrolledAt: enr.enrolledAt,
        completedAt: enr.completedAt,
        createdAt: enr.createdAt,
        course: {
          id: enr.course?.id,
          title: enr.course?.title
        },
        progress: {
          isCompleted,
          percentage,
          totalLessons,
          completedLessons,
          totalDurationSeconds,
          totalWatchedSeconds
        }
      };
    });

    const responseData = {
      ...student,
      enrollments: enrichedEnrollments
    };

    res.json({ success: true, data: responseData });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

export const updateStudentStatus = async (req: Request, res: Response) => {
  try {
    const { isActive } = req.body;
    const student = await prisma.user.update({
      where: { id: (req.params.id as string) },
      data: { isActive }
    });
    
    await logAdminAction((req as any).user.id, 'UPDATE_STUDENT_STATUS', 'User', student.id, { isActive }, req);
    
    res.json({ success: true, data: { id: student.id, isActive: student.isActive } });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

// --- Instructors ---
export const getInstructors = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = getPagination(req);
    const search = req.query.search as string;
    
    const status = req.query.status;
    if (status !== undefined && status !== 'active' && status !== 'inactive') {
      return res.status(400).json({ success: false, error: { message: 'Invalid instructor status filter' } });
    }

    const where: Prisma.InstructorWhereInput = { removedAt: null };
    if (status) where.isActive = status === 'active';
    if (status === 'active') {
      where.user = {
        is: { OR: [{ role: { in: ['INSTRUCTOR', 'ADMIN', 'SUPER_ADMIN'] } }, { isAdmin: true }] }
      };
    }
    if (search) {
      where.OR = [
        { displayName: { contains: search as string, mode: 'insensitive' } },
        { user: { email: { contains: search as string, mode: 'insensitive' } } }
      ];
    }

    const [items, total] = await Promise.all([
      prisma.instructor.findMany({
        where, skip, take: limit,
        include: {
          user: { select: { email: true, name: true, isAdmin: true, role: true } },
          courses: {
            select: {
              id: true,
              title: true,
              price: true,
              status: true,
              payments: {
                where: { status: 'SUCCESS' },
                select: { amount: true }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.instructor.count({ where })
    ]);

    // Map items with commission deal and financial metrics
    const enriched = items.map((inst: any) => {
      let totalSales = 0;
      let totalTransactions = 0;
      inst.courses?.forEach((c: any) => {
        c.payments?.forEach((p: any) => {
          totalSales += p.amount || 0;
          totalTransactions += 1;
        });
      });
      const isPlatformAdmin = inst.user?.isAdmin || inst.user?.role === 'SUPER_ADMIN' || inst.user?.role === 'ADMIN' || inst.displayName?.toLowerCase().includes('bojagarajan');
      const commRate = isPlatformAdmin ? 0 : (typeof inst.commissionRate === 'number' ? inst.commissionRate : 20.0);
      const adminCommission = isPlatformAdmin ? 0 : (totalSales * commRate) / 100;
      const instructorPayout = isPlatformAdmin ? totalSales : (totalSales - adminCommission);

      const sanitizedUser = inst.user ? {
        ...inst.user,
        email: isPlatformAdmin ? null : inst.user.email
      } : inst.user;

      return {
        ...inst,
        user: sanitizedUser,
        isPlatformAdmin,
        commissionRate: commRate,
        coursesCount: inst.courses?.length || 0,
        totalTransactions,
        totalSales,
        adminCommission,
        instructorPayout,
      };
    });

    res.json({ success: true, data: { items: enriched, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

export const getInstructorById = async (req: Request, res: Response) => {
  try {
    const instructor = await prisma.instructor.findUnique({
      where: { id: (req.params.id as string) },
      include: { 
        user: { select: { email: true, name: true, phone: true } },
        courses: { select: { id: true, title: true, status: true } } 
      }
    });
    if (!instructor) return res.status(404).json({ success: false, error: { message: 'Instructor not found' } });
    res.json({ success: true, data: instructor });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

export const createInstructor = async (req: Request, res: Response) => {
  try {
    const { email, password, name, phone, displayName, title, bio, specialization, experience, avatarUrl } = req.body;
    
    // Check if user exists
    const existingUser = await prisma.user.findUnique({ where: { email }, include: { instructorProfile: { select: { id: true } } } });
    let user: Omit<NonNullable<typeof existingUser>, 'instructorProfile'> | null = existingUser;
    if (existingUser?.instructorProfile) {
      return res.status(409).json({
        success: false,
        error: { message: 'This account already has instructor history. Manage an inactive instructor or approve a new request instead.' }
      });
    }
    if (user?.isAdmin || user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') {
      return res.status(403).json({ success: false, error: { message: 'Cannot change an admin account to an instructor' } });
    }
    if (!user) {
      if (!password || typeof password !== 'string' || password.length < 8) {
        return res.status(400).json({ success: false, error: { message: 'Password is required and must be at least 8 characters' } });
      }
      const passwordHash = await bcrypt.hash(password, 10);
      user = await prisma.user.create({
        data: { name, email, phone, passwordHash, role: 'INSTRUCTOR', avatarUrl: avatarUrl || null }
      });
    } else {
      user = await prisma.user.update({
        where: { email },
        data: { role: 'INSTRUCTOR', ...(avatarUrl ? { avatarUrl } : {}) }
      });
    }

    const instructor = await prisma.instructor.create({
      data: { userId: user.id, displayName: displayName || name, title, bio, specialization, experience, avatarUrl: avatarUrl || null }
    });

    await logAdminAction((req as any).user.id, 'CREATE_INSTRUCTOR', 'Instructor', instructor.id, { email }, req);
    res.json({ success: true, data: instructor });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

export const updateInstructor = async (req: Request, res: Response) => {
  try {
    const { displayName, title, bio, specialization, experience, avatarUrl } = req.body;
    const instructor = await prisma.instructor.update({
      where: { id: (req.params.id as string) },
      data: { displayName, title, bio, specialization, experience, ...(avatarUrl !== undefined ? { avatarUrl } : {}) }
    });
    await logAdminAction((req as any).user.id, 'UPDATE_INSTRUCTOR', 'Instructor', instructor.id, null, req);
    res.json({ success: true, data: instructor });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

export const updateInstructorStatus = async (req: Request, res: Response) => {
  try {
    const { isActive } = req.body;
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ success: false, error: { message: 'isActive must be a boolean' } });
    }
    const id = req.params.id as string;
    const existing = await prisma.instructor.findUnique({
      where: { id },
      include: { user: { select: { role: true, isAdmin: true, isActive: true } } },
    });
    if (!existing) return res.status(404).json({ success: false, error: { message: 'Instructor not found' } });
    if (existing.user.isAdmin || ['ADMIN', 'SUPER_ADMIN'].includes(existing.user.role)) {
      return res.status(403).json({ success: false, error: { message: 'Cannot change the status of an admin instructor' } });
    }
    if (existing.removedAt || (isActive && existing.user.role === 'STUDENT' && !existing.user.isActive)) {
      return res.status(409).json({ success: false, error: { message: 'This instructor was removed or the Student account is disabled' } });
    }

    const changed = await prisma.$transaction(async (tx) => {
      const result = await tx.instructor.updateMany({ where: { id, removedAt: null }, data: { isActive } });
      if (!result.count) return false;
      await tx.user.update({
        where: { id: existing.userId },
        data: isActive ? { role: 'INSTRUCTOR', isActive: true } : { isActive: false },
      });
      return true;
    });
    if (!changed) {
      return res.status(409).json({ success: false, error: { message: 'This instructor was removed' } });
    }

    invalidateUserCache(existing.userId);
    await logAdminAction((req as any).user.id, 'UPDATE_INSTRUCTOR_STATUS', 'Instructor', id, { isActive }, req);
    res.json({ success: true, data: { id, isActive } });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

/**
 * Update the commission percentage deal for an instructor
 */
export const updateInstructorCommission = async (req: Request, res: Response) => {
  try {
    const instructorId = req.params.id as string;
    const { commissionRate } = req.body;

    const rate = Number(commissionRate);
    if (isNaN(rate) || rate < 0 || rate > 100) {
      return res.status(400).json({ success: false, error: { message: 'Commission percentage must be between 0 and 100' } });
    }

    const existingInstructor = await prisma.instructor.findUnique({
      where: { id: instructorId },
      include: { user: { select: { isAdmin: true, role: true } } }
    });
    if (!existingInstructor) {
      return res.status(404).json({ success: false, error: { message: 'Instructor not found' } });
    }
    if (existingInstructor.user?.isAdmin || existingInstructor.user?.role === 'SUPER_ADMIN' || existingInstructor.user?.role === 'ADMIN') {
      return res.status(400).json({ success: false, error: { message: 'Commission cannot be configured for Platform Admin/Owner.' } });
    }

    const instructor = await prisma.instructor.update({
      where: { id: instructorId },
      data: { commissionRate: rate },
      include: { user: { select: { email: true, name: true } } }
    });

    await logAdminAction((req as any).user.id, 'UPDATE_INSTRUCTOR_COMMISSION', 'Instructor', instructor.id, { commissionRate: rate }, req);

    res.json({ success: true, data: instructor, message: `Commission deal successfully set to ${rate}%.` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

/**
 * Get detailed courses & payment breakdown for an instructor (with Admin commission & Instructor payout)
 */
export const getInstructorFinancials = async (req: Request, res: Response) => {
  try {
    const instructorId = req.params.id as string;
    const instructor = await prisma.instructor.findUnique({
      where: { id: instructorId },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        courses: {
          select: {
            id: true,
            title: true,
            slug: true,
            price: true,
            status: true,
            thumbnailUrl: true,
            createdAt: true,
            payments: {
              where: { status: 'SUCCESS' },
              select: {
                id: true,
                amount: true,
                status: true,
                paidAt: true,
                createdAt: true,
                user: {
                  select: { id: true, name: true, email: true }
                }
              },
              orderBy: { createdAt: 'desc' }
            }
          }
        }
      }
    });

    if (!instructor) {
      return res.status(404).json({ success: false, error: { message: 'Instructor not found' } });
    }

    const inst = instructor as any;
    const isPlatformAdmin = inst.user?.isAdmin || inst.user?.role === 'SUPER_ADMIN' || inst.user?.role === 'ADMIN';
    const commRate = isPlatformAdmin ? 0 : (typeof inst.commissionRate === 'number' ? inst.commissionRate : 20.0);
    let totalGrossRevenue = 0;
    let totalPaidEnrollees = 0;

    const coursesFinancials = (inst.courses || []).map((course: any) => {
      const courseSales = (course.payments || []).reduce((sum: number, p: any) => sum + (p.amount || 0), 0);
      const adminCut = isPlatformAdmin ? 0 : (courseSales * commRate) / 100;
      const instructorCut = isPlatformAdmin ? courseSales : (courseSales - adminCut);
      totalGrossRevenue += courseSales;
      totalPaidEnrollees += (course.payments || []).length;

      return {
        id: course.id,
        title: course.title,
        slug: course.slug,
        truePrice: course.price,
        status: course.status,
        totalSales: courseSales,
        paidStudentsCount: (course.payments || []).length,
        commissionRate: commRate,
        adminCommission: adminCut,
        instructorPayout: instructorCut,
        payments: course.payments
      };
    });

    const totalAdminCommission = isPlatformAdmin ? 0 : (totalGrossRevenue * commRate) / 100;
    const totalInstructorPayout = isPlatformAdmin ? totalGrossRevenue : (totalGrossRevenue - totalAdminCommission);

    res.json({
      success: true,
      data: {
        instructor: {
          id: inst.id,
          displayName: inst.displayName,
          email: inst.user?.email,
          phone: inst.user?.phone,
          title: inst.title,
          commissionRate: commRate,
          isPlatformAdmin
        },
        summary: {
          isPlatformAdmin,
          totalCourses: (inst.courses || []).length,
          totalPaidEnrollees,
          totalGrossRevenue,
          commissionRate: commRate,
          totalAdminCommission,
          totalInstructorPayout
        },
        courses: coursesFinancials
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

/**
 * Remove an instructor (demote back to student role)
 */
export const removeInstructor = async (req: Request, res: Response) => {
  try {
    const instructorId = req.params.id as string;
    const instructor = await prisma.instructor.findUnique({
      where: { id: instructorId },
      include: { user: { select: { role: true, isAdmin: true, email: true } } },
    });

    if (!instructor) {
      return res.status(404).json({ success: false, error: { message: 'Instructor not found' } });
    }
    if (instructor.user.isAdmin || ['ADMIN', 'SUPER_ADMIN'].includes(instructor.user.role)) {
      return res.status(403).json({ success: false, error: { message: 'Cannot demote an Admin or Super Admin account' } });
    }

    await prisma.$transaction(async (tx) => {
      // Keep the instructor ID for existing course, payout and audit records.
      await tx.instructor.update({
        where: { id: instructorId },
        data: { isActive: false, removedAt: instructor.removedAt ?? new Date() },
      });
      await tx.user.update({
        where: { id: instructor.userId },
        data: { role: 'STUDENT' },
      });
    });

    invalidateUserCache(instructor.userId);
    await logAdminAction((req as any).user.id, 'REMOVE_INSTRUCTOR', 'Instructor', instructor.id, { email: instructor.user.email }, req);
    res.json({ success: true, message: `Successfully removed ${instructor.displayName} as instructor. Their account now has the Student role.` });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

/**
 * List pending/processed instructor applications
 */
export const getInstructorApplications = async (req: Request, res: Response) => {
  try {
    const settings = await prisma.systemSetting.findMany({
      where: {
        key: { startsWith: 'instructor_app_' }
      },
      orderBy: { updatedAt: 'desc' }
    });

    // In SQL LIKE queries, '_' is a single-character wildcard so 'instructor_app_%'
    // can unintentionally match 'instructor_approved_notice_%'.
    // Ensure exact JS prefix check and validate application schema.
    const applications = settings
      .filter((s) => s.key.startsWith('instructor_app_'))
      .map((s) => {
        try {
          const parsed = JSON.parse(s.value);
          if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
          return { key: s.key, ...parsed };
        } catch (_) {
          return null;
        }
      })
      .filter((app): app is any => Boolean(app && app.userId && (app.name || app.email)));

    res.json({ success: true, data: applications });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

/**
 * Approve instructor application:
 * 1. Upgrades user role to 'INSTRUCTOR'
 * 2. Creates instructor profile if not present
 * 3. Sets single-time approval notification flag
 * 4. Invalidates cached auth session
 */
export const approveInstructorApplication = async (req: Request, res: Response) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ success: false, error: { message: 'User ID is required' } });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { instructorProfile: true }
    });

    if (!user) {
      return res.status(404).json({ success: false, error: { message: 'User not found' } });
    }

    // Get candidate app details if present
    const appSetting = await prisma.systemSetting.findUnique({
      where: { key: `instructor_app_${userId}` }
    });
    let appData: any = {};
    if (appSetting) {
      try { appData = JSON.parse(appSetting.value); } catch (_) {}
    }
    if (user.isAdmin || user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
      return res.status(403).json({ success: false, error: { message: 'Cannot change an admin account to an instructor' } });
    }
    if (appData?.status !== 'PENDING') {
      return res.status(409).json({ success: false, error: { message: 'No pending instructor application to approve' } });
    }

    // 1. Upgrade user role
    await prisma.user.update({
      where: { id: userId },
      data: { role: 'INSTRUCTOR' }
    });

    // 2. Create or update instructor profile
    if (!user.instructorProfile) {
      await prisma.instructor.create({
        data: {
          userId,
          displayName: appData.displayName || user.name,
          title: appData.title || 'Instructor',
          specialization: appData.specialization || 'Varmakalai',
          experience: appData.experience || '',
          bio: appData.bio || '',
          isActive: true
        }
      });
    } else {
      await prisma.instructor.update({
        where: { id: user.instructorProfile.id },
        data: { isActive: true, removedAt: null }
      });
    }

    // 3. Mark application as APPROVED in system settings
    if (appSetting) {
      appData.status = 'APPROVED';
      appData.approvedAt = new Date().toISOString();
      await prisma.systemSetting.update({
        where: { key: `instructor_app_${userId}` },
        data: { value: JSON.stringify(appData) }
      });
    }

    // 4. Set single-time notification flag for next login/session
    await prisma.systemSetting.upsert({
      where: { key: `instructor_approved_notice_${userId}` },
      update: { value: 'UNNOTIFIED', description: 'One-time approval notice' },
      create: { key: `instructor_approved_notice_${userId}`, value: 'UNNOTIFIED', description: 'One-time approval notice' }
    });

    invalidateUserCache(userId);

    await logAdminAction((req as any).user.id, 'APPROVE_INSTRUCTOR_APP', 'User', userId, { email: user.email }, req);
    res.json({ success: true, message: 'Instructor approved successfully' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

/**
 * Reject instructor application
 */
export const rejectInstructorApplication = async (req: Request, res: Response) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ success: false, error: { message: 'User ID is required' } });
    }

    const appSetting = await prisma.systemSetting.findUnique({
      where: { key: `instructor_app_${userId}` }
    });

    if (appSetting) {
      let appData: any = {};
      try { appData = JSON.parse(appSetting.value); } catch (_) {}
      appData.status = 'REJECTED';
      appData.rejectedAt = new Date().toISOString();
      await prisma.systemSetting.update({
        where: { key: `instructor_app_${userId}` },
        data: { value: JSON.stringify(appData) }
      });
    }

    await logAdminAction((req as any).user.id, 'REJECT_INSTRUCTOR_APP', 'User', userId, null, req);
    res.json({ success: true, message: 'Instructor application rejected' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

// --- Courses ---
export const getCourses = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = getPagination(req);
    const search = req.query.search as string;
    const status = req.query.status as string;
    
    const where: any = {};
    if (search) where.title = { contains: search as string, mode: 'insensitive' };
    if (status) where.status = status;

    const [items, total] = await Promise.all([
      prisma.course.findMany({
        where, skip, take: limit,
        include: { 
          instructor: { select: { displayName: true } },
          modules: {
            include: { lessons: { orderBy: { sortOrder: 'asc' } } },
            orderBy: { sortOrder: 'asc' }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.course.count({ where })
    ]);

    const formattedItems = items.map(c => {
      const available = isCourseAvailable(c.id);
      return {
        ...c,
        isAvailable: available,
        status: !available && c.status === 'PUBLISHED' ? 'HOLD' : c.status
      };
    });

    res.json({ success: true, data: { items: formattedItems, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

export const getCourseById = async (req: Request, res: Response) => {
  try {
    const course = await prisma.course.findUnique({
      where: { id: (req.params.id as string) },
      include: { 
        instructor: true,
        modules: {
          include: { lessons: { orderBy: { sortOrder: 'asc' } } },
          orderBy: { sortOrder: 'asc' }
        }
      }
    });
    if (!course) return res.status(404).json({ success: false, error: { message: 'Course not found' } });
    const available = isCourseAvailable(course.id);
    res.json({
      success: true,
      data: {
        ...course,
        isAvailable: available,
        status: !available && course.status === 'PUBLISHED' ? 'HOLD' : course.status
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

export const createCourse = async (req: Request, res: Response) => {
  try {
    const { youtubeUrl, isAvailable, ...courseData } = req.body;
    
    // Auto-generate canonical keyword-rich SEO slug if not provided or empty
    if (!courseData.slug || !courseData.slug.trim()) {
      const base = generateSeoSlug(courseData.title, {
        intentKeywords: ['varmakalai', 'course']
      });
      courseData.slug = await getUniqueSlug(prisma.course, base);
    } else {
      const base = generateSeoSlug(courseData.slug);
      courseData.slug = await getUniqueSlug(prisma.course, base);
    }

    // Default metadata if not explicitly provided
    if (!courseData.metaTitle) {
      courseData.metaTitle = `${courseData.title} | JADMAA Varmakalai Course`;
    }
    if (!courseData.metaDesc) {
      courseData.metaDesc = courseData.subtitle || courseData.description?.slice(0, 160);
    }
    if (!courseData.keywords) {
      courseData.keywords = `varmakalai course, learn varmam, ${courseData.category?.toLowerCase() || 'martial arts'}, traditional tamil martial arts`;
    }
    
    const course = await prisma.course.create({ data: courseData });

    if (isAvailable !== undefined) {
      await setCourseAvailability(course.id, Boolean(isAvailable));
    }

    // Handle Youtube link shortcut
    if (youtubeUrl) {
      const videoId = extractYouTubeId(youtubeUrl);

      await prisma.courseModule.create({
        data: {
          courseId: course.id,
          title: 'Main Content',
          sortOrder: 1,
          lessons: {
            create: {
              title: course.title,
              youtubeVideoId: videoId,
              sortOrder: 1,
              isRequired: true,
              isPublished: true
            }
          }
        }
      });
    }

    await logAdminAction((req as any).user.id, 'CREATE_COURSE', 'Course', course.id, { title: course.title }, req);
    invalidateCoursesCache();
    if (course.status === 'PUBLISHED') {
      await sendNewCourseSuggestionEmail(course.id).catch(err => console.error('Failed to trigger course recommendation emails:', err));
    }
    res.json({ success: true, data: { ...course, isAvailable: isCourseAvailable(course.id) } });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

export const updateCourse = async (req: Request, res: Response) => {
  try {
    const { youtubeUrl, isAvailable, ...updateData } = req.body;
    const courseId = req.params.id as string;

    if (updateData.slug) {
      const base = generateSeoSlug(updateData.slug);
      updateData.slug = await getUniqueSlug(prisma.course, base, courseId);
    }

    const course = await prisma.course.update({
      where: { id: courseId },
      data: updateData
    });

    if (isAvailable !== undefined) {
      await setCourseAvailability(courseId, Boolean(isAvailable));
    }

    if (youtubeUrl !== undefined && youtubeUrl !== null) {
      const trimmed = String(youtubeUrl).trim();
      if (trimmed) {
        const videoId = extractYouTubeId(trimmed);

        const firstModule = await prisma.courseModule.findFirst({
          where: { courseId },
          include: { lessons: { orderBy: { sortOrder: 'asc' } } },
          orderBy: { sortOrder: 'asc' }
        });

        if (firstModule) {
          if (firstModule.lessons.length > 0) {
            await prisma.lesson.update({
              where: { id: firstModule.lessons[0].id },
              data: { youtubeVideoId: videoId }
            });
          } else {
            await prisma.lesson.create({
              data: {
                moduleId: firstModule.id,
                title: course.title,
                youtubeVideoId: videoId,
                sortOrder: 1,
                isRequired: true,
                isPublished: true
              }
            });
          }
        } else {
          await prisma.courseModule.create({
            data: {
              courseId,
              title: 'Main Content',
              sortOrder: 1,
              lessons: {
                create: {
                  title: course.title,
                  youtubeVideoId: videoId,
                  sortOrder: 1,
                  isRequired: true,
                  isPublished: true
                }
              }
            }
          });
        }
      }
    }

    await logAdminAction((req as any).user.id, 'UPDATE_COURSE', 'Course', course.id, null, req);
    invalidateCoursesCache();
    res.json({ success: true, data: course });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

export const deleteCourse = async (req: Request, res: Response) => {
  try {
    const courseId = req.params.id as string;
    const force = req.query.force === 'true';

    // Check if course has enrollments or payments
    const enrollmentsCount = await prisma.enrollment.count({ where: { courseId } });
    if (enrollmentsCount > 0 && !force) {
      return res.status(400).json({ 
        success: false, 
        hasEnrollments: true,
        error: { message: 'Cannot delete course with active enrollments. Archive it instead, or confirm force delete to remove associated records.' } 
      });
    }

    if (force) {
      await prisma.$transaction(async (tx) => {
        await tx.lessonProgress.deleteMany({ where: { courseId } });
        await tx.certificate.deleteMany({ where: { courseId } });
        await tx.enrollment.deleteMany({ where: { courseId } });
        await tx.payment.deleteMany({ where: { courseId } });
        await tx.lesson.deleteMany({ where: { module: { courseId } } });
        await tx.courseModule.deleteMany({ where: { courseId } });
        await tx.course.delete({ where: { id: courseId } });
      });
    } else {
      await prisma.course.delete({ where: { id: courseId } });
    }

    await logAdminAction((req as any).user.id, 'DELETE_COURSE', 'Course', courseId, null, req);
    invalidateCoursesCache();
    res.json({ success: true, data: { message: 'Course deleted successfully' } });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};


export const publishCourse = async (req: Request, res: Response) => {
  try {
    const course = await prisma.course.update({
      where: { id: (req.params.id as string) },
      data: { status: 'PUBLISHED', publishedAt: new Date() }
    });
    await logAdminAction((req as any).user.id, 'PUBLISH_COURSE', 'Course', course.id, null, req);
    invalidateCoursesCache();
    await sendNewCourseSuggestionEmail(course.id).catch(err => console.error('Failed to trigger course recommendation emails:', err));
    res.json({ success: true, data: course });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

export const unpublishCourse = async (req: Request, res: Response) => {
  try {
    const course = await prisma.course.update({
      where: { id: (req.params.id as string) },
      data: { status: 'DRAFT' }
    });
    await logAdminAction((req as any).user.id, 'UNPUBLISH_COURSE', 'Course', course.id, null, req);
    invalidateCoursesCache();
    res.json({ success: true, data: course });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

export const updateCourseAvailability = async (req: Request, res: Response) => {
  try {
    const courseId = req.params.id as string;
    const { isAvailable } = req.body;
    const available = Boolean(isAvailable);

    await setCourseAvailability(courseId, available);
    invalidateCoursesCache();

    await logAdminAction(
      (req as any).user.id,
      available ? 'ENABLE_COURSE_AVAILABILITY' : 'DISABLE_COURSE_AVAILABILITY',
      'Course',
      courseId,
      { isAvailable: available },
      req
    );

    res.json({
      success: true,
      data: {
        id: courseId,
        isAvailable: available,
        status: available ? 'PUBLISHED' : 'HOLD',
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message || 'Server error' } });
  }
};

// --- Modules & Lessons (Curriculum & Video Lessons) ---
export const createModule = async (req: Request, res: Response) => {
  try {
    const { courseId, title, description, sortOrder } = req.body;
    if (!courseId || !title?.trim()) {
      return res.status(400).json({ success: false, error: { message: 'Course ID and title are required' } });
    }

    const maxOrder = sortOrder !== undefined ? Number(sortOrder) : (
      await prisma.courseModule.count({ where: { courseId } })
    ) + 1;

    const module = await prisma.courseModule.create({
      data: {
        courseId,
        title: title.trim(),
        description: description?.trim() || null,
        sortOrder: maxOrder
      },
      include: {
        lessons: { orderBy: { sortOrder: 'asc' } }
      }
    });

    invalidateCoursesCache();
    await logAdminAction((req as any).user.id, 'CREATE_MODULE', 'CourseModule', module.id, { courseId: module.courseId, title: module.title }, req);
    res.json({ success: true, data: module });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const updateModule = async (req: Request, res: Response) => {
  try {
    const { title, description, sortOrder } = req.body;
    const updateData: any = {};
    if (title !== undefined) updateData.title = title.trim();
    if (description !== undefined) updateData.description = description ? description.trim() : null;
    if (sortOrder !== undefined) updateData.sortOrder = Number(sortOrder);

    const module = await prisma.courseModule.update({
      where: { id: (req.params.id as string) },
      data: updateData,
      include: {
        lessons: { orderBy: { sortOrder: 'asc' } }
      }
    });

    invalidateCoursesCache();
    await logAdminAction((req as any).user.id, 'UPDATE_MODULE', 'CourseModule', module.id, null, req);
    res.json({ success: true, data: module });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const deleteModule = async (req: Request, res: Response) => {
  try {
    await prisma.courseModule.delete({ where: { id: (req.params.id as string) } });
    invalidateCoursesCache();
    await logAdminAction((req as any).user.id, 'DELETE_MODULE', 'CourseModule', (req.params.id as string), null, req);
    res.json({ success: true, data: { message: 'Deleted' } });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const createLesson = async (req: Request, res: Response) => {
  try {
    const { moduleId, title, description, youtubeVideoId, videoUrl, durationMinutes, durationSeconds, isPreview, isRequired, isPublished, sortOrder } = req.body;
    if (!moduleId || !title?.trim()) {
      return res.status(400).json({ success: false, error: { message: 'Module ID and title are required' } });
    }

    const rawVideo = youtubeVideoId !== undefined ? youtubeVideoId : videoUrl;
    const cleanVideoId = rawVideo ? extractYouTubeId(rawVideo) : '';

    let totalSecs = 0;
    if (durationSeconds !== undefined) {
      totalSecs = Number(durationSeconds) || 0;
    } else if (durationMinutes !== undefined) {
      totalSecs = Math.round(Number(durationMinutes) * 60) || 0;
    }

    const maxOrder = sortOrder !== undefined ? Number(sortOrder) : (
      await prisma.lesson.count({ where: { moduleId } })
    ) + 1;

    const lesson = await prisma.lesson.create({
      data: {
        moduleId,
        title: title.trim(),
        description: description?.trim() || null,
        youtubeVideoId: cleanVideoId || null,
        durationSeconds: totalSecs,
        sortOrder: maxOrder,
        isPreview: isPreview !== undefined ? Boolean(isPreview) : false,
        isRequired: isRequired !== undefined ? Boolean(isRequired) : true,
        isPublished: isPublished !== undefined ? Boolean(isPublished) : true
      }
    });

    invalidateCoursesCache();
    await logAdminAction((req as any).user.id, 'CREATE_LESSON', 'Lesson', lesson.id, { moduleId: lesson.moduleId, title: lesson.title }, req);
    res.json({ success: true, data: lesson });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const updateLesson = async (req: Request, res: Response) => {
  try {
    const { title, description, youtubeVideoId, videoUrl, durationMinutes, durationSeconds, isPreview, isRequired, isPublished, sortOrder } = req.body;
    const updateData: any = {};
    if (title !== undefined) updateData.title = title.trim();
    if (description !== undefined) updateData.description = description ? description.trim() : null;
    if (youtubeVideoId !== undefined || videoUrl !== undefined) {
      const raw = youtubeVideoId !== undefined ? youtubeVideoId : videoUrl;
      updateData.youtubeVideoId = raw ? extractYouTubeId(raw) : null;
    }
    if (durationSeconds !== undefined) {
      updateData.durationSeconds = Number(durationSeconds) || 0;
    } else if (durationMinutes !== undefined) {
      updateData.durationSeconds = Math.round(Number(durationMinutes) * 60) || 0;
    }
    if (isPreview !== undefined) updateData.isPreview = Boolean(isPreview);
    if (isRequired !== undefined) updateData.isRequired = Boolean(isRequired);
    if (isPublished !== undefined) updateData.isPublished = Boolean(isPublished);
    if (sortOrder !== undefined) updateData.sortOrder = Number(sortOrder);

    const lesson = await prisma.lesson.update({
      where: { id: (req.params.id as string) },
      data: updateData
    });

    invalidateCoursesCache();
    await logAdminAction((req as any).user.id, 'UPDATE_LESSON', 'Lesson', lesson.id, null, req);
    res.json({ success: true, data: lesson });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const deleteLesson = async (req: Request, res: Response) => {
  try {
    await prisma.lesson.delete({ where: { id: (req.params.id as string) } });
    invalidateCoursesCache();
    await logAdminAction((req as any).user.id, 'DELETE_LESSON', 'Lesson', (req.params.id as string), null, req);
    res.json({ success: true, data: { message: 'Deleted' } });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const saveCourseCurriculum = async (req: Request, res: Response) => {
  try {
    const courseId = req.params.id as string;
    const { modules } = req.body;

    if (!Array.isArray(modules)) {
      return res.status(400).json({ success: false, error: { message: 'Modules must be provided as an array' } });
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        modules: {
          include: { lessons: true }
        }
      }
    });

    if (!course) {
      return res.status(404).json({ success: false, error: { message: 'Course not found' } });
    }

    const existingModules = course.modules || [];
    const incomingModuleIds = new Set(modules.filter(m => m.id).map(m => m.id));

    // Delete removed modules
    for (const em of existingModules) {
      if (!incomingModuleIds.has(em.id)) {
        await prisma.courseModule.delete({ where: { id: em.id } });
      }
    }

    // Process incoming modules and lessons
    for (let mIdx = 0; mIdx < modules.length; mIdx++) {
      const m = modules[mIdx];
      let moduleId = m.id;

      if (moduleId && existingModules.some(em => em.id === moduleId)) {
        await prisma.courseModule.update({
          where: { id: moduleId },
          data: {
            title: m.title.trim(),
            description: m.description?.trim() || null,
            sortOrder: mIdx + 1
          }
        });
      } else {
        const createdModule = await prisma.courseModule.create({
          data: {
            courseId,
            title: m.title.trim(),
            description: m.description?.trim() || null,
            sortOrder: mIdx + 1
          }
        });
        moduleId = createdModule.id;
      }

      const existingLessons = existingModules.find(em => em.id === moduleId)?.lessons || [];
      const incomingLessons = Array.isArray(m.lessons) ? m.lessons : [];
      const incomingLessonIds = new Set(incomingLessons.filter((l: any) => l.id).map((l: any) => l.id));

      // Delete removed lessons
      for (const el of existingLessons) {
        if (!incomingLessonIds.has(el.id)) {
          await prisma.lesson.delete({ where: { id: el.id } });
        }
      }

      // Upsert lessons
      for (let lIdx = 0; lIdx < incomingLessons.length; lIdx++) {
        const l = incomingLessons[lIdx];
        const rawVid = l.youtubeVideoId !== undefined ? l.youtubeVideoId : (l.videoUrl || '');
        const cleanVid = rawVid ? extractYouTubeId(rawVid) : '';
        const durSecs = l.durationSeconds !== undefined 
          ? Number(l.durationSeconds) || 0
          : (l.durationMinutes !== undefined ? Math.round(Number(l.durationMinutes) * 60) || 0 : 0);

        if (l.id && existingLessons.some(el => el.id === l.id)) {
          await prisma.lesson.update({
            where: { id: l.id },
            data: {
              moduleId,
              title: l.title.trim(),
              description: l.description?.trim() || null,
              youtubeVideoId: cleanVid || null,
              durationSeconds: durSecs,
              isPreview: Boolean(l.isPreview),
              sortOrder: lIdx + 1
            }
          });
        } else {
          await prisma.lesson.create({
            data: {
              moduleId,
              title: l.title.trim(),
              description: l.description?.trim() || null,
              youtubeVideoId: cleanVid || null,
              durationSeconds: durSecs,
              isPreview: Boolean(l.isPreview),
              sortOrder: lIdx + 1,
              isRequired: true,
              isPublished: true
            }
          });
        }
      }
    }

    invalidateCoursesCache();
    await logAdminAction((req as any).user.id, 'SAVE_CURRICULUM', 'Course', courseId, { modulesCount: modules.length }, req);

    const updatedCourse = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        modules: {
          include: { lessons: { orderBy: { sortOrder: 'asc' } } },
          orderBy: { sortOrder: 'asc' }
        }
      }
    });

    res.json({ success: true, data: updatedCourse });
  } catch (err: any) {
    res.status(500).json({ success: false, error: { message: err.message } });
  }
};

// --- Enrollments ---
export const getEnrollments = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = getPagination(req);
    const status = req.query.status as string;
    const courseId = req.query.courseId as string;
    const userId = req.query.userId as string;
    
    const where: any = {};
    if (status) where.status = status;
    if (courseId) where.courseId = courseId;
    if (userId) where.userId = userId;

    const [items, total] = await Promise.all([
      prisma.enrollment.findMany({
        where, skip, take: limit,
        include: { 
          user: { select: { id: true, name: true, email: true } },
          course: { 
            select: { 
              id: true,
              title: true,
              modules: {
                select: {
                  lessons: {
                    select: { id: true, durationSeconds: true }
                  }
                }
              }
            } 
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.enrollment.count({ where })
    ]);

    const userIds = Array.from(new Set(items.map((i: any) => i.userId)));
    const courseIds = Array.from(new Set(items.map((i: any) => i.courseId)));

    const lessonProgresses = userIds.length > 0 && courseIds.length > 0 ? await prisma.lessonProgress.findMany({
      where: {
        userId: { in: userIds },
        courseId: { in: courseIds }
      },
      select: { userId: true, courseId: true, lessonId: true, completed: true, watchedSeconds: true }
    }) : [];

    const userLessonMap = new Map<string, { completed: boolean; watchedSeconds: number }>();
    for (const lp of lessonProgresses) {
      userLessonMap.set(`${lp.userId}_${lp.lessonId}`, { completed: Boolean(lp.completed), watchedSeconds: lp.watchedSeconds || 0 });
    }

    const enrichedItems = items.map((enr: any) => {
      let totalLessons = 0;
      let completedLessons = 0;
      let totalDurationSeconds = 0;
      let totalWatchedSeconds = 0;
      let hasValidDurations = true;
      let partialUnits = 0;

      const modules = enr.course?.modules || [];
      for (const mod of modules) {
        for (const lesson of mod.lessons || []) {
          totalLessons++;
          const dur = lesson.durationSeconds || 0;
          if (dur <= 0) hasValidDurations = false;
          totalDurationSeconds += dur;

          const prog = userLessonMap.get(`${enr.userId}_${lesson.id}`);
          if (prog?.completed) {
            completedLessons++;
            totalWatchedSeconds += (dur > 0 ? dur : 0);
            partialUnits += 1;
          } else if (prog && prog.watchedSeconds > 0) {
            const watched = dur > 0 ? Math.min(dur, prog.watchedSeconds) : prog.watchedSeconds;
            totalWatchedSeconds += watched;
            partialUnits += dur > 0 ? Math.min(0.99, watched / dur) : 0.5;
          }
        }
      }

      const isCompleted = enr.status === 'COMPLETED' || (totalLessons > 0 && completedLessons === totalLessons);
      let percentage = 0;
      if (isCompleted) {
        percentage = 100;
      } else if (totalLessons > 0) {
        if (hasValidDurations && totalDurationSeconds > 0) {
          percentage = Math.min(99, Math.round((totalWatchedSeconds / totalDurationSeconds) * 100));
        } else {
          percentage = Math.min(99, Math.round((partialUnits / totalLessons) * 100));
        }
      }

      return {
        id: enr.id,
        userId: enr.userId,
        courseId: enr.courseId,
        paymentId: enr.paymentId,
        status: enr.status,
        enrolledAt: enr.enrolledAt,
        completedAt: enr.completedAt,
        createdAt: enr.createdAt,
        user: enr.user,
        course: {
          id: enr.course?.id,
          title: enr.course?.title
        },
        progress: {
          isCompleted,
          percentage,
          totalLessons,
          completedLessons
        }
      };
    });

    res.json({ success: true, data: { items: enrichedItems, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const getEnrollmentById = async (req: Request, res: Response) => {
  try {
    const enrollment = await prisma.enrollment.findUnique({
      where: { id: (req.params.id as string) },
      include: { user: true, course: true, payment: true }
    });
    res.json({ success: true, data: enrollment });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

// --- Payments ---
export const getPayments = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = getPagination(req);
    const status = req.query.status as string;
    const merchantOrderId = req.query.merchantOrderId as string;
    
    const where: any = {};
    if (status) where.status = status;
    if (merchantOrderId) where.merchantOrderId = { contains: merchantOrderId as string, mode: 'insensitive' };

    const [items, total] = await Promise.all([
      prisma.payment.findMany({
        where, skip, take: limit,
        include: { 
          user: { select: { name: true, email: true } },
          course: { select: { title: true } }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.payment.count({ where })
    ]);
    res.json({ success: true, data: { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const getPaymentById = async (req: Request, res: Response) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { id: (req.params.id as string) },
      include: { user: true, course: true }
    });
    res.json({ success: true, data: payment });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const refundPayment = async (req: Request, res: Response) => {
  try {
    // Basic refund implementation wrapper
    // In production, integrate with PhonePe refund API here
    const payment = await prisma.payment.update({
      where: { id: (req.params.id as string) },
      data: { status: 'REFUNDED' }
    });
    await logAdminAction((req as any).user.id, 'REFUND_PAYMENT', 'Payment', payment.id, null, req);
    res.json({ success: true, data: payment });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

// --- Certificates ---
export const getCertificates = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = getPagination(req);
    const [items, total] = await Promise.all([
      prisma.certificate.findMany({
        skip, take: limit,
        include: { user: { select: { name: true, email: true } }, course: { select: { title: true } } },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.certificate.count()
    ]);
    res.json({ success: true, data: { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const getCertificateById = async (req: Request, res: Response) => {
  try {
    const cert = await prisma.certificate.findUnique({ where: { id: (req.params.id as string) }, include: { user: true, course: true } });
    res.json({ success: true, data: cert });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const revokeCertificate = async (req: Request, res: Response) => {
  try {
    const cert = await prisma.certificate.update({
      where: { id: (req.params.id as string) },
      data: { status: 'REVOKED' }
    });
    await logAdminAction((req as any).user.id, 'REVOKE_CERTIFICATE', 'Certificate', cert.id, null, req);
    res.json({ success: true, data: cert });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

// --- Enquiries ---
export const getEnquiries = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = getPagination(req);
    const [items, total] = await Promise.all([
      prisma.enquiry.findMany({ skip, take: limit, orderBy: { createdAt: 'desc' } }),
      prisma.enquiry.count()
    ]);
    res.json({ success: true, data: { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const getEnquiryById = async (req: Request, res: Response) => {
  try {
    const enquiry = await prisma.enquiry.findUnique({ where: { id: (req.params.id as string) } });
    res.json({ success: true, data: enquiry });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const updateEnquiryStatus = async (req: Request, res: Response) => {
  try {
    const enquiry = await prisma.enquiry.update({ where: { id: (req.params.id as string) }, data: { status: req.body.status } });
    res.json({ success: true, data: enquiry });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const deleteEnquiry = async (req: Request, res: Response) => {
  try {
    await prisma.enquiry.delete({ where: { id: (req.params.id as string) } });
    res.json({ success: true, message: 'Enquiry deleted successfully' });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

/**
 * Public endpoint to submit contact / enquiry form
 */
export const submitPublicEnquiry = async (req: Request, res: Response) => {
  try {
    const { name, mobile, email, category, type, courseTitle, location, message } = req.body;

    if (!name || !mobile) {
      return res.status(400).json({ success: false, error: { message: 'Name and mobile number are required.' } });
    }

    // Determine readable type label
    let typeLabel = 'General Enquiry';
    if (type === 'ONLINE_CLASS') typeLabel = 'Online Class';
    else if (type === 'OFFLINE_CLASS') typeLabel = 'Offline Direct Class';
    else if (type === 'VARMA_TREATMENT') typeLabel = 'Varma Treatment';

    // Build subject line
    let subject = `[${typeLabel}]`;
    if (courseTitle) subject += ` ${courseTitle}`;
    if (location) subject += ` (${location})`;

    // Store in DB
    const enquiry = await prisma.enquiry.create({
      data: {
        name: name.trim(),
        email: email ? email.trim() : 'no-email@jadmaa.com',
        phone: mobile.trim(),
        subject,
        message: message ? message.trim() : `Enquiry for ${typeLabel}`,
        status: 'NEW',
      },
    });

    // Send email alert to admin(s) and customer before returning response
    const emailTasks: Promise<any>[] = [
      sendEnquiryAdminNotificationEmail({
        name: name.trim(),
        phone: mobile.trim(),
        email: email ? email.trim() : undefined,
        category: category === 'TREATMENT' ? 'TREATMENT' : 'CLASS',
        type: type || (category === 'TREATMENT' ? 'VARMA_TREATMENT' : 'OFFLINE_CLASS'),
        typeLabel,
        courseTitle: courseTitle ? courseTitle.trim() : undefined,
        location: location ? location.trim() : undefined,
        message: message ? message.trim() : undefined,
      }).catch((err) => {
        console.error('[EnquiryController] Error sending admin notification email:', err);
      }),
    ];

    if (email && email.trim().includes('@')) {
      const cleanEmail = email.trim();
      const cleanName = name.trim();

      emailTasks.push(
        BrevoService.addContactToMarketingList(cleanEmail, cleanName).catch((err) => {
          console.warn('[EnquiryController] Warning syncing lead to Brevo list:', err);
        }),
        sendEnquiryUserAcknowledgementEmail({
          name: cleanName,
          email: cleanEmail,
          phone: mobile.trim(),
          typeLabel,
          courseTitle: courseTitle ? courseTitle.trim() : undefined,
          location: location ? location.trim() : undefined,
        }).then((delivery) => {
          if (!delivery.success) {
            console.warn('[EnquiryController] Enquiry confirmation not accepted by email provider:', delivery.reason);
          }
        }).catch((err) => {
          console.warn('[EnquiryController] Warning sending customer confirmation email:', err);
        })
      );
    }

    await Promise.allSettled(emailTasks);

    res.status(201).json({
      success: true,
      message: 'Enquiry submitted successfully. Our team will contact you shortly.',
      data: enquiry,
    });
  } catch (err: any) {
    console.error('[EnquiryController] submitPublicEnquiry error:', err);
    res.status(500).json({ success: false, error: { message: err.message || 'Server error while submitting enquiry.' } });
  }
};

// --- Administrators (Super Admin) ---
export const getAdministrators = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = getPagination(req);
    const where = { role: { in: ['ADMIN', 'SUPER_ADMIN'] as any } };
    const [items, total] = await Promise.all([
      prisma.user.findMany({ where, skip, take: limit, select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true }, orderBy: { createdAt: 'desc' } }),
      prisma.user.count({ where })
    ]);
    res.json({ success: true, data: { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const createAdministrator = async (req: Request, res: Response) => {
  try {
    const { email, password, name, role } = req.body;
    if (role !== 'ADMIN' && role !== 'SUPER_ADMIN') throw new Error('Invalid role');
    if (!password || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ success: false, error: { message: 'Password is required and must be at least 8 characters' } });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const admin = await prisma.user.create({ data: { name, email, passwordHash, role } });
    await logAdminAction((req as any).user.id, 'CREATE_ADMIN', 'User', admin.id, { role }, req);
    res.json({ success: true, data: { id: admin.id, name: admin.name, email: admin.email, role: admin.role } });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const updateAdministrator = async (req: Request, res: Response) => {
  try {
    const { role } = req.body;
    if (role !== 'ADMIN' && role !== 'SUPER_ADMIN') throw new Error('Invalid role');
    const admin = await prisma.user.update({ where: { id: (req.params.id as string) }, data: { role } });
    await logAdminAction((req as any).user.id, 'UPDATE_ADMIN_ROLE', 'User', admin.id, { role }, req);
    res.json({ success: true, data: { id: admin.id, role: admin.role } });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const updateAdministratorStatus = async (req: Request, res: Response) => {
  try {
    const admin = await prisma.user.update({ where: { id: (req.params.id as string) }, data: { isActive: req.body.isActive } });
    await logAdminAction((req as any).user.id, 'UPDATE_ADMIN_STATUS', 'User', admin.id, { isActive: req.body.isActive }, req);
    res.json({ success: true, data: { id: admin.id, isActive: admin.isActive } });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const getAuditLogs = async (req: Request, res: Response) => {
  try {
    const { page, limit, skip } = getPagination(req);
    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({ skip, take: limit, include: { actor: { select: { email: true } } }, orderBy: { createdAt: 'desc' } }),
      prisma.auditLog.count()
    ]);
    res.json({ success: true, data: { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } } });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

// --- Settings ---
import { invalidateSettingsCache } from '../../services/settingsCache.service.js';

const sanitizePlainCmsSetting = (key: string, val: string): string => {
  const isPlain =
    key !== 'shop.hero.title' &&
    !key.startsWith('legal.') &&
    !key.endsWith('.image') &&
    !key.endsWith('.logo') &&
    !key.endsWith('.link') &&
    !key.endsWith('.visible') &&
    !key.endsWith('.enabled') &&
    !key.includes('.social.') &&
    (key.startsWith('home.') ||
      key.startsWith('about.') ||
      key.startsWith('courses.') ||
      key.startsWith('contact.') ||
      key.startsWith('site.header.') ||
      key.startsWith('site.footer.'));
  if (!isPlain) return val;
  return val
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\u00A0/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#8217;|&#39;|&#x27;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .trim();
};

export const getSettings = async (req: Request, res: Response) => {
  try {
    const settings = await prisma.systemSetting.findMany({ orderBy: { key: 'asc' } });
    const sanitized = settings.map((s) => ({
      ...s,
      value: sanitizePlainCmsSetting(s.key, s.value),
    }));
    res.json({ success: true, data: sanitized });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};

export const updateSettings = async (req: Request, res: Response) => {
  try {
    // Support batch array `{ settings: [{ key, value, description }] }` or single `{ key, value, description }`
    if (Array.isArray(req.body?.settings)) {
      const entries = req.body.settings.filter((item: any) => item && typeof item.key === 'string' && item.key.trim().length > 0);
      if (entries.length === 0) {
        return res.status(400).json({ success: false, error: { message: 'No valid settings provided' } });
      }
      const results = await prisma.$transaction(
        entries.map((item: any) => {
          const cleanKey = item.key.trim();
          const rawValue = item.value !== undefined && item.value !== null ? String(item.value) : '';
          const cleanValue = sanitizePlainCmsSetting(cleanKey, rawValue);
          return prisma.systemSetting.upsert({
            where: { key: cleanKey },
            update: { value: cleanValue, ...(item.description !== undefined ? { description: item.description } : {}) },
            create: { key: cleanKey, value: cleanValue, description: item.description ?? null }
          });
        })
      );
      invalidateSettingsCache();
      await logAdminAction((req as any).user.id, 'UPDATE_SETTINGS_BATCH', 'SystemSetting', 'batch', { keys: entries.map((e: any) => e.key) }, req);
      return res.json({ success: true, data: results });
    }

    const { key, value, description } = req.body || {};
    if (!key || typeof key !== 'string' || !key.trim()) {
      return res.status(400).json({ success: false, error: { message: 'Setting key is required' } });
    }
    const cleanKey = key.trim();
    const rawValue = value !== undefined && value !== null ? String(value) : '';
    const cleanValue = sanitizePlainCmsSetting(cleanKey, rawValue);

    const setting = await prisma.systemSetting.upsert({
      where: { key: cleanKey },
      update: { value: cleanValue, ...(description !== undefined ? { description } : {}) },
      create: { key: cleanKey, value: cleanValue, description: description ?? null }
    });
    invalidateSettingsCache();
    await logAdminAction((req as any).user.id, 'UPDATE_SETTING', 'SystemSetting', setting.id, { key: cleanKey }, req);
    res.json({ success: true, data: setting });
  } catch (err: any) { res.status(500).json({ success: false, error: { message: err.message } }); }
};
