import type { MetadataRoute } from "next";
import { SITE } from "@/lib/contactos";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/painel", "/equipa", "/balcao", "/cartao/", "/api/"] }, sitemap: `${SITE}/sitemap.xml` };
}
