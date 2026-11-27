import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/config/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_CONFIG.siteUrl;
  const routes = [
    "/",
    "/about",
    "/golden-jubilee",
    "/committees",
    "/themes",
    "/call-for-abstracts",
    "/registration",
    "/important-dates",
    "/programme",
    "/faq",
  ];

  return routes.map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "/" ? "weekly" : "monthly",
    priority: route === "/" ? 1 : 0.8,
  }));
}
