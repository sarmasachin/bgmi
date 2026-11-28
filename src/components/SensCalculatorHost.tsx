"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { isBgmiLitePath, isHomeFfPath, isPubgMobileLitePath } from "@/src/lib/gamePagePath";
import type { FfTrustBarItem } from "@/src/lib/ffTrustBar";
import type { FfHomeCalcBanner } from "@/src/lib/homeCardsTypes";

const FfCalculator = dynamic(() =>
  import("@/src/features/ffCalculator/FfCalculator").then((mod) => mod.FfCalculator),
);
const LiteSensCalculator = dynamic(() =>
  import("@/src/features/sensCalculator/LiteSensCalculator").then((mod) => mod.LiteSensCalculator),
);
const SensCalculator = dynamic(() =>
  import("@/src/features/sensCalculator/SensCalculator").then((mod) => mod.SensCalculator),
);

type Props = {
  phoneModels: string[];
  ffTrustBar?: FfTrustBarItem[];
  bgmiLiteBanner?: FfHomeCalcBanner;
  pubgLiteBanner?: FfHomeCalcBanner;
  /** Mobile ad above the FF trust bar, or under BGMI / PUBG / lite calculators. */
  aboveTrustAd?: ReactNode;
};

export function SensCalculatorHost({
  phoneModels,
  ffTrustBar,
  bgmiLiteBanner,
  pubgLiteBanner,
  aboveTrustAd,
}: Props) {
  const pathname = usePathname() ?? "";

  if (isHomeFfPath(pathname)) {
    return (
      <div id="ff-calculator" className="ff-calculator-anchor">
        <FfCalculator
          key="freefire"
          trustBar={ffTrustBar}
          showPlayStoreCta
          aboveTrustAd={aboveTrustAd}
        />
      </div>
    );
  }

  if (isBgmiLitePath(pathname)) {
    return (
      <>
        <LiteSensCalculator
          key="bgmi-lite"
          phoneModels={phoneModels}
          brand="bgmi-lite"
          banner={bgmiLiteBanner}
        />
        {aboveTrustAd}
      </>
    );
  }

  if (isPubgMobileLitePath(pathname)) {
    return (
      <>
        <LiteSensCalculator
          key="pubg-mobile-lite"
          phoneModels={phoneModels}
          brand="pubg-mobile-lite"
          banner={pubgLiteBanner}
        />
        {aboveTrustAd}
      </>
    );
  }

  const game = pathname === "/pubg" || pathname.startsWith("/pubg/") ? "pubg" : "bgmi";

  return (
    <>
      <SensCalculator key={game} phoneModels={phoneModels} game={game} />
      {aboveTrustAd}
    </>
  );
}
