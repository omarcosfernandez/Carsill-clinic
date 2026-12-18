// Manifesto próprio de cada cartão: ao "Adicionar ao ecrã principal", o ícone abre este cartão.
export async function GET(_req: Request, ctx: RouteContext<"/cartao/[token]/manifest.webmanifest">) {
  const { token } = await ctx.params;
  const inicio = `/cartao/${encodeURIComponent(token)}`;
  return Response.json(
    {
      name: "Carsill · Cartão de cliente",
      short_name: "Carsill",
      start_url: inicio,
      scope: inicio,
      display: "standalone",
      background_color: "#F2EDE9",
      theme_color: "#F2EDE9",
      icons: [
        { src: "/cartao/icone-192.png", sizes: "192x192", type: "image/png" },
        { src: "/cartao/icone-512.png", sizes: "512x512", type: "image/png" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "no-store" } },
  );
}
