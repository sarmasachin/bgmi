import { cache } from "react";
import type { Prisma } from "@prisma/client";
import { mockStore } from "@/src/server/mockStore";
import { prisma, tryPrisma, tryPrismaLong } from "@/src/server/dbSafe";
import { extractNewsHtml, extractNewsMeta, type NewsMeta, type NewsSchemaType } from "@/src/lib/newsContent";
import {
  coerceNewsCategory,
  normalizeExtraCategories,
  type NewsCategorySlug,
} from "@/src/lib/newsCategories";
import { buildNewsContent, newsMetaPatchFromInput, resolveNewsCanonicalUrl } from "@/src/server/repositories/newsContentWrite";
import {
  newsSlugExists,
  newsTitleExists,
  normalizeNewsSlug,
  resolveCategoriesFromInput,
} from "@/src/server/repositories/newsSlugChecks";
import { bumpSitemapLastmod } from "@/src/server/repositories/sitemapLastmodRepository";

export type { NewsMeta };
export { extractNewsHtml, extractNewsMeta, resolveNewsCanonicalUrl, newsSlugExists, newsTitleExists };

export type NewsInput = {
  title: string;
  slug: string;
  excerpt?: string;
  content?: string;
  featureImage?: string;
  status: string;
  primaryCategory?: string;
  extraCategories?: string[];
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
  ogImageUrl?: string;
  socialTitle?: string;
  socialDescription?: string;
  socialImageAlt?: string;
  metaKeywords?: string;
  schemaType?: NewsSchemaType;
};

function readPrimaryCategory(item: { primaryCategory?: string | null }) {
  return coerceNewsCategory(item.primaryCategory);
}

function readExtraCategories(
  primary: NewsCategorySlug,
  item: { extraCategories?: string[] | null },
) {
  return normalizeExtraCategories(primary, item.extraCategories);
}

function articleBelongsToCategory(
  item: { primaryCategory?: string | null; extraCategories?: string[] | null },
  category: NewsCategorySlug,
) {
  const primary = readPrimaryCategory(item);
  if (primary === category) return true;
  return readExtraCategories(primary, item).includes(category);
}

