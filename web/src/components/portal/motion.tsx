"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/** true bila pengguna meminta gerak dikurangi. Default true di server agar aman. */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/**
 * Menampilkan anak dengan animasi naik-pudar saat pertama masuk viewport
 * (pengganti `reveal-card` GSAP pada desain). Konten tetap terlihat tanpa JS.
 */
export function Reveal({
  children,
  className = "",
  delayMs = 0,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  as?: "div" | "section" | "article" | "li";
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [state, setState] = useState<"idle" | "hidden" | "shown">("idle");

  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight) {
      return; // sudah terlihat saat dimuat: tidak perlu disembunyikan.
    }
    setState("hidden");
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setState("shown");
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const style: CSSProperties | undefined =
    state === "shown" ? { animationDelay: `${delayMs}ms` } : undefined;
  const stateClass =
    state === "hidden" ? "opacity-0" : state === "shown" ? "animate-rise-in" : "";

  return (
    <Tag
      ref={ref as never}
      className={`${className} ${stateClass}`.trim()}
      style={style}
    >
      {children}
    </Tag>
  );
}
