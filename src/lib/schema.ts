import { schemaHeadline } from "@/src/lib/newsContent";
import { DEFAULT_OG_IMAGE_PATH } from "@/src/lib/socialMeta";

type FaqInput = { question: string; answer: string };

function absoluteAsset(baseUrl: string, path: string) {
  const base = baseUrl.replace(/\/+$/, "");
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${base}${p}`;
}

function absoluteContentUrl(baseUrl: string, value: string) {
  const v = value.trim();
  if (v.startsWith("https://") || v.startsWith("http://")) return v;
  return absoluteAsset(baseUrl, v);
}

export function organizationSchema(baseUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Sensitivity Settings",
    url: baseUrl,
    logo: absoluteAsset(baseUrl, "/icon.png"),
  };
}

export function websiteSchema(baseUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Sensitivity Settings",
    url: baseUrl,
    publisher: {
      "@type": "Organization",
      name: "Sensitivity Settings",
      url: baseUrl,
      logo: absoluteAsset(baseUrl, "/icon.png"),
    },
  };
}

/**
 * FAQPage schema from on-page FAQ items only.
 * Returns null when empty so callers skip the script tag.
 */
export function faqSchema(items: FaqInput[]) {
  const mainEntity = items
    .map((item) => ({
      question: item.question?.trim() ?? "",
      answer: item.answer?.trim() ?? "",
    }))
    .filter((item) => item.question && item.answer)
    .map((item) => ({
      "@type": "Question" as const,
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer" as const,
        text: item.answer,
      },
    }));

  if (mainEntity.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity,
  };
}

type ReviewInput = {
  name: string;
  rating: number;
  message: string;
};

/**
 * Page-level WebApplication schema for a tool URL.
 * AggregateRating / Review only when real approved reviews exist (never invent stars).
 * Always returns the app entity so root layout need not emit a global WebApplication.
 */
export function toolAppReviewSchema(options: {
  baseUrl: string;
  name: string;
  description: string;
  url: string;
  reviews: ReviewInput[];
  dateModified?: string;
}) {
  const reviews = options.reviews
    .map((r) => ({
      name: r.name?.trim() || "Player",
      rating: Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0))),
      message: r.message?.trim() ?? "",
    }))
    .filter((r) => r.rating >= 1 && r.rating <= 5 && r.message.length > 0);

  const base: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: options.name,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    url: options.url,
    description: options.description,
    image: absoluteAsset(options.baseUrl, DEFAULT_OG_IMAGE_PATH),
    browserRequirements: "Requires JavaScript. Requires HTML5.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "INR",
    },
  };

  if (options.dateModified) {
    base.dateModified = options.dateModified;
  }

  if (reviews.length === 0) return base;

  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  const ratingValue = Math.round((sum / reviews.length) * 10) / 10;

  return {
    ...base,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: String(ratingValue),
      bestRating: "5",
      worstRating: "1",
      ratingCount: String(reviews.length),
      reviewCount: String(reviews.length),
    },
    review: reviews.slice(0, 20).map((r) => ({
      "@type": "Review",
      reviewRating: {
        "@type": "Rating",
        ratingValue: String(r.rating),
        bestRating: "5",
        worstRating: "1",
      },
      author: {
        "@type": "Person",
        name: r.name,
      },
      reviewBody: r.message,
    })),
  };
}

/**
 * AggregateRating for SoftwareApplication only.
 * Article is not an allowed review-snippet parent, so news pages must not use this.
 * Returns null when count is 0 (never invent stars).
 */
export function newsArticleRatingFields(summary: {
  average: number | null;
  count: number;
} | null) {
  if (!summary || !summary.count || summary.count < 1 || summary.average == null) {
    return null;
  }
  const ratingValue = Math.round(Number(summary.average) * 10) / 10;
  if (!Number.isFinite(ratingValue) || ratingValue < 1) return null;
  return {
    aggregateRating: {
      "@type": "AggregateRating" as const,
      ratingValue: String(ratingValue),
      bestRating: "5",
      worstRating: "1",
      ratingCount: String(summary.count),
    },
  };
}

/** Article photo only. The site logo is not a news image. */
export function newsArticleImageUrl(image?: string | null): string {
  const value = image?.trim() ?? "";
  if (!value) return "";
  const path = value.split("?")[0].replace(/\\/g, "/").toLowerCase();
  if (path.endsWith("/icon.png") || path === "icon.png") return "";
  return value;
}

/** NewsArticle JSON-LD for news detail pages. No review or aggregateRating. */
export function newsArticleSchema(options: {
  baseUrl: string;
  headline: string;
  description?: string;
  datePublished?: string | Date | null;
  dateModified?: string | Date | null;
  image?: string | null;
  mainEntityOfPage: string;
  schemaType?: "NewsArticle" | "Article";
}) {
  const imageUrl = newsArticleImageUrl(options.image);
  return {
    "@context": "https://schema.org",
    "@type": options.schemaType === "Article" ? "Article" : "NewsArticle",
    headline: schemaHeadline(options.headline),
    description: options.description || undefined,
    datePublished: options.datePublished ?? undefined,
    dateModified: options.dateModified ?? options.datePublished ?? undefined,
    author: {
      "@type": "Person",
      name: "Akshay Sharma",
    },
    publisher: {
      "@type": "Organization",
      name: "Sensitivity Settings",
      url: options.baseUrl,
      logo: {
        "@type": "ImageObject",
        url: absoluteAsset(options.baseUrl, "/icon.png"),
        width: 512,
        height: 512,
      },
    },
    ...(imageUrl ? { image: [absoluteContentUrl(options.baseUrl, imageUrl)] } : {}),
    mainEntityOfPage: options.mainEntityOfPage,
  };
}

/** BreadcrumbList for guide / tool pages. */
export function breadcrumbListSchema(
  items: Array<{ name: string; url: string }>,
) {
  const list = items
    .map((item) => ({
      name: item.name?.trim() ?? "",
      url: item.url?.trim() ?? "",
    }))
    .filter((item) => item.name && item.url);

  if (list.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: list.map((item, index) => ({
      "@type": "ListItem" as const,
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/** HowTo schema from on-page step list (register / install guides). */
export function howToSchema(options: {
  name: string;
  description: string;
  steps: string[];
}) {
  const steps = options.steps.map((s) => s.trim()).filter(Boolean);
  if (steps.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: options.name.trim(),
    description: options.description.trim(),
    step: steps.map((text, index) => ({
      "@type": "HowToStep" as const,
      position: index + 1,
      name: `Step ${index + 1}`,
      text,
    })),
  };
}

/** WebPage schema for long-form guides. */
export function webPageSchema(options: {
  name: string;
  description: string;
  url: string;
  image?: string | null;
  dateModified?: string;
  keywords?: string[];
  inLanguage?: string;
  /** Optional link to SoftwareApplication / WebApplication `@id` on the same page. */
  mainEntityId?: string;
}) {
  const keywords = (options.keywords ?? []).map((k) => k.trim()).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: options.name.trim(),
    description: options.description.trim(),
    url: options.url,
    inLanguage: options.inLanguage ?? "en",
    ...(options.image
      ? {
          primaryImageOfPage: {
            "@type": "ImageObject",
            url: options.image,
          },
        }
      : {}),
    ...(options.dateModified ? { dateModified: options.dateModified } : {}),
    ...(keywords.length ? { keywords: keywords.join(", ") } : {}),
    ...(options.mainEntityId
      ? { mainEntity: { "@id": options.mainEntityId } }
      : {}),
    isPartOf: {
      "@type": "WebSite",
      name: "Sensitivity Settings",
    },
  };
}

/**
 * CollectionPage + ItemList for news / category listing pages.
 * Empty item lists still emit CollectionPage (no fake articles).
 */
export function collectionPageSchema(options: {
  name: string;
  description: string;
  url: string;
  items: Array<{ name: string; url: string }>;
}) {
  const items = options.items
    .map((item) => ({
      name: item.name?.trim() ?? "",
      url: item.url?.trim() ?? "",
    }))
    .filter((item) => item.name && item.url);

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: options.name.trim(),
    description: options.description.trim(),
    url: options.url,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        url: item.url,
      })),
    },
  };
}

/** Soft info-only app entity (no downloadUrl / installUrl claims). */
export function androidApkAppSchema(options: {
  name: string;
  description: string;
  url: string;
  /** @deprecated Ignored — do not emit download/install URLs. */
  downloadUrl?: string;
  operatingSystem?: string;
  image?: string | null;
  /** Real RatingWidget summary only — AggregateRating omitted when count is 0. */
  ratingSummary?: { average: number | null; count: number } | null;
}) {
  const ratingFields = newsArticleRatingFields(options.ratingSummary ?? null);
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": `${options.url}#app`,
    name: options.name.trim(),
    description: options.description.trim(),
    url: options.url,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: options.operatingSystem ?? "Android",
    ...(options.image ? { image: options.image } : {}),
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "INR",
    },
    ...(ratingFields ?? {}),
  };
}
