import { AdSlot } from "@/src/components/AdSlot";
import { ClientErrorBoundary } from "@/src/components/ClientErrorBoundary";
import { HomeAboveTrustAd } from "@/src/components/HomeAboveTrustAd";
import { GameArticleFaq } from "@/src/components/GameArticleFaq";
import { GamePathJsonLd } from "@/src/components/GamePathJsonLd";
import { GameTestimonialsSection } from "@/src/components/GameTestimonialsSection";
import { HowItWorksSection } from "@/src/components/HowItWorksSection";
import { FfComparisonTables } from "@/src/components/FfComparisonTables";
import { FfExploreCards } from "@/src/components/FfExploreCards";
import { FfPatchStrip } from "@/src/components/FfPatchStrip";
import { FfPlayModeChips } from "@/src/components/FfPlayModeChips";
import { FfRoleTips } from "@/src/components/FfRoleTips";
import { FfSeasonBanner } from "@/src/components/FfSeasonBanner";
import { FfProTips } from "@/src/components/FfProTips";
import { FfNewsHub } from "@/src/components/FfNewsHub";
import { SensCalculatorHost } from "@/src/components/SensCalculatorHost";
import { SiteFooter } from "@/src/components/SiteFooter";
import type { FfHomeCards } from "@/src/lib/homeCardsTypes";
import { loadGameChrome, type GameChrome, type GameChromeId } from "@/src/features/games/loadGameChrome";

function sectionContent(game: GameChromeId, cards: FfHomeCards) {
  return {
    homeContent: game === "freefire" ? cards : undefined,
    indiaContent: game === "freefire-india" ? cards : undefined,
    liteContent: game === "bgmi-lite" ? cards : undefined,
    pubgLiteContent: game === "pubg-mobile-lite" ? cards : undefined,
  };
}

