"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function LapoMotion() {
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;

    gsap.registerPlugin(ScrollTrigger);

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      wheelMultiplier: 0.9,
    });

    lenis.on("scroll", ScrollTrigger.update);
    const update = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    document.querySelectorAll<HTMLElement>("[data-reveal-words]").forEach((heading) => {
      const words = heading.textContent?.trim().split(/\s+/).filter(Boolean) ?? [];
      heading.replaceChildren();
      words.forEach((word) => {
        const span = document.createElement("span");
        span.style.display = "inline-block";
        span.textContent = word;
        heading.appendChild(span);
        heading.appendChild(document.createTextNode(" "));
      });
      gsap.fromTo(
        heading.children,
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.48, stagger: 0.055, ease: "power2.out" },
      );
    });

    const reveals = gsap.utils.toArray<HTMLElement>("[data-reveal]");
    reveals.forEach((element) => {
      gsap.fromTo(
        element,
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          ease: "power2.out",
          scrollTrigger: { trigger: element, start: "top 88%", once: true },
        },
      );
    });

    return () => {
      gsap.ticker.remove(update);
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
      lenis.destroy();
    };
  }, []);

  return null;
}
