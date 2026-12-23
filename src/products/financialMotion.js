import { useEffect, useRef } from "react";
import "./financialMotion.css";

// Start the drawing when the actual instrument reaches the reading area.
export function useInstrument() {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => {
      node.toggleAttribute("data-in-view", entries.at(-1).isIntersecting);
    }, { rootMargin: "0px 0px -10% 0px", threshold: .2 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return ref;
}

// Capture the visible example before a control dispatches its first action.
// A touch may still turn into a pan, so wait for focus or click in that case.
export function takeOver(preview, adopt) {
  if (preview == null) return {};
  return {
    onPointerDownCapture: event => {
      if (event.pointerType !== "touch") adopt();
    },
    onFocusCapture: adopt,
    onClickCapture: adopt,
  };
}
