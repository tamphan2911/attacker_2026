import { NextResponse } from "next/server";
import { defaultPageContent, timelineItems } from "@/data/site-content";

import { SITE_DATA_CACHE_SECONDS } from "@/server/site-data-cache";
import { readCachedSiteData } from "@/server/site-data-service";

export async function GET() {
  if (process.env.NODE_ENV === "development" && !process.env.DATABASE_URL) {
    return NextResponse.json({
      pageContent: defaultPageContent, timelineItems,
      sponsors: [], judges: [], newsPosts: [], round1Topics: [], round1TestBanks: [],
    }, { headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json(await readCachedSiteData(), {
    status: 200,
    headers: {
      "Cache-Control": `public, s-maxage=${SITE_DATA_CACHE_SECONDS}, stale-while-revalidate=300`,
    },
  });
}
