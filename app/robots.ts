import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/api/admin",
          "/api/cms",
          "/api/media",
          "/auth/",
          "/not-found-admin",
        ],
      },
    ],
    sitemap: "https://www.nu-clark.edu.ph/sitemap.xml",
  };
}
