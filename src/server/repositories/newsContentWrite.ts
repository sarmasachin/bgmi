import type { Prisma } from "@prisma/client";
import { sanitizeHtml } from "@/src/lib/sanitizeHtml";
import { toCanonicalUrl } from "@/src/lib/siteUrl";
import {
  extractNewsMeta,
  type NewsMeta,
  type NewsSchemaType,
} from "@/src/lib/newsContent";
import { newsArticlePath } from "@/src/lib/newsCategories";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isOwnPublicHost(hostname: string) {
  const host = hostname.replace(/^www\./i, "").toLowerCase();
  return (
    host === "sensitivitysettings.com" ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === ""
  );
}

export function resolveNewsCanonicalUrl(
  slug: string,
  canonicalUrl?: string | null,
  primaryCategory?: string | null,
) {
  const safeSlug = slug.trim().replace(/^\/+|\/+$/g, "").toLowerCase();
  if (!safeSlug) return toCanonicalUrl("/news");
  const primaryPath = newsArticlePath(primaryCategory, safeSlug);
  const trimmed = canonicalUrl?.trim();
  if (trimmed) {
    try {
      const parsed = new URL(trimmed, "https://sensitivitysettings.com");
      const path = (parsed.pathname.replace(/\/+$/, "") || "/").toLowerCase();
      const last = path.split("/").filter(Boolean).pop() ?? "";
      const legacyPath = `/news/${safeSlug}`;
      if (isOwnPublicHost(parsed.hostname) && (path === legacyPath || last === safeSlug)) {
        return toCanonicalUrl(primaryPath);
      }
      return toCanonicalUrl(trimmed);
    } catch {
      return toCanonicalUrl(primaryPath);
    }
  }
  return toCanonicalUrl(primaryPath);
}

export function buildNewsContent(input: {
  html?: string;
  existing?: unknown;
  metaPatch?: NewsMeta;
}) {
  const base: Record<string, unknown> = isRecord(input.existing)
    ? { ...(input.existing as Record<string, unknown>) }
    : {};
  const currentMeta = extractNewsMeta(input.existing);
  const nextMeta: NewsMeta = {
    socialTitle: input.metaPatch?.socialTitle ?? currentMeta.socialTitle,
    socialDescription: input.metaPatch?.socialDescription ?? currentMeta.socialDescription,
    socialImageAlt: input.metaPatch?.socialImageAlt ?? currentMeta.socialImageAlt,
    ogImageUrl: input.metaPatch?.ogImageUrl ?? currentMeta.ogImageUrl,
    canonicalUrl: input.metaPatch?.canonicalUrl ?? currentMeta.canonicalUrl,
    schemaType: input.metaPatch?.schemaType ?? currentMeta.schemaType,
    keywords:
      input.metaPatch && Object.prototype.hasOwnProperty.call(input.metaPatch, "keywords")
        ? input.metaPatch.keywords
        : currentMeta.keywords,
  };

  if (input.html !== undefined) {
    base.html = sanitizeHtml(input.html);
  } else if (!("html" in base) && typeof input.existing === "string") {
    base.html = sanitizeHtml(input.existing);
  }

  const metaJson: Record<string, unknown> = {};
  if (nextMeta.socialTitle?.trim()) metaJson.socialTitle = nextMeta.socialTitle.trim();
  if (nextMeta.socialDescription?.trim()) metaJson.socialDescription = nextMeta.socialDescription.trim();
  if (nextMeta.socialImageAlt?.trim()) metaJson.socialImageAlt = nextMeta.socialImageAlt.trim();
  if (nextMeta.ogImageUrl?.trim()) metaJson.ogImageUrl = nextMeta.ogImageUrl.trim();
  if (nextMeta.canonicalUrl?.trim()) metaJson.canonicalUrl = nextMeta.canonicalUrl.trim();
  if (nextMeta.keywords?.trim()) metaJson.keywords = nextMeta.keywords.trim();
  if (nextMeta.schemaType) metaJson.schemaType = nextMeta.schemaType;
  if (Object.keys(metaJson).length > 0) base.meta = metaJson;
  else delete base.meta;

  return base as Prisma.InputJsonValue;
}

export function newsMetaPatchFromInput(input: {
  slug: string;
  primaryCategory?: string;
  socialTitle?: string;
  socialDescription?: string;
  socialImageAlt?: string;
  ogImageUrl?: string;
  canonicalUrl?: string;
  metaKeywords?: string;
  schemaType?: NewsSchemaType;
}): NewsMeta {
  return {
    socialTitle: input.socialTitle,
    socialDescription: input.socialDescription,
    socialImageAlt: input.socialImageAlt,
    ogImageUrl: input.ogImageUrl,
    canonicalUrl: resolveNewsCanonicalUrl(
      input.slug,
      input.canonicalUrl,
      input.primaryCategory,
    ),
    keywords: input.metaKeywords ?? "",
    schemaType: input.schemaType,
  };
}
