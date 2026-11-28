import { mockStore } from "@/src/server/mockStore";
import { prisma, tryPrisma } from "@/src/server/dbSafe";
import { coerceNewsCategory, normalizeExtraCategories } from "@/src/lib/newsCategories";

export function normalizeNewsSlug(slug: string) {
  return slug.trim().replace(/^\/+|\/+$/g, "").replace(/\s+/g, "-").toLowerCase();
}

function normalizeComparableTitle(title: string) {
  return title.trim().replace(/\s+/g, " ").toLowerCase();
}

export function resolveCategoriesFromInput(input: {
  primaryCategory?: string;
  extraCategories?: string[];
}) {
  const primaryCategory = coerceNewsCategory(input.primaryCategory);
  const extraCategories = normalizeExtraCategories(primaryCategory, input.extraCategories);
  return { primaryCategory, extraCategories };
}

export async function newsSlugExists(slug: string, excludeId?: string) {
  const normalized = normalizeNewsSlug(slug);
  if (!normalized) return false;

  const dbData = await tryPrisma(async () => {
    const found = await prisma.newsPost.findFirst({
      where: excludeId
        ? { slug: { equals: normalized, mode: "insensitive" }, id: { not: excludeId } }
        : { slug: { equals: normalized, mode: "insensitive" } },
      select: { id: true },
    });
    return Boolean(found);
  });

  if (dbData !== null) return dbData;
  return mockStore.news.some(
    (item) => normalizeNewsSlug(item.slug) === normalized && item.id !== excludeId,
  );
}

export async function newsTitleExists(title: string, excludeId?: string) {
  const normalized = normalizeComparableTitle(title);
  if (!normalized) return false;

  const dbData = await tryPrisma(async () => {
    const rows = await prisma.newsPost.findMany({
      where: excludeId ? { id: { not: excludeId } } : undefined,
      select: { id: true, title: true },
    });
    return rows.some((row) => normalizeComparableTitle(row.title) === normalized);
  });

  if (dbData !== null) return dbData;
  return mockStore.news.some(
    (item) =>
      normalizeComparableTitle(item.title) === normalized && item.id !== excludeId,
  );
}
