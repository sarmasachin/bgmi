import type { ReactNode } from "react";
import { AdSlot } from "@/src/components/AdSlot";
import { HomeAboveTrustAd } from "@/src/components/HomeAboveTrustAd";
import { HomeTitleDummyAd } from "@/src/components/HomeTitleDummyAd";
import { PubgMobileCodesPanel } from "@/src/components/PubgMobileCodesPanel";
import { SiteFooter } from "@/src/components/SiteFooter";
import { FfCalculator } from "@/src/features/ffCalculator/FfCalculator";
import "@/src/features/ffCalculator/ffCalculator.css";
import { LiteSensCalculator } from "@/src/features/sensCalculator/LiteSensCalculator";
import { SensCalculator } from "@/src/features/sensCalculator/SensCalculator";
import type { FfTrustBarItem } from "@/src/lib/ffTrustBar";
import type { SiteSettings } from "@/src/server/repositories/settingsRepository";

type CloneGame =
  | "bgmi"
  | "bgmi-lite"
  | "pubg"
  | "freefire"
  | "freefire-max"
  | "pubg-mobile-codes";

type Props = {
  title: string;
  titleClassName: string;
  isFreeFireClone: boolean;
  articleHtml: string;
  calculatorGame: CloneGame;
  phoneBrand: string;
  phoneModels: string[];
  ffTrustBar: SiteSettings["ffTrustBar"];
  settings: SiteSettings;
  header: ReactNode;
};

/** CMS calculator clones only. News articles do not import this file. */
export function SlugCloneCalculator({
  title,
  titleClassName,
  isFreeFireClone,
  articleHtml,
  calculatorGame,
  phoneBrand,
  phoneModels,
  ffTrustBar,
  settings,
  header,
}: Props) {
  const brand = phoneBrand || undefined;
  const trustBar = ffTrustBar as FfTrustBarItem[] | undefined;
  return (
    <div className={isFreeFireClone ? "ff-clone-calc" : undefined}>
      {header}
      <h1 className={titleClassName}>{title}</h1>
      <HomeTitleDummyAd />
      <main className="page-container">
        <AdSlot slotKey="home_above_calculator" />
        {calculatorGame === "pubg-mobile-codes" ? (
          <PubgMobileCodesPanel
            key="pubg-mobile-codes"
            phoneModels={phoneModels}
            phoneBrand={brand}
          />
        ) : calculatorGame === "freefire" || calculatorGame === "freefire-max" ? (
          <FfCalculator
            key={calculatorGame}
            isMax={calculatorGame === "freefire-max"}
            trustBar={trustBar}
            phoneBrand={brand}
            aboveTrustAd={<HomeAboveTrustAd />}
          />
        ) : calculatorGame === "bgmi-lite" ? (
          <>
            <LiteSensCalculator
              key="bgmi-lite"
              phoneModels={phoneModels}
              phoneBrand={brand}
            />
            <HomeAboveTrustAd />
          </>
        ) : (
          <>
            <SensCalculator
              key={calculatorGame}
              phoneModels={phoneModels}
              game={calculatorGame === "pubg" ? "pubg" : "bgmi"}
              phoneBrand={brand}
            />
            <HomeAboveTrustAd />
          </>
        )}
        <AdSlot slotKey="home_between_tool_and_article" />
      </main>
      <div className="light-content-wrapper">
        <div className="content-inner">
          <div className="article">
            {articleHtml ? (
              <div dangerouslySetInnerHTML={{ __html: articleHtml }} />
            ) : (
              <p>No article content found for this clone.</p>
            )}
          </div>
        </div>
      </div>
      <SiteFooter settings={settings} />
    </div>
  );
}
