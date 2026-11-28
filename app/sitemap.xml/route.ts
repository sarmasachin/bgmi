import { getSiteUrl } from "@/src/lib/siteUrl";
import { buildGoogleNewsSitemapEntries } from "@/src/server/sitemap/buildGoogleNewsSitemap";
import {
  buildNewsSitemapEntries,
  buildPageSitemapEntries,
} from "@/src/server/sitemap/buildSitemap";
import {
  newestLastmod,
  sitemapIndexToXml,
  xmlResponse,
} from "@/src/server/sitemap/sitemapXml";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const baseUrl = getSiteUrl();
  try {
    const [pages, news, googleNews] = await Promise.all([
      buildPageSitemapEntries(),
      buildNewsSitemapEntries(),
      buildGoogleNewsSitemapEntries(),
    ]);
    return xmlResponse(
      sitemapIndexToXml([
        {
          loc: `${baseUrl}/sitemap-pages.xml`,
          lastmod: newestLastmod(pages),
        },
        {
          loc: `${baseUrl}/sitemap-news.xml`,
          lastmod: newestLastmod(news),
        },
        {
          loc: `${baseUrl}/sitemap-google-news.xml`,
          lastmod: newestLastmod(
            googleNews.map((entry) => ({
              loc: entry.loc,
              lastmod: entry.publicationDate,
            })),
          ),
        },
      ]),
    );
  } catch (error) {
    console.error("[sitemap] failed to build index", error);
    return xmlResponse(
      sitemapIndexToXml([{ loc: `${baseUrl}/sitemap-pages.xml` }]),
    );
  }
}
