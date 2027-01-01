import type { MetadataRoute } from "next";
import { conteudos } from "@/data/conteudo";
import { SITE } from "@/lib/contactos";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/tratamentos", ...conteudos.map((c) => `/tratamentos/${c.slug}`), "/aderir", "/regras-cartao", "/privacidade"].map((u) => ({ url: SITE + u }));
}
