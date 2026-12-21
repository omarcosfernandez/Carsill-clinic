"use client";

// Movimento da página inicial (GSAP + ScrollTrigger).
// Só corre quando a visitante não pediu menos movimento; sem JavaScript, tudo fica visível.
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function Movimento({ children }: { children: React.ReactNode }) {
  const raiz = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // 1. Entrada do topo: texto em cascata e a foto a abrir de baixo para cima.
        const entrada = gsap.timeline({ defaults: { ease: "expo.out", duration: 1.2 } });
        entrada
          .from("[data-entrada]", { y: 36, autoAlpha: 0, stagger: 0.1 })
          .fromTo(
            "[data-entrada-foto]",
            { clipPath: "inset(100% 0% 0% 0%)" },
            { clipPath: "inset(0% 0% 0% 0%)", duration: 1.6, ease: "expo.inOut" },
            0.05,
          )
          .from("[data-entrada-foto] img", { scale: 1.18, duration: 2.2, ease: "expo.out" }, 0.25);

        // 2. O símbolo dourado desenha-se traço a traço quando aparece.
        gsap.utils.toArray<HTMLElement>("[data-desenhar]").forEach((el) => {
          const tracos = el.querySelectorAll<SVGPathElement>("path");
          gsap.fromTo(
            tracos,
            { strokeDasharray: (_, t: SVGPathElement) => t.getTotalLength(), strokeDashoffset: (_, t: SVGPathElement) => t.getTotalLength() },
            {
              strokeDashoffset: 0,
              duration: 1.1,
              stagger: 0.045,
              ease: "power2.inOut",
              scrollTrigger: { trigger: el, start: "top 88%", once: true },
            },
          );
        });

        // 3. Blocos que sobem suavemente ao entrar no ecrã, em grupos.
        gsap.set("[data-revelar]", { autoAlpha: 0, y: 28 });
        ScrollTrigger.batch("[data-revelar]", {
          start: "top 90%",
          once: true,
          onEnter: (grupo) => gsap.to(grupo, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08, ease: "expo.out", overwrite: true }),
        });

        // 4. Fotos decorativas com um leve paralaxe (nunca em texto).
        gsap.utils.toArray<HTMLElement>("[data-paralaxe]").forEach((img) => {
          gsap.fromTo(
            img,
            { yPercent: -6 },
            { yPercent: 6, ease: "none", scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: true } },
          );
        });
      });
      return () => mm.revert();
    },
    { scope: raiz },
  );

  return <div ref={raiz}>{children}</div>;
}
