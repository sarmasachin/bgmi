import type { ReactNode } from "react";
import { AdLayoutPreview } from "@/src/components/AdLayoutPreview";
import { AdSlotClient } from "@/src/components/AdSlotClient";
import { isAdminAdsHidden } from "@/src/server/adminNoAds";
import { getAdPlacementVisibility } from "@/src/server/repositories/adPlacementRepository";
import { getPublicAdSlot } from "@/src/server/repositories/adsRepository";

/** Title ad. No empty 250px hole — height is set once when a real creative exists. */
export async function HomeTitleDummyAd({
  slotKey = "home_below_title",
}: {
  slotKey?: string;
} = {}) {
  const [places, slot] = await Promise.all([
    getAdPlacementVisibility(),
    getPublicAdSlot(slotKey),
  ]);
  const visible =
    slotKey === "free_fire_redeem_below_title"
      ? places.home.free_fire_redeem_below_title
      : slotKey === "apk_below_title"
        ? places.home.apk_below_title
        : slotKey === "apk_below_actions"
          ? places.home.apk_below_actions
          : places.home.home_below_title;
  if (!visible) return null;
  if (process.env.NODE_ENV === "development") {
    return <TitleAdShell><AdLayoutPreview wide /></TitleAdShell>;
  }
  if (await isAdminAdsHidden()) return null;
  if (!slot) return null;

  return (
    <TitleAdShell>
      <AdSlotClient html={slot.html} slotKey={slotKey} />
    </TitleAdShell>
  );
}

function TitleAdShell({ children }: { children: ReactNode }) {
  return (
    <div className="ff-home-ad">
      {children}
      <style>{`
        .ff-home-ad {
          display: block;
          width: min(1100px, 95%);
          max-width: 100%;
          min-height: 0;
          height: auto;
          margin: 0 auto 16px;
          padding: 0;
          box-sizing: border-box;
          background: transparent;
          border: 0;
          overflow: visible;
          text-align: center;
        }
        .ff-home-ad:not(:has(iframe)) {
          margin-bottom: 0;
        }
        .lite-redeem-inner .ff-home-ad,
        .ff-as-article-head .ff-home-ad {
          width: 100%;
          max-width: 100%;
          margin: 0 0 16px;
        }
        .lite-redeem-inner .ff-home-ad:not(:has(iframe)),
        .ff-as-article-head .ff-home-ad:not(:has(iframe)) {
          margin-bottom: 0;
        }
      `}</style>
    </div>
  );
}
