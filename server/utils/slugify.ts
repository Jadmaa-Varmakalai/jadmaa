export * from '../../src/lib/seo/slug.js';

/**
 * Checks database model to ensure slug uniqueness. If collision exists, appends numeric suffixes.
 */
export async function getUniqueSlug(
  modelDelegate: { findFirst: (args: any) => Promise<any> },
  baseSlug: string,
  excludeId?: string
): Promise<string> {
  let candidate = baseSlug;
  let counter = 1;

  while (true) {
    const existing = await modelDelegate.findFirst({
      where: {
        slug: candidate,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (!existing) {
      return candidate;
    }

    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
}
