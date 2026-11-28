import { ClientErrorBoundary } from "@/src/components/ClientErrorBoundary";
import { HomeHeader } from "@/src/components/HomeHeader";
import { getSettings } from "@/src/server/repositories/settingsRepository";

/** Phone models and ads stay fresh after admin edits. */
export const dynamic = "force-dynamic";

/**
 * Header and page render together.
 * An empty Suspense hole was painting a blank page before the calculator arrived.
 * Calculator math is not modified here.
 */
export default async function GamesLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <div>
      <ClientErrorBoundary label="Header">
        <HomeHeader siteTitle={settings.homeDisplay.headerTitle} navigation={settings.navigation} />
      </ClientErrorBoundary>
      {children}
    </div>
  );
}
