import type { Metadata } from "next";

/** Default social share image — site icon (safe, no game promo art). */
export const DEFAULT_OG_IMAGE_PATH = "/icon.png?v=3";

type SocialShareInput = {
  title: string;
  description: string;
  /** Absolute canonical URL */
  url: string;
  image?: string | null;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  type?: "website" | "article";
  locale?: string;
  /** Other languages present on the same page (not separate URLs). */
  alternateLocales?: string[];
  /** News with no photo must not send the site logo as the article image. */
  omitDefaultImage?: boolean;
};

/**
 * Open Graph + Twitter cards. Falls back to /icon.png?v=3 unless
 * omitDefaultImage is set.
 *
 * Note: do not invent hreflang / alternates.languages unless real
 * alternate-language URLs exist (e.g. /en and /hi).
 */
export function buildSocialMetadata({
  title,
  description,
  url,
  image,
  imageAlt,
  imageWidth,
  imageHeight,
  type = "website",
  locale = "en_US",
  alternateLocales,
  omitDefaultImage = false,
}: SocialShareInput): Pick<Metadata, "openGraph" | "twitter"> {
  const imageUrl = (image && image.trim()) || (omitDefaultImage ? "" : DEFAULT_OG_IMAGE_PATH);
  const alt = (imageAlt && imageAlt.trim()) || title;
  const images = imageUrl
    ? [{ url: imageUrl, width: imageWidth ?? 1200, height: imageHeight ?? 630, alt }]
    : undefined;

  return {
    openGraph: {
      title,
      description,
      url,
      siteName: "Sensitivity Settings",
      locale,
      ...(alternateLocales?.length ? { alternateLocale: alternateLocales } : {}),
      type,
      ...(images ? { images } : {}),
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title,
      description,
      ...(images ? { images: [imageUrl] } : {}),
    },
  };
}
