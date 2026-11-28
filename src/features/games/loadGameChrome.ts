import { asFreeFireIndiaCopy } from "@/src/lib/freeFireIndiaCopy";
import { FREE_FIRE_INDIA_PATH } from "@/src/lib/gamePagePath";
import { freeFireConfig } from "@/src/lib/freeFirePages";
import {
  BGMI_LITE_NEWS_CATEGORY,
  FREE_FIRE_INDIA_NEWS_CATEGORY,
  PUBG_MOBILE_LITE_NEWS_CATEGORY,
  coerceNewsCategory,
  newsArticlePath,
  newsCategoryLabel,
} from "@/src/lib/newsCategories";
import { formatNewsPublishedAtIst, latestNewsDateValue } from "@/src/lib/formatNewsPublishedAt";
import { renameLiteNewsPost } from "@/src/lib/renameLiteDisplayNames";
import { faqSchema, toolAppReviewSchema } from "@/src/lib/schema";
import { getSiteUrl, toCanonicalUrl } from "@/src/lib/siteUrl";
import type { FfHomeCards } from "@/src/lib/homeCardsTypes";
import type { FfNewsHubItem } from "@/src/components/FfNewsHub";
import { getAdPlacementVisibility } from "@/src/server/repositories/adPlacementRepository";
import { getCalculatorPhoneModels } from "@/src/server/repositories/calculatorPhoneModelsRepository";
import { getGameFaqItems } from "@/src/server/repositories/homeFaqRepository";
import { getGameArticleHtml } from "@/src/server/repositories/gameArticlesRepository";
import { listPublishedNews, listPublishedNewsByCategory } from "@/src/server/repositories/newsRepository";
import { ensureFreeFireIndiaPagesOnce } from "@/src/server/repositories/ensureFreeFireIndiaPages";
import { getSettings } from "@/src/server/repositories/settingsRepository";
import { listApprovedTestimonials } from "@/src/server/repositories/testimonialsRepository";
import type { HomeFaqItem } from "@/src/server/repositories/homeFaqRepository";
import type { PublicTestimonial } from "@/src/server/repositories/testimonialsRepository";
import type { SiteSettings } from "@/src/server/repositories/settingsRepository";

export type GameChromeId =
  | "freefire"
  | "freefire-india"
  | "bgmi"
  | "bgmi-lite"
  | "pubg"
  | "pubg-mobile-lite";

type JsonLd = Record<string, unknown> | null;

export type GamePathSchemas = {
  bgmiFaqSchema: JsonLd;
  bgmiLiteFaqSchema: JsonLd;
  pubgFaqSchema: JsonLd;
  pubgMobileLiteFaqSchema: JsonLd;
  freefireFaqSchema: JsonLd;
  bgmiToolSchema: JsonLd;
  bgmiLiteToolSchema: JsonLd;
  pubgToolSchema: JsonLd;
  pubgMobileLiteToolSchema: JsonLd;
  freefireToolSchema: JsonLd;
  freefireIndiaToolSchema: JsonLd;
};

export type GameChrome = {
  game: GameChromeId;
  cards: FfHomeCards;
  phoneModels: string[];
  settings: SiteSettings;
  showAboveCalculatorAd: boolean;
  showBetweenAd: boolean;
  showAboveTrustAd: boolean;
  testimonials: PublicTestimonial[];
  faqItems: HomeFaqItem[];
  articleHtml: string | null;
  newsItems: FfNewsHubItem[];
  newsTotal: number;
  schemas: GamePathSchemas;
};

const EMPTY_SCHEMAS: GamePathSchemas = {
  bgmiFaqSchema: null,
  bgmiLiteFaqSchema: null,
  pubgFaqSchema: null,
  pubgMobileLiteFaqSchema: null,
  freefireFaqSchema: null,
  bgmiToolSchema: null,
  bgmiLiteToolSchema: null,
  pubgToolSchema: null,
  pubgMobileLiteToolSchema: null,
  freefireToolSchema: null,
  freefireIndiaToolSchema: null,
};

type NewsList = Awaited<ReturnType<typeof listPublishedNews>>;

function mapNewsItems(rows: NewsList["data"]): FfNewsHubItem[] {
  return (rows ?? []).map((raw) => {
    const item = renameLiteNewsPost(raw as Record<string, unknown>) as typeof raw;
    const rawDate = latestNewsDateValue(item);
    const date = rawDate ? new Date(rawDate) : null;
    const excerpt = (item.excerpt ?? "").trim();
    const primary = coerceNewsCategory(
      (item as { primaryCategory?: string | null }).primaryCategory,
    );
    return {
      id: item.id,
      slug: item.slug ?? item.id,
      href: newsArticlePath(primary, item.slug ?? item.id),
      title: item.title,
      excerpt: excerpt.length > 120 ? `${excerpt.slice(0, 117).trimEnd()}…` : excerpt,
      dateLabel: formatNewsPublishedAtIst(rawDate),
      dateIso: date && !Number.isNaN(date.getTime()) ? date.toISOString().slice(0, 10) : "",
      categoryLabel: newsCategoryLabel(primary),
      featureImage: (item.featureImage ?? "").trim(),
    };
  });
}

async function loadNews(game: GameChromeId): Promise<NewsList> {
  if (game === "freefire") return listPublishedNews(1, 5);
  if (game === "freefire-india") {
    return listPublishedNewsByCategory(FREE_FIRE_INDIA_NEWS_CATEGORY, 1, 5);
  }
  if (game === "bgmi-lite") return listPublishedNewsByCategory(BGMI_LITE_NEWS_CATEGORY, 1, 5);
  if (game === "pubg-mobile-lite") {
    return listPublishedNewsByCategory(PUBG_MOBILE_LITE_NEWS_CATEGORY, 1, 5);
  }
  return { data: [], total: 0 };
}

