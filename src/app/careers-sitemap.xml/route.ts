import { NextResponse } from "next/server";
import { generateSitemap, SitemapUrl } from "@/lib/sitemaps/sitemap-utils";
import { SITE_URL } from "@/lib/site-config";
import db from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  let urls: SitemapUrl[] = [
    {
      loc: `${SITE_URL}/careers`,
      lastmod: new Date().toISOString(),
      changefreq: "daily",
      priority: 0.9,
    },
  ];

  try {
    const [rows]: any = await db.query(
      `SELECT slug, position, COALESCE(updated_at, created_at) AS date
       FROM vacancies
       WHERE is_deleted = 0 AND status = 'published' AND slug IS NOT NULL AND slug != ''`
    );

    if (rows && rows.length > 0) {
      const dynamicUrls: SitemapUrl[] = rows.map((job: any) => {
        const category = (job.position || "general")
          .toLowerCase()
          .trim()
          .replace(/\s+/g, "-");
        return {
          loc: `${SITE_URL}/careers/${category}/${job.slug}`,
          lastmod: new Date(job.date || Date.now()).toISOString(),
          changefreq: "weekly",
          priority: 0.9,
        };
      });
      urls = [...urls, ...dynamicUrls];
    }
  } catch (error) {
    console.error("[CareersSitemap] Database error:", error);
  }

  const xml = generateSitemap(urls);

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml",
    },
  });
}
