import {
  canonicalNewsCategorySlug,
  newsArticlePath,
  newsCategoryListingPath,
  newsCategoryRelatedContentPath,
} from "@/src/lib/newsCategories";
import { applyDiscoverCovers } from "@/src/lib/newsDiscoverCover";
import { publicImageSrc } from "@/src/lib/publicImageSrc";
import { getSiteUrl, toCanonicalUrl } from "@/src/lib/siteUrl";
import { legalSlugToSitemapPath, pickLatestDate, toSitemapLastmodIst } from "@/src/lib/sitemapLastmod";
import { listPublishedLegalForSitemap } from "@/src/server/repositories/legalPagesRepository";
import { listNewsCategorySlugs } from "@/src/server/repositories/newsCategoryRepository";
import { listPublishedNewsForSitemap } from "@/src/server/repositories/newsRepository";
import { listPublishedPagesForSitemap } from "@/src/server/repositories/pagesSitemapRepository";
import {
  getSitemapLastmodMap,
  resolveSitemapLastmod,
} from "@/src/server/repositories/sitemapLastmodRepository";
import { RESERVED_PUBLIC_SLUGS } from "@/src/lib/reservedPublicSlugs";
import type { SitemapUrlEntry } from "@/src/server/sitemap/sitemapXml";

function toPathFromCmsSlug(slug: string, reserved: Set<string>): string | null {
  const cleaned = slug.trim().replace(/^\/+|\/+$/g, "");
  if (!cleaned) return null;
  const top = cleaned.split("/")[0]?.toLowerCase() ?? "";
  if (reserved.has(top)) return null;
  return `/${cleaned}`;
}

function row(baseUrl: string, path: string, lastmod: string | undefined): SitemapUrlEntry {
  return {
    loc: `${baseUrl}${path}`,
    ...(lastmod ? { lastmod } : {}),
  };
}

function absoluteImage(raw?: string | null): string | undefined {
  const src = publicImageSrc(raw);
  if (!src) return undefined;
  const abs = toCanonicalUrl(src);
  return abs.startsWith("http://") || abs.startsWith("https://") ? abs : undefined;
}

export async function buildPageSitemapEntries(): Promise<SitemapUrlEntry[]> {
  const baseUrl = getSiteUrl();
  const lastmodMap = await getSitemapLastmodMap();
  const lastmod = (path: string) => toSitemapLastmodIst(resolveSitemapLastmod(lastmodMap, path));
  const categorySlugs = await listNewsCategorySlugs();
  const reserved = new Set([...RESERVED_PUBLIC_SLUGS, ...categorySlugs]);

  const staticEntries: SitemapUrlEntry[] = [
    row(baseUrl, "/", lastmod("/")),
    row(baseUrl, "/free-fire-india", lastmod("/free-fire-india")),
    row(baseUrl, "/bgmi", lastmod("/bgmi")),
    row(baseUrl, "/bgmi-apk", lastmod("/bgmi-apk")),
    row(baseUrl, "/bgmi-redeem-code", lastmod("/bgmi-redeem-code")),
    row(baseUrl, "/bgmi-air", lastmod("/bgmi-air")),
    row(baseUrl, "/bgmi-air-apk", lastmod("/bgmi-air-apk")),
    row(baseUrl, "/bgmi-air-redeem-code", lastmod("/bgmi-air-redeem-code")),
    row(baseUrl, "/bgmi-air-stylish-name", lastmod("/bgmi-air-stylish-name")),
    row(baseUrl, "/pubg-mobile-flash", lastmod("/pubg-mobile-flash")),
    row(baseUrl, "/pubg-mobile-flash-apk", lastmod("/pubg-mobile-flash-apk")),
    row(baseUrl, "/pubg-mobile-flash-redeem-code", lastmod("/pubg-mobile-flash-redeem-code")),
    row(baseUrl, "/pubg-mobile-flash-name", lastmod("/pubg-mobile-flash-name")),
    row(baseUrl, "/free-fire-redeem-code", lastmod("/free-fire-redeem-code")),
    row(baseUrl, "/free-fire-india-redeem-code", lastmod("/free-fire-india-redeem-code")),
    row(baseUrl, "/free-fire-stylish-name", lastmod("/free-fire-stylish-name")),
    row(baseUrl, "/free-fire-india-stylish-name", lastmod("/free-fire-india-stylish-name")),
    row(baseUrl, "/free-fire-max-redeem-code", lastmod("/free-fire-max-redeem-code")),
    row(baseUrl, "/free-fire-max-stylish-name", lastmod("/free-fire-max-stylish-name")),
    row(baseUrl, "/pubg", lastmod("/pubg")),
    row(baseUrl, "/pubg-apk", lastmod("/pubg-apk")),
    row(baseUrl, "/free-fire-apk", lastmod("/free-fire-apk")),
    row(baseUrl, "/free-fire-india-apk", lastmod("/free-fire-india-apk")),
    row(baseUrl, "/free-fire-max-apk", lastmod("/free-fire-max-apk")),
    row(baseUrl, "/pubg-redeem-code", lastmod("/pubg-redeem-code")),
    row(baseUrl, "/pubg-mobile-codes", lastmod("/pubg-mobile-codes")),
    row(baseUrl, "/free-fire-max-sensitivity-settings-calculator", lastmod("/free-fire-max-sensitivity-settings-calculator")),
    row(baseUrl, "/free-fire-advance-server", lastmod("/free-fire-advance-server")),
    row(baseUrl, "/gta-6-sensitivity-settings-calculator", lastmod("/gta-6-sensitivity-settings-calculator")),
    row(baseUrl, "/gta-6-cheat-code", lastmod("/gta-6-cheat-code")),
    row(baseUrl, "/gta-6-apk", lastmod("/gta-6-apk")),
    row(baseUrl, "/privacy", lastmod("/privacy")),
    row(baseUrl, "/terms", lastmod("/terms")),
    row(baseUrl, "/contact", lastmod("/contact")),
    row(baseUrl, "/disclaimer", lastmod("/disclaimer")),
    row(baseUrl, "/dmca", lastmod("/dmca")),
    row(baseUrl, "/about-us", lastmod("/about-us")),
  ];

  const seen = new Set(staticEntries.map((e) => e.loc));
  const [legalRows, pageRows] = await Promise.all([
    listPublishedLegalForSitemap(),
    listPublishedPagesForSitemap(),
  ]);

  const extraLegal: SitemapUrlEntry[] = [];
  for (const item of legalRows) {
    const path = legalSlugToSitemapPath(item.slug);
    if (
      !path ||
      path === "/privacy" ||
      path === "/terms" ||
      path === "/disclaimer" ||
      path === "/dmca" ||
      path === "/about-us"
    ) {
      continue;
    }
    const loc = `${baseUrl}${path}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    extraLegal.push(row(baseUrl, path, toSitemapLastmodIst(item.updatedAt)));
  }

  const pageEntries: SitemapUrlEntry[] = [];
  for (const item of pageRows) {
    const path = toPathFromCmsSlug(item.slug, reserved);
    if (!path) continue;
    const loc = `${baseUrl}${path}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    pageEntries.push(row(baseUrl, path, toSitemapLastmodIst(item.updatedAt)));
  }

  return [...staticEntries, ...extraLegal, ...pageEntries];
}