function GameSections({ chrome }: { chrome: GameChrome }) {
  const { game, cards } = chrome;
  const sections = sectionContent(game, cards);
  const patch = {
    homeContent: sections.homeContent?.patchStrip,
    indiaContent: sections.indiaContent?.patchStrip,
    liteContent: sections.liteContent?.patchStrip,
    pubgLiteContent: sections.pubgLiteContent?.patchStrip,
  };
  return (
    <>
      <main className="page-container">
        <ClientErrorBoundary label="Patch strip">
          <FfPatchStrip {...patch} />
        </ClientErrorBoundary>
        <ClientErrorBoundary label="Play modes">
          <FfPlayModeChips
            homeContent={sections.homeContent?.playModes}
            indiaContent={sections.indiaContent?.playModes}
            liteContent={sections.liteContent?.playModes}
            pubgLiteContent={sections.pubgLiteContent?.playModes}
          />
        </ClientErrorBoundary>
        {chrome.showAboveCalculatorAd ? <AdSlot slotKey="home_above_calculator" /> : null}
        <ClientErrorBoundary label="Calculator">
          <SensCalculatorHost
            phoneModels={chrome.phoneModels}
            ffTrustBar={chrome.settings.ffTrustBar}
            bgmiLiteBanner={game === "bgmi-lite" ? cards.calcBanner : undefined}
            pubgLiteBanner={game === "pubg-mobile-lite" ? cards.calcBanner : undefined}
            aboveTrustAd={chrome.showAboveTrustAd ? <HomeAboveTrustAd /> : null}
          />
        </ClientErrorBoundary>
        {chrome.showBetweenAd ? <AdSlot slotKey="home_between_tool_and_article" /> : null}
        <ClientErrorBoundary label="Reviews">
          <GameTestimonialsSection
            bgmiTestimonials={game === "bgmi" ? chrome.testimonials : []}
            bgmiLiteTestimonials={game === "bgmi-lite" ? chrome.testimonials : []}
            pubgTestimonials={game === "pubg" ? chrome.testimonials : []}
            pubgMobileLiteTestimonials={game === "pubg-mobile-lite" ? chrome.testimonials : []}
            freefireTestimonials={game === "freefire" ? chrome.testimonials : []}
            freefireIndiaTestimonials={game === "freefire-india" ? chrome.testimonials : []}
          />
        </ClientErrorBoundary>
        <ClientErrorBoundary label="Role tips">
          <FfRoleTips
            homeContent={sections.homeContent?.roleTips}
            indiaContent={sections.indiaContent?.roleTips}
            liteContent={sections.liteContent?.roleTips}
            pubgLiteContent={sections.pubgLiteContent?.roleTips}
          />
        </ClientErrorBoundary>
        <ClientErrorBoundary label="Season event">
          <FfSeasonBanner
            homeContent={sections.homeContent?.season}
            indiaContent={sections.indiaContent?.season}
            liteContent={sections.liteContent?.season}
            pubgLiteContent={sections.pubgLiteContent?.season}
          />
        </ClientErrorBoundary>
        <ClientErrorBoundary label="Pro tips">
          <FfProTips
            homeContent={sections.homeContent?.proTips}
            indiaContent={sections.indiaContent?.proTips}
            liteContent={sections.liteContent?.proTips}
            pubgLiteContent={sections.pubgLiteContent?.proTips}
          />
        </ClientErrorBoundary>
        <ClientErrorBoundary label="News hub">
          <FfNewsHub
            items={game === "freefire" ? chrome.newsItems : []}
            total={game === "freefire" ? chrome.newsTotal : 0}
            indiaItems={game === "freefire-india" ? chrome.newsItems : undefined}
            indiaTotal={game === "freefire-india" ? chrome.newsTotal : undefined}
            liteItems={game === "bgmi-lite" ? chrome.newsItems : undefined}
            liteTotal={game === "bgmi-lite" ? chrome.newsTotal : undefined}
            pubgMobileLiteItems={game === "pubg-mobile-lite" ? chrome.newsItems : undefined}
            pubgMobileLiteTotal={game === "pubg-mobile-lite" ? chrome.newsTotal : undefined}
          />
        </ClientErrorBoundary>
        <ClientErrorBoundary label="How it works">
          <HowItWorksSection
            homeContent={sections.homeContent?.howItWorks}
            indiaContent={sections.indiaContent?.howItWorks}
            liteContent={sections.liteContent?.howItWorks}
            pubgLiteContent={sections.pubgLiteContent?.howItWorks}
          />
        </ClientErrorBoundary>
        <ClientErrorBoundary label="Comparison tables">
          <FfComparisonTables
            homeContent={sections.homeContent?.comparison}
            indiaContent={sections.indiaContent?.comparison}
            liteContent={sections.liteContent?.comparison}
            pubgLiteContent={sections.pubgLiteContent?.comparison}
          />
        </ClientErrorBoundary>
        <ClientErrorBoundary label="Explore calculators">
          <FfExploreCards
            homeContent={sections.homeContent?.explore}
            indiaContent={sections.indiaContent?.explore}
            liteContent={sections.liteContent?.explore}
            pubgLiteContent={sections.pubgLiteContent?.explore}
          />
        </ClientErrorBoundary>
      </main>
      <GamePathJsonLd {...chrome.schemas} />
      <ClientErrorBoundary label="Guide">
        <GameArticleFaq
          bgmiFaqItems={game === "bgmi" ? chrome.faqItems : []}
          bgmiLiteFaqItems={game === "bgmi-lite" ? chrome.faqItems : []}
          pubgFaqItems={game === "pubg" ? chrome.faqItems : []}
          pubgMobileLiteFaqItems={game === "pubg-mobile-lite" ? chrome.faqItems : []}
          freefireFaqItems={game === "freefire" ? chrome.faqItems : []}
          freefireIndiaFaqItems={game === "freefire-india" ? chrome.faqItems : []}
          bgmiArticleHtml={game === "bgmi" ? chrome.articleHtml : null}
          bgmiLiteArticleHtml={game === "bgmi-lite" ? chrome.articleHtml : null}
          pubgArticleHtml={game === "pubg" ? chrome.articleHtml : null}
          pubgMobileLiteArticleHtml={game === "pubg-mobile-lite" ? chrome.articleHtml : null}
          freefireArticleHtml={game === "freefire" ? chrome.articleHtml : null}
          freefireIndiaArticleHtml={game === "freefire-india" ? chrome.articleHtml : null}
        />
      </ClientErrorBoundary>
      <SiteFooter settings={chrome.settings} />
    </>
  );
}

export async function GamePageBody({
  game,
  cards,
}: {
  game: GameChromeId;
  cards: FfHomeCards;
}) {
  const chrome = await loadGameChrome(game, cards);
  return <GameSections chrome={chrome} />;
}
