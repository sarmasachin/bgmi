import { Suspense } from "react";
import { ClientErrorBoundary } from "@/src/components/ClientErrorBoundary";
import { HomeHeader } from "@/src/components/HomeHeader";
import { getSettings } from "@/src/server/repositories/settingsRepository";

/** Phone models and ads stay fresh after admin edits. */
export const dynamic = "force-dynamic";

/**
 * Header only. Each game page loads its own calculator and sections.
 * Suspense lets the menu render before that page's heavier data.
 * Calculator math is not modified here.
 */
export default async function GamesLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <div>
      <ClientErrorBoundary label="Header">
        <HomeHeader siteTitle={settings.homeDisplay.headerTitle} navigation={settings.navigation} />
      </ClientErrorBoundary>
      <Suspense fallback={null}>{children}</Suspense>
    </div>
  );
}
