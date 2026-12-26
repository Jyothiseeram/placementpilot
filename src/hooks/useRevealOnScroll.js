import { useEffect, useRef, useState } from "react";

/**
 * Lightweight intersection-based reveal hook that respects reduced motion,
 * reveals immediately if already in or above the viewport, and never leaves
 * sections invisible during fast scrolling.
 */
export function useRevealOnScroll() {
  const ref = useRef(null);
  const [revealed, setRevealed] = useState(() => {
    if (typeof window === "undefined") return true;
    if (typeof IntersectionObserver === "undefined") return true;
    const prefersReduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    )?.matches;
    return Boolean(prefersReduced);
  });

  useEffect(() => {
    if (revealed) return undefined;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      return undefined;
    }

    function checkViewport() {
      const rect = node.getBoundingClientRect();
      if (rect.top <= window.innerHeight * 1.15) {
        setRevealed(true);
        return true;
      }
      return false;
    }

    if (checkViewport()) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight) {
            setRevealed(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0, rootMargin: "120px 0px 120px 0px" }
    );

    observer.observe(node);

    function handleScroll() {
      if (checkViewport()) {
        observer.disconnect();
        window.removeEventListener("scroll", handleScroll);
      }
    }

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleScroll);
    };
  }, [revealed]);

  return { ref, revealed };
}
