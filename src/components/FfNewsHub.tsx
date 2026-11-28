"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FREE_FIRE_MAX_PATH } from "@/src/lib/freeFirePages";
import {
  getLiteCalcBrand,
  isFreeFireIndiaPath,
  isHomeFfPath,
  isLiteCalculatorPath,
} from "@/src/lib/gamePagePath";
import { newsCategoryListingPath } from "@/src/lib/newsCategories";
import { applyDiscoverCovers } from "@/src/lib/newsDiscoverCover";
import { publicImageSrc } from "@/src/lib/publicImageSrc";

export const FF_NEWS_HUB_LIMIT = 5;

export type FfNewsHubItem = {
  id: string;
  slug: string;
  href: string;
  title: string;
  excerpt: string;
  dateLabel: string;
  dateIso: string;
  categoryLabel?: string;
  featureImage?: string;
};

type Props = {
  items: FfNewsHubItem[];
  total: number;
  /** When set, BGMI Air calculator pages use these instead of mixed `items`. */
  liteItems?: FfNewsHubItem[];
  liteTotal?: number;
  /** When set, PUBG Mobile Flash calculator pages use these instead of BGMI Air news. */
  pubgMobileLiteItems?: FfNewsHubItem[];
  pubgMobileLiteTotal?: number;
  indiaItems?: FfNewsHubItem[];
  indiaTotal?: number;
};

/**
 * Home / FF Max / Lite calculators — latest news hub: feature image + horizontal scroll, max 5.
 */
export function FfNewsHub({
  items,
  total,
  liteItems,
  liteTotal,
  pubgMobileLiteItems,
  pubgMobileLiteTotal,
  indiaItems,
  indiaTotal,
}: Props) {
  const pathname = usePathname() ?? "";
  const isIndia = isFreeFireIndiaPath(pathname);
  const isHome = isHomeFfPath(pathname);
  const isMax = pathname === FREE_FIRE_MAX_PATH;
  const isLite = isLiteCalculatorPath(pathname);
  if (!isHome && !isMax && !isLite) return null;

  const liteBrand = getLiteCalcBrand(pathname);
  const sourceItems =
    isIndia && indiaItems
      ? indiaItems
      : liteBrand === "pubg-mobile-lite" && pubgMobileLiteItems
      ? pubgMobileLiteItems
      : isLite && liteItems
        ? liteItems
        : items;
  const sourceTotal =
    isIndia && typeof indiaTotal === "number"
      ? indiaTotal
      : liteBrand === "pubg-mobile-lite" && typeof pubgMobileLiteTotal === "number"
      ? pubgMobileLiteTotal
      : isLite && typeof liteTotal === "number"
        ? liteTotal
        : total;
  const visible = sourceItems.slice(0, FF_NEWS_HUB_LIMIT);
  if (!visible.length) return null;

  const shown = visible.length;
  const title = isIndia
    ? "Latest Free Fire India news"
    : isLite
    ? liteBrand === "pubg-mobile-lite"
      ? "Latest PUBG Mobile Flash news"
      : "Latest BGMI Air news"
    : isMax
      ? "Latest Free Fire Max news"
      : "Latest News";
  const lead = isIndia
    ? `Latest ${shown} Free Fire India ${shown === 1 ? "story" : "stories"} — swipe sideways to browse`
    : isLite
    ? liteBrand === "pubg-mobile-lite"
      ? `Latest ${shown} PUBG Mobile Flash ${shown === 1 ? "story" : "stories"} — swipe sideways to browse`
      : `Latest ${shown} BGMI Air ${shown === 1 ? "story" : "stories"} — swipe sideways to browse`
    : isMax
      ? `Updates & guides for Max players — latest ${shown} ${shown === 1 ? "post" : "posts"}`
      : `Latest ${shown} ${shown === 1 ? "story" : "stories"} from all games — swipe sideways to browse`;

  const viewAllHref = isIndia
    ? newsCategoryListingPath("free-fire-india")
    : liteBrand === "pubg-mobile-lite"
      ? newsCategoryListingPath("pubg-mobile-lite")
      : liteBrand === "bgmi-lite"
        ? newsCategoryListingPath("bgmi-lite")
        : "/news";
  const viewAllLabel = isIndia
    ? "View all Free Fire India news"
    : liteBrand === "pubg-mobile-lite"
      ? "View all PUBG Mobile Flash news"
      : liteBrand === "bgmi-lite"
        ? "View all BGMI Air news"
        : "View all news";

  return (
    <section className="ff-news-hub" aria-labelledby="ff-news-hub-title">
      <div className="ff-news-hub-head">
        <h2 id="ff-news-hub-title" className="ff-news-hub-title">
          {title}
        </h2>
        <p className="ff-news-hub-lead">
          {lead}
          {sourceTotal > shown ? ` · ${sourceTotal} on site` : ""}.
        </p>
      </div>

      <div
        className="ff-news-hub-scroll"
        role="list"
        aria-label="Latest news stories"
      >
        {visible.map((item) => {
          const imageSrc = applyDiscoverCovers(publicImageSrc(item.featureImage));
          return (
          <Link
            key={item.id}
            href={item.href}
            className="ff-news-hub-card"
            role="listitem"
          >
            {imageSrc ? (
              <img
                className="ff-news-hub-card-image"
                src={imageSrc}
                alt=""
                loading="lazy"
              />
            ) : (
              <div className="ff-news-hub-card-image is-placeholder" aria-hidden />
            )}
            <span className="ff-news-hub-card-body">
              <span className="ff-news-hub-card-meta">
                <span className="ff-news-hub-pill">{item.categoryLabel ?? "News"}</span>
                <time dateTime={item.dateIso}>{item.dateLabel}</time>
              </span>
              <h3 className="ff-news-hub-card-title">{item.title}</h3>
              {item.excerpt ? (
                <p className="ff-news-hub-card-excerpt">{item.excerpt}</p>
              ) : null}
              <span className="ff-news-hub-card-more">
                Read more
                <i className="fa-solid fa-arrow-right" aria-hidden />
              </span>
            </span>
          </Link>
          );
        })}
      </div>

      <Link className="ff-news-hub-cta" href={viewAllHref}>
        {viewAllLabel}
        <i className="fa-solid fa-arrow-right" aria-hidden />
      </Link>
    </section>
  );
}
