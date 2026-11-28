export const NEWS_HEADLINE_MAX = 110;
export const NEWS_DESCRIPTION_MAX = 160;

export type NewsSchemaType = "NewsArticle" | "Article";

export type NewsMeta = {
  socialTitle?: string;
  socialDescription?: string;
  socialImageAlt?: string;
  keywords?: string;
  ogImageUrl?: string;
  canonicalUrl?: string;
  schemaType?: NewsSchemaType;
};

export function schemaHeadline(value: string): string {
  const text = value.trim().replace(/\s+/g, " ");
  if (text.length <= NEWS_HEADLINE_MAX) return text;
  return text.slice(0, NEWS_HEADLINE_MAX).trimEnd();
}

export function parseNewsSchemaType(value: unknown): NewsSchemaType | undefined {
  return value === "NewsArticle" || value === "Article" ? value : undefined;
}

/** Guides stay Article until an admin picks a type. Updates stay NewsArticle. */
export function resolveNewsSchemaType(meta: NewsMeta, title: string): NewsSchemaType {
  if (meta.schemaType) return meta.schemaType;
  return /^(how to|where to|tips|guide)\b/i.test(title.trim()) ? "Article" : "NewsArticle";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function extractNewsHtml(content: unknown) {
  if (typeof content === "string") return content;
  if (isRecord(content) && typeof content.html === "string") return content.html;
  return "";
}

export function extractNewsMeta(content: unknown): NewsMeta {
  if (!isRecord(content)) return {};
  const rawMeta = content.meta;
  if (!isRecord(rawMeta)) return {};
  return {
    socialTitle: typeof rawMeta.socialTitle === "string" ? rawMeta.socialTitle : undefined,
    socialDescription: typeof rawMeta.socialDescription === "string" ? rawMeta.socialDescription : undefined,
    socialImageAlt: typeof rawMeta.socialImageAlt === "string" ? rawMeta.socialImageAlt : undefined,
    keywords: typeof rawMeta.keywords === "string" ? rawMeta.keywords : undefined,
    ogImageUrl: typeof rawMeta.ogImageUrl === "string" ? rawMeta.ogImageUrl : undefined,
    canonicalUrl: typeof rawMeta.canonicalUrl === "string" ? rawMeta.canonicalUrl : undefined,
    schemaType: parseNewsSchemaType(rawMeta.schemaType),
  };
}

/** Prefer CMS SEO/excerpt; if too short, expand so meta description stays SEO-safe (~120–160). */
export function resolveNewsSeoDescription(input: {
  seoDescription?: string | null;
  excerpt?: string | null;
  title: string;
}) {
  const preferred = (input.seoDescription?.trim() || input.excerpt?.trim() || "").replace(/\s+/g, " ");
  if (preferred.length >= 120) return preferred.slice(0, NEWS_DESCRIPTION_MAX);
  if (preferred.length >= 70) return preferred;

  const title = input.title.trim() || "Gaming update";
  const base = preferred
    ? `${preferred} Read more about ${title} on Sensitivity Settings.`
    : `${title} — latest Free Fire, BGMI, and PUBG Mobile gaming news on Sensitivity Settings.`;
  return base.slice(0, NEWS_DESCRIPTION_MAX);
}
