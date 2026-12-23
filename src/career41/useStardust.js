import { useEffect } from "react";

export default function useStardust(root, paused) {
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (paused || reduced.matches || !window.IntersectionObserver) return;
    let dispose, cancelled = false;
    const preload = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      preload.disconnect();
      import("./particles.js").then(module => {
        if (cancelled || reduced.matches) return;
        dispose = module.startStardust(root.current, reduced);
      }).catch(() => { /* Preserve fully readable notes when the optional chunk is unavailable. */ });
    }, { rootMargin: "600px" });
    preload.observe(root.current);
    return () => {
      cancelled = true;
      preload.disconnect();
      dispose?.();
    };
  }, [root, paused]);
}