export async function buildNewsSitemapEntries(): Promise<SitemapUrlEntry[]> {
  const baseUrl = getSiteUrl();
  const lastmodMap = await getSitemapLastmodMap();
  const categorySlugs = await listNewsCategorySlugs();
  const newsRows = await listPublishedNewsForSitemap();
  const listingStamp = pickLatestDate(
    resolveSitemapLastmod(lastmodMap, "/news"),
    ...newsRows.map((item) => item.updatedAt),
  );
  const listingLastmod = toSitemapLastmodIst(listingStamp);

  const seen = new Set<string>();
  const categoryStamp = new Map<string, Date>();
  const articles: SitemapUrlEntry[] = [];

  for (const item of newsRows) {
    const stamp = item.updatedAt ? new Date(item.updatedAt) : undefined;
    if (stamp && !Number.isNaN(stamp.getTime())) {
      const cats = new Set<string>([item.primaryCategory, ...(item.extraCategories ?? [])]);
      for (const cat of cats) {
        const raw = (cat || "").trim().toLowerCase();
        if (!raw) continue;
        const key = canonicalNewsCategorySlug(raw);
        const prev = categoryStamp.get(key);
        if (!prev || stamp.getTime() > prev.getTime()) categoryStamp.set(key, stamp);
      }
    }

    const slug = (item.slug || "").trim().replace(/^\/+|\/+$/g, "");
    if (!slug) continue;
    const path = newsArticlePath(item.primaryCategory, slug);
    const loc = `${baseUrl}${path}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    const image = absoluteImage(applyDiscoverCovers(item.featureImage || ""));
    const articleLastmod = toSitemapLastmodIst(item.updatedAt);
    articles.push({
      loc,
      ...(articleLastmod ? { lastmod: articleLastmod } : {}),
      ...(image ? { images: [image] } : {}),
    });
  }

  const hubs: SitemapUrlEntry[] = [row(baseUrl, "/news", listingLastmod)];
  seen.add(`${baseUrl}/news`);

  for (const cat of categorySlugs) {
    const path = newsCategoryListingPath(cat);
    const loc = `${baseUrl}${path}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    const canonical = canonicalNewsCategorySlug(cat);
    const related = newsCategoryRelatedContentPath(canonical);
    const hubStamp = pickLatestDate(
      categoryStamp.get(canonical),
      categoryStamp.get(cat),
      related ? resolveSitemapLastmod(lastmodMap, related) : undefined,
      listingStamp,
    );
    hubs.push(row(baseUrl, path, toSitemapLastmodIst(hubStamp)));
  }

  return [...hubs, ...articles];
}
