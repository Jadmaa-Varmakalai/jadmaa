import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import type { Request, Response } from 'express';
import { prisma } from '../server/db.js';
import {
  approveInstructorApplication, createInstructor, getInstructors, removeInstructor, updateInstructorStatus,
} from '../server/modules/admin/admin.controller.js';
import { withdrawInstructorRole } from '../server/modules/instructor/instructor.controller.js';

// Run only against a fresh, disposable local database with the Prisma schema installed.
assert.match(process.env.DATABASE_URL ?? '', /^postgresql:\/\/[^@/]+@127\.0\.0\.1:\d+\/jadinstructortest$/);

type Handler = (req: Request, res: Response) => Promise<unknown>;
const admin = { id: 'fixture-admin', role: 'SUPER_ADMIN', isAdmin: true };
async function call(fn: Handler, props: Record<string, unknown> = {}) {
  let status = 200;
  let payload: any;
  const res = {
    status(code: number) { status = code; return res; },
    json(body: unknown) { payload = body; return res; },
  };
  await fn({ params: {}, query: {}, body: {}, user: admin, ...props } as unknown as Request, res as unknown as Response);
  return { status, payload };
}

try {
  await prisma.user.createMany({ data: [
    { id: admin.id, name: 'Owner', email: 'owner@example.test', passwordHash: 'unused', role: 'SUPER_ADMIN', isAdmin: true },
    { id: 'fixture-old-remove', name: 'Old Removed', email: 'oldremove@example.test', passwordHash: 'unused', role: 'STUDENT' },
    { id: 'fixture-old-withdrawal', name: 'Old Withdrawal', email: 'oldwithdrawal@example.test', passwordHash: 'unused', role: 'STUDENT' },
  ] });
  await prisma.instructor.createMany({ data: [
    { id: 'owner-profile', userId: admin.id, displayName: 'Owner', isActive: true },
    { id: 'old-remove-profile', userId: 'fixture-old-remove', displayName: 'Old Removed', isActive: false },
    { id: 'old-withdraw-profile', userId: 'fixture-old-withdrawal', displayName: 'Old Withdrawal', isActive: false },
  ] });
  await prisma.auditLog.create({ data: {
    actorUserId: admin.id, action: 'REMOVE_INSTRUCTOR', entityType: 'Instructor', entityId: 'old-remove-profile',
  } });
  // The legacy-data backfill must identify prior admin removal without touching self-withdrawal.
  execFileSync(process.execPath, [
    './node_modules/prisma/build/index.js', 'db', 'execute', '--url', process.env.DATABASE_URL!,
    '--file', 'prisma/manual-migrations/20261219_instructor_removal.sql',
  ], { stdio: 'pipe' });
  const candidate = await prisma.user.create({ data: { name: 'Candidate', email: 'candidate@example.test', passwordHash: 'unused', role: 'STUDENT' } });
  async function list(status: 'active' | 'inactive', search?: string) {
    const r = await call(getInstructors, { query: { status, ...(search ? { search } : {}) } });
    assert.equal(r.status, 200, JSON.stringify(r.payload));
    assert.equal(r.payload.data.pagination.total, r.payload.data.items.length);
    return r.payload.data.items.map((i: { userId: string }) => i.userId);
  }
  assert.ok(!(await list('inactive')).includes('fixture-old-remove'), 'legacy admin removal is not shown');
  assert.ok((await list('inactive')).includes('fixture-old-withdrawal'), 'legacy withdrawal stays reactivatable');
  assert.ok((await list('active')).includes('fixture-admin'), 'protected owner stays listed');
  assert.ok(!(await list('active')).includes(candidate.id), 'registration is not approval');
  assert.equal((await call(approveInstructorApplication, { body: { userId: candidate.id } })).status, 409);
  assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: candidate.id } })).role, 'STUDENT');
  await prisma.systemSetting.create({ data: {
    key: `instructor_app_${candidate.id}`, value: JSON.stringify({ userId: candidate.id, status: 'PENDING' }),
  } });
  assert.equal((await call(approveInstructorApplication, { body: { userId: candidate.id } })).status, 200);
  const instructor = await prisma.instructor.findUniqueOrThrow({ where: { userId: candidate.id } });
  const course = await prisma.course.create({ data: { instructorId: instructor.id, title: 'Historical course', slug: 'historical-course', description: 'Fixture', category: 'test', level: 'Beginner' } });
  assert.deepEqual(await list('active', 'Candidate'), [candidate.id]);

  assert.equal((await call(withdrawInstructorRole, { user: { ...candidate, role: 'INSTRUCTOR' } })).status, 200);
  assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: candidate.id } })).role, 'STUDENT');
  assert.ok((await list('inactive')).includes(candidate.id));
  const params = { id: instructor.id };
  assert.equal((await call(updateInstructorStatus, { params, body: { isActive: true } })).status, 200);
  assert.deepEqual(await list('active', 'Candidate'), [candidate.id]);
  assert.equal((await call(updateInstructorStatus, { params, body: { isActive: false } })).status, 200);
  assert.ok((await list('inactive')).includes(candidate.id));
  assert.equal((await call(updateInstructorStatus, { params, body: { isActive: true } })).status, 200);

  assert.equal((await call(removeInstructor, { params })).status, 200);
  const after = await prisma.user.findUniqueOrThrow({ where: { id: candidate.id }, include: { instructorProfile: true } });
  assert.equal(after.role, 'STUDENT');
  assert.equal(after.isActive, true);
  assert.equal(after.instructorProfile?.isActive, false);
  assert.ok(after.instructorProfile?.removedAt);
  assert.equal((await prisma.course.findUniqueOrThrow({ where: { id: course.id } })).instructorId, instructor.id);
  assert.deepEqual(await list('active', 'Candidate'), []);
  assert.deepEqual(await list('inactive', 'Candidate'), []);
  assert.equal((await call(updateInstructorStatus, { params, body: { isActive: true } })).status, 409);
  assert.equal((await call(createInstructor, { body: { email: candidate.email } })).status, 409);
  assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: candidate.id } })).role, 'STUDENT');
  console.log('Instructor lifecycle: pending, approval, revocation, reactivation, deactivation, removal, live-role persistence, legacy backfill, and course preservation passed.');
} finally {
  await prisma.$disconnect();
}
