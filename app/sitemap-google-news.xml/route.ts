import { buildGoogleNewsSitemapEntries } from "@/src/server/sitemap/buildGoogleNewsSitemap";
import { googleNewsSitemapToXml, xmlResponse } from "@/src/server/sitemap/sitemapXml";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    return xmlResponse(googleNewsSitemapToXml(await buildGoogleNewsSitemapEntries()));
  } catch (error) {
    console.error("[sitemap] google news sitemap failed", error);
    return xmlResponse(googleNewsSitemapToXml([]));
  }
}
