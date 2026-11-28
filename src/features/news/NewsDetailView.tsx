import { AdSlot } from "@/src/components/AdSlot";
import { ClientErrorBoundary } from "@/src/components/ClientErrorBoundary";
import { HomeHeader } from "@/src/components/HomeHeader";
import { NewsCommentSection } from "@/src/components/NewsCommentSection";
import { RatingWidget } from "@/src/components/RatingWidget";
import { SiteFooter } from "@/src/components/SiteFooter";
import { extractNewsMeta, resolveNewsSchemaType, resolveNewsSeoDescription } from "@/src/lib/newsContent";
import { sanitizeHtml } from "@/src/lib/sanitizeHtml";
import {
  coerceNewsCategory,
  menuGameForNewsCategory,
  newsArticlePath,
  newsCategoryLabel,
  newsCategoryListingPath,
} from "@/src/lib/newsCategories";
import { NewsMoreFromGame } from "@/src/features/news/NewsMoreFromGame";
import "@/src/features/news/newsDetail.css";
import { getAdPlacementVisibility } from "@/src/server/repositories/adPlacementRepository";
import { getPublicAdSlot } from "@/src/server/repositories/adsRepository";
import { listApprovedCommentsByNewsId } from "@/src/server/repositories/commentsRepository";
import { listNewsCategories } from "@/src/server/repositories/newsCategoryRepository";
import { listPublishedNewsByCategory, resolveNewsCanonicalUrl } from "@/src/server/repositories/newsRepository";
import { getRatingSummary } from "@/src/server/repositories/ratingSummaryRepository";
import { getSettings } from "@/src/server/repositories/settingsRepository";
import { getSiteUrl, toCanonicalUrl } from "@/src/lib/siteUrl";
import { breadcrumbListSchema, newsArticleImageUrl, newsArticleSchema } from "@/src/lib/schema";
import { ratingWidgetRemountKey } from "@/src/lib/ratingWidgetKey";
import { buildSocialMetadata } from "@/src/lib/socialMeta";
import { formatNewsPublishedAtIst, latestNewsDateValue } from "@/src/lib/formatNewsPublishedAt";
import {
  applyDiscoverCovers,
  NEWS_FEATURE_HEIGHT,
  NEWS_FEATURE_WIDTH,
} from "@/src/lib/newsDiscoverCover";
import { publicImageSrc } from "@/src/lib/publicImageSrc";

async function firstNewsAdKey(flags: {
  news_detail_bottom: boolean;
  news_detail_mid: boolean;
  news_detail_top: boolean;
}): Promise<string | null> {
  const keys = [
    flags.news_detail_bottom ? "news_detail_bottom" : "",
    flags.news_detail_mid ? "news_detail_mid" : "",
    flags.news_detail_top ? "news_detail_top" : "",
  ].filter(Boolean);
  for (const key of keys) {
    if (await getPublicAdSlot(key)) return key;
  }
  return null;
}
import { renameLiteNewsPost } from "@/src/lib/renameLiteDisplayNames";
import type { Metadata } from "next";
import Link from "next/link";