export async function listNews(page: number, pageSize: number) {
  const dbResult = await tryPrisma(async () => {
    const [data, total] = await Promise.all([
      prisma.newsPost.findMany({
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.newsPost.count(),
    ]);
    return { data, total };
  });

  if (dbResult) return dbResult;
  const start = (page - 1) * pageSize;
  return {
    data: mockStore.news.slice(start, start + pageSize),
    total: mockStore.news.length,
  };
}

export async function listPublishedNews(page: number, pageSize: number) {
  const dbResult = await tryPrisma(async () => {
    const [data, total] = await Promise.all([
      prisma.newsPost.findMany({
        where: { status: "published" },
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.newsPost.count({
        where: { status: "published" },
      }),
    ]);
    return { data, total };
  });

  if (dbResult) return dbResult;
  const onlyPublished = mockStore.news.filter((item) => item.status === "published");
  const start = (page - 1) * pageSize;
  return {
    data: onlyPublished.slice(start, start + pageSize),
    total: onlyPublished.length,
  };
}

export async function listPublishedNewsByCategory(
  category: NewsCategorySlug,
  page: number,
  pageSize: number,
) {
  const dbResult = await tryPrisma(async () => {
    const where: Prisma.NewsPostWhereInput = {
      status: "published",
      OR: [{ primaryCategory: category }, { extraCategories: { has: category } }],
    };
    const [data, total] = await Promise.all([
      prisma.newsPost.findMany({
        where,
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.newsPost.count({ where }),
    ]);
    return { data, total };
  });

  if (dbResult) return dbResult;
  const onlyPublished = mockStore.news.filter(
    (item) => item.status === "published" && articleBelongsToCategory(item, category),
  );
  const start = (page - 1) * pageSize;
  return {
    data: onlyPublished.slice(start, start + pageSize),
    total: onlyPublished.length,
  };
}

/** All published news for sitemap.xml (slug + primary category + dates). */
export async function listPublishedNewsForSitemap() {
  const dbResult = await tryPrismaLong(async () =>
    prisma.newsPost.findMany({
      where: { status: "published" },
      select: {
        slug: true,
        primaryCategory: true,
        extraCategories: true,
        updatedAt: true,
        featureImage: true,
      },
      orderBy: [{ updatedAt: "desc" }],
    }),
  );
  if (dbResult) return dbResult;

  return mockStore.news
    .filter((item) => item.status === "published" && item.slug)
    .map((item) => ({
      slug: item.slug,
      primaryCategory: readPrimaryCategory(item),
      extraCategories: Array.isArray(item.extraCategories) ? item.extraCategories : [],
      updatedAt: item.updatedAt ? new Date(item.updatedAt) : undefined,
      featureImage: item.featureImage ?? null,
    }));
}

export async function getNewsById(id: string) {
  const dbResult = await tryPrisma(async () => prisma.newsPost.findUnique({ where: { id } }));
  if (dbResult) return dbResult;
  return mockStore.news.find((item) => item.id === id) ?? null;
}

export const getPublishedNewsBySlug = cache(async function getPublishedNewsBySlug(slug: string) {
  const normalized = normalizeNewsSlug(slug);
  const dbResult = await tryPrismaLong(async () =>
    prisma.newsPost.findFirst({
      where: { slug: { equals: normalized, mode: "insensitive" }, status: "published" },
    }),
  );
  if (dbResult) return dbResult;
  return (
    mockStore.news.find(
      (item) => normalizeNewsSlug(item.slug) === normalized && item.status === "published",
    ) ?? null
  );
});

export async function createNews(input: NewsInput) {
  const slug = normalizeNewsSlug(input.slug);
  if (!slug) throw new Error("INVALID_SLUG");
  if (await newsSlugExists(slug)) throw new Error("SLUG_EXISTS");
  if (await newsTitleExists(input.title)) throw new Error("TITLE_EXISTS");

  const { primaryCategory, extraCategories } = resolveCategoriesFromInput(input);
  const content = buildNewsContent({
    html: input.content ?? "",
    metaPatch: newsMetaPatchFromInput({ ...input, primaryCategory }),
  });

  const dbResult = await tryPrismaLong(async () =>
    prisma.newsPost.create({
      data: {
        title: input.title,
        slug,
        excerpt: input.excerpt,
        featureImage: input.featureImage,
        status: input.status,
        primaryCategory,
        extraCategories,
        seoTitle: input.seoTitle?.trim() || null,
        seoDescription: input.seoDescription?.trim() || null,
        content,
      },
    }),
  );
  if (dbResult) {
    bumpSitemapLastmod(["/news", `/${primaryCategory}`]);
    return dbResult;
  }

  const item = {
    id: `n${Date.now()}`,
    title: input.title,
    slug,
    excerpt: input.excerpt ?? "",
    featureImage: input.featureImage ?? "",
    status: input.status,
    primaryCategory,
    extraCategories,
    seoTitle: input.seoTitle?.trim() || "",
    seoDescription: input.seoDescription?.trim() || "",
    content,
  };
  mockStore.news.unshift(item);
  bumpSitemapLastmod(["/news", `/${primaryCategory}`]);
  return item;
}

export async function updateNewsStatus(id: string, status: string) {
  const dbResult = await tryPrismaLong(async () => {
    const existing = await prisma.newsPost.findUnique({ where: { id } });
    if (!existing) return null;

    const nextPublishedAt = status === "published" ? new Date() : null;

    return prisma.newsPost.update({
      where: { id },
      data: { status, publishedAt: nextPublishedAt },
    });
  });
  if (dbResult) {
    bumpSitemapLastmod(["/news", `/${readPrimaryCategory(dbResult)}`]);
    return dbResult;
  }

  const item = mockStore.news.find((news) => news.id === id);
  if (!item) return null;
  if (status === "published") {
    (item as { publishedAt?: string }).publishedAt = new Date().toISOString();
  }
  if (status !== "published") {
    delete (item as { publishedAt?: string }).publishedAt;
  }
  item.status = status;
  bumpSitemapLastmod(["/news", `/${readPrimaryCategory(item)}`]);
  return item;
}

export async function updateNews(
  input: Omit<NewsInput, "status"> & { id: string; status?: "draft" | "published" },
) {
  const slug = normalizeNewsSlug(input.slug);
  if (!slug) throw new Error("INVALID_SLUG");
  if (await newsSlugExists(slug, input.id)) throw new Error("SLUG_EXISTS");
  if (await newsTitleExists(input.title, input.id)) throw new Error("TITLE_EXISTS");

  const { primaryCategory, extraCategories } = resolveCategoriesFromInput(input);

  const dbResult = await tryPrismaLong(async () => {
    const existing = await prisma.newsPost.findUnique({ where: { id: input.id } });
    if (!existing) return null;

    let nextPublishedAt: Date | null | undefined = undefined;
    if (input.status === "published" || (!input.status && existing.status === "published")) {
      nextPublishedAt = new Date();
    } else if (input.status === "draft") {
      nextPublishedAt = null;
    }

    return prisma.newsPost.update({
      where: { id: input.id },
      data: {
        title: input.title,
        slug,
        excerpt: input.excerpt,
        featureImage: input.featureImage,
        primaryCategory,
        extraCategories,
        seoTitle: input.seoTitle?.trim() || null,
        seoDescription: input.seoDescription?.trim() || null,
        content: buildNewsContent({
          html: input.content ?? "",
          existing: existing.content,
          metaPatch: newsMetaPatchFromInput({ ...input, primaryCategory }),
        }),
        status: input.status ?? undefined,
        publishedAt: nextPublishedAt,
      },
    });
  });
  if (dbResult) {
    bumpSitemapLastmod(["/news", `/${primaryCategory}`]);
    return dbResult;
  }

  const item = mockStore.news.find((news) => news.id === input.id);
  if (!item) return null;
  item.title = input.title;
  item.slug = slug;
  item.excerpt = input.excerpt ?? "";
  item.featureImage = input.featureImage ?? "";
  item.primaryCategory = primaryCategory;
  item.extraCategories = extraCategories;
  (item as { seoTitle?: string }).seoTitle = input.seoTitle?.trim() || "";
  (item as { seoDescription?: string }).seoDescription = input.seoDescription?.trim() || "";
  (item as { content?: unknown }).content = buildNewsContent({
    html: input.content ?? "",
    existing: (item as { content?: unknown }).content,
    metaPatch: newsMetaPatchFromInput({ ...input, primaryCategory }),
  });
  if (input.status) {
    item.status = input.status;
  }
  if (input.status === "published" || (!input.status && item.status === "published")) {
    (item as { publishedAt?: string }).publishedAt = new Date().toISOString();
  }
  if (input.status === "draft") {
    delete (item as { publishedAt?: string }).publishedAt;
  }
  bumpSitemapLastmod(["/news", `/${primaryCategory}`]);
  return item;
}

export async function deleteNews(id: string) {
  const dbResult = await tryPrisma(async () => {
    await prisma.newsPost.delete({ where: { id } });
    return true;
  });
  if (dbResult) return true;

  const index = mockStore.news.findIndex((item) => item.id === id);
  if (index === -1) return false;
  mockStore.news.splice(index, 1);
  return true;
}