function needsPhoneModels(game: GameChromeId) {
  return game !== "freefire" && game !== "freefire-india";
}

function toolCopy(game: GameChromeId, cards: FfHomeCards) {
  const title = cards.hero.title.trim();
  const description = cards.seo.description.trim();
  if (game === "freefire") {
    const ffCfg = freeFireConfig("freefire");
    return {
      name: title || ffCfg.title,
      description: description || ffCfg.seoDescription,
      url: toCanonicalUrl("/"),
    };
  }
  if (game === "freefire-india") {
    return {
      name: title || "Free Fire India Sensitivity Calculator",
      description:
        description ||
        "Free Fire India sensitivity calculator for General, Red Dot, 2x, 4x, sniper scope, and free look. RAM and DPI based settings for your phone.",
      url: toCanonicalUrl(FREE_FIRE_INDIA_PATH),
    };
  }
  if (game === "bgmi-lite") {
    return {
      name: title || "BGMI Air Sensitivity Calculator",
      description:
        description ||
        "Free BGMI Air sensitivity calculator for 2GB–4GB phones. Camera, ADS, and Gyroscope settings for 30–60 FPS devices.",
      url: toCanonicalUrl("/bgmi-air"),
    };
  }
  if (game === "pubg") {
    return {
      name: title || "PUBG Mobile Sensitivity Calculator",
      description:
        description ||
        "Free PUBG Mobile sensitivity calculator for camera, ADS, and gyroscope. Get custom presets matched to your device and play style.",
      url: toCanonicalUrl("/pubg"),
    };
  }
  if (game === "pubg-mobile-lite") {
    return {
      name: title || "PUBG Mobile Flash Sensitivity Calculator",
      description:
        description ||
        "Free PUBG Mobile Flash sensitivity calculator for 2GB–4GB phones. Camera, ADS, and Gyroscope settings for 30–60 FPS devices.",
      url: toCanonicalUrl("/pubg-mobile-flash"),
    };
  }
  return {
    name: title || "BGMI Sensitivity Calculator",
    description:
      description ||
      "Free BGMI sensitivity calculator for camera, ADS, and gyroscope. Generate custom settings for your phone, FPS mode, and play style.",
    url: toCanonicalUrl("/bgmi"),
  };
}

function buildSchemas(
  game: GameChromeId,
  cards: FfHomeCards,
  faqItems: HomeFaqItem[],
  testimonials: PublicTestimonial[],
): GamePathSchemas {
  const copy = toolCopy(game, cards);
  const faqLd = faqSchema(faqItems) as JsonLd;
  const toolLd = toolAppReviewSchema({
    baseUrl: getSiteUrl(),
    name: copy.name,
    description: copy.description,
    url: copy.url,
    reviews: testimonials.map((t) => ({ name: t.name, rating: t.rating, message: t.message })),
  }) as JsonLd;
  const schemas = { ...EMPTY_SCHEMAS };
  if (game === "freefire" || game === "freefire-india") schemas.freefireFaqSchema = faqLd;
  else if (game === "bgmi") schemas.bgmiFaqSchema = faqLd;
  else if (game === "bgmi-lite") schemas.bgmiLiteFaqSchema = faqLd;
  else if (game === "pubg") schemas.pubgFaqSchema = faqLd;
  else schemas.pubgMobileLiteFaqSchema = faqLd;

  if (game === "freefire") schemas.freefireToolSchema = toolLd;
  else if (game === "freefire-india") schemas.freefireIndiaToolSchema = toolLd;
  else if (game === "bgmi") schemas.bgmiToolSchema = toolLd;
  else if (game === "bgmi-lite") schemas.bgmiLiteToolSchema = toolLd;
  else if (game === "pubg") schemas.pubgToolSchema = toolLd;
  else schemas.pubgMobileLiteToolSchema = toolLd;
  return schemas;
}

function resolveArticleHtml(game: GameChromeId, html: string | null) {
  if (game !== "freefire" && game !== "freefire-india") return html;
  const fallback = freeFireConfig("freefire").defaultArticleHtml;
  if (game === "freefire") return html ?? fallback;
  return html ?? asFreeFireIndiaCopy(fallback);
}

/** One game only. Home does not wait for BGMI, PUBG, or the other calculators. */
export async function loadGameChrome(game: GameChromeId, cards: FfHomeCards): Promise<GameChrome> {
  if (game === "freefire-india") await ensureFreeFireIndiaPagesOnce();
  const [settings, adPlaces, phoneModels, testimonials, faqItems, articleHtml, news, indiaLdFaq] =
    await Promise.all([
      getSettings(),
      getAdPlacementVisibility(),
      needsPhoneModels(game) ? getCalculatorPhoneModels() : Promise.resolve([]),
      listApprovedTestimonials({ game }),
      getGameFaqItems(game),
      getGameArticleHtml(game),
      loadNews(game),
      game === "freefire-india" ? getGameFaqItems("freefire") : Promise.resolve(null),
    ]);
  const ldFaq = indiaLdFaq ?? faqItems;
  return {
    game,
    cards,
    phoneModels,
    settings,
    showAboveCalculatorAd: adPlaces.home.home_above_calculator,
    showBetweenAd: adPlaces.home.home_between_tool_and_article,
    showAboveTrustAd: adPlaces.home.home_above_trust,
    testimonials,
    faqItems,
    articleHtml: resolveArticleHtml(game, articleHtml),
    newsItems: mapNewsItems(news.data),
    newsTotal: news.total,
    schemas: buildSchemas(game, cards, ldFaq, testimonials),
  };
}