type NewsDetailItem = {
  id: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  content?: unknown;
  featureImage?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  primaryCategory?: string | null;
  publishedAt?: Date | string | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

export function buildNewsDetailMetadata(item: NewsDetailItem): Metadata {
  item = renameLiteNewsPost(item as unknown as Record<string, unknown>) as unknown as NewsDetailItem;
  const primary = coerceNewsCategory(item.primaryCategory);
  const meta = extractNewsMeta(item.content);
  const articleUrl = resolveNewsCanonicalUrl(item.slug, meta.canonicalUrl, primary);
  const pageTitle = item.seoTitle?.trim() || item.title;
  const description = resolveNewsSeoDescription({
    seoDescription: item.seoDescription,
    excerpt: item.excerpt,
    title: item.title,
  });
  const socialTitle = meta.socialTitle?.trim() || pageTitle;
  const socialDescription = meta.socialDescription?.trim() || description;
  const imageAlt = meta.socialImageAlt?.trim() || item.title;
  const image = newsArticleImageUrl(
    applyDiscoverCovers(publicImageSrc(meta.ogImageUrl) || publicImageSrc(item.featureImage)),
  );
  const keywords = (meta.keywords ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  const social = buildSocialMetadata({
    title: socialTitle,
    description: socialDescription,
    url: articleUrl,
    image,
    imageAlt,
    imageWidth: image.includes("/news-covers/") ? NEWS_FEATURE_WIDTH : undefined,
    imageHeight: image.includes("/news-covers/") ? NEWS_FEATURE_HEIGHT : undefined,
    type: "article",
    omitDefaultImage: true,
  });
  const og = social.openGraph ?? {};

  return {
    title: pageTitle,
    description,
    ...(keywords.length ? { keywords } : {}),
    alternates: { canonical: articleUrl },
    twitter: social.twitter,
    openGraph: {
      ...og,
      type: "article",
      publishedTime: item.publishedAt ? new Date(item.publishedAt).toISOString() : undefined,
      modifiedTime: item.updatedAt ? new Date(item.updatedAt).toISOString() : undefined,
    },
  };
}

export async function NewsDetailView({ item: itemProp }: { item: NewsDetailItem }) {
  const item = renameLiteNewsPost(
    itemProp as unknown as Record<string, unknown>,
  ) as unknown as NewsDetailItem;
  const meta = extractNewsMeta(item.content);
  const imageAlt = meta.socialImageAlt?.trim() || item.title;
  const featureSrc = applyDiscoverCovers(publicImageSrc(item.featureImage));

  const [adPlaces, settings, comments, categories, ratingSummary] = await Promise.all([
    getAdPlacementVisibility(),
    getSettings(),
    listApprovedCommentsByNewsId(item.id),
    listNewsCategories(),
    getRatingSummary("news", item.id).catch(() => null),
  ]);

  const newsAdKey = await firstNewsAdKey(adPlaces.newsArticle);
  const knownSlugs = categories.map((c) => c.slug);
  const primary = coerceNewsCategory(item.primaryCategory, knownSlugs);
  const categoryHref = newsCategoryListingPath(primary);
  const categoryLabel = newsCategoryLabel(primary, categories);
  const related = await listPublishedNewsByCategory(primary, 1, 6);
  const moreNews = (related.data ?? [])
    .filter((row) => row.id !== item.id)
    .slice(0, 5)
    .map((row) => {
      const renamed = renameLiteNewsPost(row as unknown as Record<string, unknown>) as {
        id: string;
        title?: string;
        slug?: string;
        featureImage?: string | null;
        publishedAt?: Date | string | null;
        createdAt?: Date | string;
        updatedAt?: Date | string;
      };
      return {
        id: renamed.id,
        href: newsArticlePath(primary, renamed.slug || renamed.id),
        title: (renamed.title ?? "").trim() || "News",
        date: formatNewsPublishedAtIst(latestNewsDateValue(renamed)),
        image: applyDiscoverCovers(publicImageSrc(renamed.featureImage)),
      };
    });

  const baseUrl = getSiteUrl();
  const articleUrl = resolveNewsCanonicalUrl(item.slug, meta.canonicalUrl, primary);
  const crumbTitle =
    item.title.length > 48 ? `${item.title.slice(0, 45).trimEnd()}…` : item.title;
  const breadcrumbLd = breadcrumbListSchema([
    { name: "Home", url: toCanonicalUrl("/") },
    { name: "News", url: toCanonicalUrl("/news") },
    { name: categoryLabel, url: toCanonicalUrl(categoryHref) },
    { name: item.title, url: articleUrl },
  ]);
  const articleSchema = newsArticleSchema({
    baseUrl,
    headline: item.seoTitle?.trim() || item.title,
    description: resolveNewsSeoDescription({
      seoDescription: item.seoDescription,
      excerpt: item.excerpt,
      title: item.title,
    }),
    datePublished: item.publishedAt ?? item.createdAt,
    dateModified: item.updatedAt,
    image: newsArticleImageUrl(
      applyDiscoverCovers(publicImageSrc(meta.ogImageUrl) || featureSrc),
    ),
    mainEntityOfPage: articleUrl,
    schemaType: resolveNewsSchemaType(meta, item.title),
  });

  return (
    <div>
      <HomeHeader
        siteTitle={settings.homeDisplay.headerTitle}
        navigation={settings.navigation}
        menuGame={menuGameForNewsCategory(primary) ?? undefined}
      />
      <main className="page-container news-detail-page">
        <article className="news-detail-card">
          <nav className="news-detail-breadcrumb" aria-label="Breadcrumb">
            <ol className="news-detail-breadcrumb-list">
              <li>
                <Link href="/">Home</Link>
              </li>
              <li>
                <Link href="/news">News</Link>
              </li>
              <li>
                <Link href={categoryHref}>{categoryLabel}</Link>
              </li>
              <li aria-current="page">{crumbTitle}</li>
            </ol>
          </nav>
          <h1>{item.title}</h1>
          <p className="news-detail-published">
            {formatNewsPublishedAtIst(latestNewsDateValue(item))}
          </p>
          {featureSrc ? (
            <img
              className="news-detail-hero"
              src={featureSrc}
              alt={imageAlt}
              loading="eager"
            />
          ) : null}
          {item.excerpt?.trim() ? (
            <p className="news-detail-lead">{item.excerpt.trim()}</p>
          ) : null}
          {item.content && typeof item.content === "object" && "html" in item.content ? (
            <div
              className="news-detail-body"
              dangerouslySetInnerHTML={{
                __html: applyDiscoverCovers(sanitizeHtml(String(item.content.html ?? ""))),
              }}
            />
          ) : null}
          {newsAdKey ? <AdSlot slotKey={newsAdKey} /> : null}
          <ClientErrorBoundary label="Rating">
            <RatingWidget
              key={ratingWidgetRemountKey("news", item.id)}
              title="Was this article helpful? Tap a star to rate."
              targetType="news"
              targetId={item.id}
              initialSummary={ratingSummary}
            />
          </ClientErrorBoundary>
        </article>
        <ClientErrorBoundary label="Comments">
          <NewsCommentSection newsId={item.id} initialComments={comments} />
        </ClientErrorBoundary>
        <NewsMoreFromGame
          heading={`Latest ${categoryLabel} news`}
          items={moreNews}
          moreHref={categoryHref}
        />
        {breadcrumbLd ? (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
          />
        ) : null}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
        />
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}
