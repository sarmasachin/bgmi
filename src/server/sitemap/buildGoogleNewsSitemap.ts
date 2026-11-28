import { newsArticlePath } from "@/src/lib/newsCategories";
import { getSiteUrl } from "@/src/lib/siteUrl";
import { toSitemapLastmodIst } from "@/src/lib/sitemapLastmod";
import { prisma, tryPrismaLong } from "@/src/server/dbSafe";
import type { GoogleNewsSitemapEntry } from "@/src/server/sitemap/sitemapXml";

const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;
const PUBLICATION_NAME = "Sensitivity Settings";

export function isRecentGoogleNews(date: Date, now = new Date()): boolean {
  const age = now.getTime() - date.getTime();
  return age >= 0 && age <= TWO_DAYS_MS;
}

type NewsRow = {
  title: string;
  slug: string;
  primaryCategory: string;
  publishedAt: Date | null;
  createdAt: Date;
};

export function toGoogleNewsEntries(
  rows: NewsRow[],
  now = new Date(),
): GoogleNewsSitemapEntry[] {
  const baseUrl = getSiteUrl();
  const entries: GoogleNewsSitemapEntry[] = [];

  for (const row of rows) {
    const published = row.publishedAt ?? row.createdAt;
    if (!isRecentGoogleNews(published, now)) continue;
    const title = row.title.trim().replace(/\s+/g, " ");
    const slug = row.slug.trim().replace(/^\/+|\/+$/g, "");
    const publicationDate = toSitemapLastmodIst(published);
    if (!title || !slug || !publicationDate) continue;
    entries.push({
      loc: `${baseUrl}${newsArticlePath(row.primaryCategory, slug)}`,
      title,
      publicationDate,
      publicationName: PUBLICATION_NAME,
      language: "en",
    });
  }

  return entries;
}

export async function buildGoogleNewsSitemapEntries(): Promise<GoogleNewsSitemapEntry[]> {
  const rows = await tryPrismaLong(() =>
    prisma.newsPost.findMany({
      where: { status: "published" },
      select: {
        title: true,
        slug: true,
        primaryCategory: true,
        publishedAt: true,
        createdAt: true,
      },
      orderBy: [{ publishedAt: "desc" }],
    }),
  );
  if (!rows) return [];
  return toGoogleNewsEntries(rows);
}
