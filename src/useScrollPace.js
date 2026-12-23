import { useEffect } from "react";



function hasOwnScroll(target) {
  for (let node = target; node && node !== document.body; node = node.parentElement) {
    if (node.matches("textarea, select, input, [contenteditable], dialog")) return true;
    if (node.scrollHeight > node.clientHeight && /auto|scroll/.test(getComputedStyle(node).overflowY)) return true;
  }
  return false;
}

export default function useScrollPace(paused) {
  useEffect(() => {
    if (paused) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame, position, destination, lastPosition, lastTime, direction;

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      destination = undefined;
    }

    function advance(now) {
      frame = 0;
      if (scrollY !== lastPosition) return stop();
      // Use elapsed time so high refresh rates don't change the feel.
      const amount = 1 - Math.exp(-Math.max(1, now - lastTime) / 114);
      lastTime = now;
      const remaining = destination - position;
      const done = Math.abs(remaining) < 1.5;
      position = done ? destination : position + remaining * amount;
      scrollTo({ top: position, behavior: "instant" });
      lastPosition = scrollY;
      if (!done && scrollY !== destination) frame = requestAnimationFrame(advance);
    }

    function wheel(event) {
      if (reduced.matches) return;
      const { deltaMode, deltaY, deltaX } = event;
      if (!event.cancelable || event.defaultPrevented || event.ctrlKey || event.metaKey ||
          event.shiftKey || event.altKey || Math.abs(deltaX) >= Math.abs(deltaY) ||
          document.querySelector("dialog[open]") || hasOwnScroll(event.target)) return stop();

      const sign = Math.sign(deltaY);
      const limit = document.scrollingElement.scrollHeight - innerHeight;
      if (limit <= 0 || (sign < 0 ? scrollY <= 0 : scrollY >= limit)) return stop();
      event.preventDefault();
      const now = performance.now();
      if (destination === undefined || scrollY !== lastPosition || sign !== direction || now - lastTime > 150) {
        position = destination = scrollY;
      }
      direction = sign;
      lastPosition = scrollY;
      const unit = deltaMode === 1 ? 16 : deltaMode === 2 ? innerHeight : 1;
      const delta = deltaY * unit;
      const travel = .30 + .10 * Math.min(1, Math.abs(delta) / 140);
      const coast = innerHeight * .34;
      destination = Math.max(0, scrollY - coast, Math.min(limit, scrollY + coast, destination + delta * travel));
      if (!frame) {
        lastTime = now - 8;
        frame = requestAnimationFrame(advance);
      }
    }

    const controller = new AbortController();
    const { signal } = controller;
    reduced.addEventListener("change", stop, { signal });
    window.addEventListener("wheel", wheel, { passive: false, signal });
    for (const event of ["keydown", "pointerdown", "touchstart", "popstate", "hashchange", "resize", "blur"]) {
      window.addEventListener(event, stop, { capture: true, passive: true, signal });
    }
    return () => {
      controller.abort();
      stop();
    };
  }, [paused]);
}
