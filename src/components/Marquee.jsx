import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { twMerge } from "tailwind-merge";

export function MotionVisibility({ children }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(
    () => typeof document !== "undefined" && document.documentElement.hasAttribute("data-paused")
  );
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  useEffect(() => {
    const element = ref.current;
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let modalOpen = document.body.classList.contains("modal-open");
    const updatePaused = () => {
      setPaused(root.hasAttribute("data-paused") || modalOpen || document.hidden);
    };
    const updateReducedMotion = () => setReducedMotion(media.matches);
    const handleModalChange = (event) => {
      modalOpen = Boolean(event.detail);
      updatePaused();
    };
    const attributes = new MutationObserver(updatePaused);
    attributes.observe(root, { attributes: true, attributeFilter: ["data-paused"] });
    const intersection = typeof IntersectionObserver === "undefined" || !element
      ? null
      : new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (intersection) intersection.observe(element);
    else setVisible(true);
    media.addEventListener("change", updateReducedMotion);
    document.addEventListener("visibilitychange", updatePaused);
    window.addEventListener("modal-open-change", handleModalChange);
    updatePaused();
    updateReducedMotion();
    return () => {
      intersection?.disconnect();
      attributes.disconnect();
      media.removeEventListener("change", updateReducedMotion);
      document.removeEventListener("visibilitychange", updatePaused);
      window.removeEventListener("modal-open-change", handleModalChange);
    };
  }, []);

  return children(ref, { visible, paused, reducedMotion });
}

MotionVisibility.propTypes = { children: PropTypes.func.isRequired };

export default function Marquee({
  className,
  reverse = false,
  pauseOnHover = false,
  children,
  vertical = false,
  repeat = 4,
  ...props
}) {
  return (
    <MotionVisibility>
      {(ref, { visible, paused, reducedMotion }) => (
        <div
          {...props}
          ref={ref}
          className={twMerge(
            `group flex overflow-hidden p-2 [--duration:40s] [--gap:1rem] [gap:var(--gap)] ${
              vertical ? "flex-col" : "flex-row"
            }`,
            className
          )}
        >
          {Array(repeat)
            .fill(0)
            .map((_, i) => (
              <div
                key={i}
                className={twMerge(
                  "flex shrink-0 justify-around [gap:var(--gap)]",
                  vertical
                    ? "animate-marquee-vertical flex-col"
                    : "animate-marquee flex-row",
                  pauseOnHover && "group-hover:[animation-play-state:paused]",
                  (!visible || paused || reducedMotion) && "[animation-play-state:paused]",
                  reverse && "[animation-direction:reverse]"
                )}
              >
                {children}
              </div>
            ))}
        </div>
      )}
    </MotionVisibility>
  );
}

Marquee.propTypes = {
  className: PropTypes.string,
  reverse: PropTypes.bool,
  pauseOnHover: PropTypes.bool,
  children: PropTypes.node,
  vertical: PropTypes.bool,
  repeat: PropTypes.number,
};
