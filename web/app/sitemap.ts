import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://household-electricity-mlc-project.vercel.app";
  const routes = ["", "/predict", "/data", "/models", "/viva"];
  return routes.map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date("2026-12-10"),
  }));
}
