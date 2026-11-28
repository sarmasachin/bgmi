/** Google Discover example size: 1280×720, which is 16:9. */
export const NEWS_FEATURE_WIDTH = 1280;
export const NEWS_FEATURE_HEIGHT = 720;

const SWAPS: Array<{ from: string; to: string }> = [
  { from: "/uploads/karin-1-1795863123092.webp", to: "/news-covers/where-to-find-the-karin-contender-in-gta-6.webp" },
  { from: "/uploads/pta6trans-1-1795806741762.webp", to: "/news-covers/how-to-get-the-67-transgressor-in-gta-6.webp" },
  { from: "/uploads/gtapc-4-1795804402181.webp", to: "/news-covers/how-to-play-gta-6-on-your-mobile.webp" },
  { from: "/uploads/02-arctic-chronicles-custom-1794739178071.webp", to: "/news-covers/how-to-download-pubg-mobile-apk-and-install-apk-obb-file.webp" },
  { from: "/uploads/bgmi-4-7-update-1794979822656.webp", to: "/news-covers/bgmi-4.7-update-apk-download-new-features-details.webp" },
  { from: "/uploads/04-rusty-anchor-tropical-storm-1795024722152.webp", to: "/news-covers/gta-6-realistic-weather-system.webp" },
  { from: "/uploads/04-pubg-mobile-4-7-overview-cover-1794298082095.webp", to: "/news-covers/pubg-mobile-new-version-4.7-update.webp" },
  { from: "/uploads/free-fire-india-diwali-rewards-1793199354013.webp", to: "/news-covers/free-fire-india-diwali-event-free-rewards.webp" },
  { from: "/uploads/free-fire-india-article-1793192732049.webp", to: "/news-covers/free-fire-india-is-available-to-download.webp" },
  { from: "/uploads/4-the-unseen-free-rewards-1793038674051.webp", to: "/news-covers/free-fire-the-unseen-event.webp" },
  { from: "/uploads/ff-rewards-code-1792522153305.webp", to: "/news-covers/free-fire-redeem-code-today-21-october.webp" },
  { from: "/uploads/bgmi-lite-6-million-feature-1791963309695.webp", to: "/news-covers/bgmi-lite-crosses-6-million-pre-registrations.webp" },
  { from: "/uploads/bgmi-4-6-update-bgmi-1789364024463.webp", to: "/news-covers/bgmi-4.6-update-feature-download-apk.webp" },
  { from: "/uploads/bgmi-4-6-update-will-bring-kiara-1789447625049.webp", to: "/news-covers/bgmi-4.6-update-will-bring-kiaraa.webp" },
  { from: "/uploads/kk-1789022515279.webp", to: "/news-covers/pubg-mobile-4.6-update-release-date.webp" },
  { from: "/uploads/ee-1787335572748.webp", to: "/news-covers/free-fire-redeem-codes-august-2026.webp" },
  { from: "/uploads/free-fire-max-redeem-code-1785530533460.webp", to: "/news-covers/free-fire-max-redeem-codes-for-august-2026.webp" },
  { from: "/uploads/ff-sensi-pro-closed-testing-1200x630-1787502979167.webp", to: "/news-covers/become-a-tester-test-ff-sensi-pro-best.webp" },
];

/** Point a known article feature image at its 1280×720 cover. */
export function applyDiscoverCovers(value: string): string {
  let out = value;
  for (const swap of SWAPS) {
    if (!out.includes(swap.from)) continue;
    out = out.split(swap.from).join(swap.to);
  }
  return out;
}
