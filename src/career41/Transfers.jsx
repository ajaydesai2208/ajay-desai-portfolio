import PropTypes from "prop-types";
import { useLayoutEffect, useRef } from "react";
import { openingPosition, sampleFill } from "./roleScenes.js";

const listing = ".dealer41-inventory [data-dealer-vehicle]";
const geometry = {
  tape: {
    start: [`${listing}:has([data-selection]) > img`],
    end: [".trade44-measure", ".trade41-tick"],
  },
  paper: {
    start: [".trade41-divisions"],
    middle: ['.research41-archive [data-archive-memo="14"]:not([data-removed]) .research41-baselines'],
    end: [".research41-paper mark", ".research41-empty-mark"],
  },
  ledger: {
    start: [".research41-paper mark", ".research41-empty-mark", ".research41-paper"],
    end: [".claims41-index > div"],
  },
};

function measureExchange(boundary, box, from, destination) {
  const canLift = from && from.bottom > box.top - innerHeight * .64;
  boundary.toggleAttribute("data-measured", Boolean(box.width && destination));
  boundary.toggleAttribute("data-listing", Boolean(canLift));
  if (!box.width || !destination) return;

  const width = Math.min(360, box.width - 24);
  const listingWidth = Math.min(width, from?.width ?? 128);
  const gutter = Math.min(24, box.left);
  const { box: to, element } = destination;
  const replay = element.matches(".trade44-measure");
  const openingRatio = openingPosition / (openingPosition + sampleFill.units);
  const dockX = to.left - box.left + to.width / 2 + (replay ? element.offsetWidth * (openingRatio - .5) : 0);
  const values = {
    "--listing-width": listingWidth,
    "--listing-height": Math.min(70, from?.height ?? 56),
    "--listing-x": canLift ? from.left - box.left + from.width / 2 : -gutter / 2,
    "--listing-y": canLift ? from.top - box.top + from.height / 2 : -8,
    "--stock-edge": -gutter / 2,
    "--fold-width": Math.max(4, gutter - 6),
    "--ticket-x": dockX,
    "--ticket-y": to.top - box.top + to.height / 2,
  };
  for (const [key, value] of Object.entries(values)) boundary.style.setProperty(key, `${value}px`);
}

function anchor(role, selectors, last = false) {
  for (const selector of selectors) {
    const element = role.querySelector(selector);
    if (!element || getComputedStyle(element).visibility !== "visible") continue;
    const lines = [...element.getClientRects()].filter(rect => rect.width && rect.height);
    if (lines.length) return { box: last ? lines.at(-1) : lines[0], element };
  }
  return null;
}

export default function Transfers({ material }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const boundary = ref.current;
    const incoming = boundary.parentElement;
    const outgoing = incoming.previousElementSibling;
    const exchange = material === "tape";
    const { start, middle, end } = geometry[material];
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let frame;
    let resume;

    function measure() {
      frame = undefined;
      if (document.hidden || media.matches || document.documentElement.hasAttribute("data-paused")) return;
      const box = boundary.getBoundingClientRect();
      const source = anchor(outgoing, start, true);
      const from = source?.box;
      const destination = anchor(incoming, end);
      if (exchange) {
        const image = boundary.querySelector("img");
        if (source?.element.src && image.src !== source.element.src) image.src = source.element.src;
        measureExchange(boundary, box, source?.element.naturalWidth ? from : null, destination);
        return;
      }
      const to = destination?.box;
      const through = middle && anchor(incoming, middle)?.box;
      boundary.toggleAttribute("data-measured", Boolean(box.width && from && to));
      if (!box.width || !from || !to) return;

      const floor = innerHeight * -.72;
      // Open disclosures can take the original feature out of the usable scroll window.
      // In that case start at the incoming margin, keeping the material match local.
      const left = box.left >= 16 ? -10 : 5;
      const sourceOnScreen = from.bottom - box.top > floor;
      const startX = material === "ledger" ? from.left : from.left + from.width / 2;
      const startY = material === "paper" ? from.top + 7 : from.top + from.height / 2;
      const caption = material === "ledger" && incoming.querySelector(".claims41 figcaption")?.getBoundingClientRect();
      boundary.toggleAttribute("data-empty-source", source.element.matches(".research41-empty-mark"));
      const values = {
        "--from-x": sourceOnScreen ? startX - box.left : left,
        "--from-y": sourceOnScreen ? startY - box.top : -12,
        "--via-x": left,
        "--mid-x": through ? through.left - box.left + through.width / 2 : left,
        "--mid-y": through ? through.top - box.top + through.height / 2 : 16,
        "--to-x": to.left - box.left + (material === "ledger" ? 2 : to.width / 2),
        "--to-y": to.top - box.top + (material === "ledger" ? 3 : material === "paper" ? to.height - 2 : to.height / 2),
        "--from-width": sourceOnScreen ? from.width : 32,
        "--to-width": Math.min(56, to.width),
        "--source-gap": sourceOnScreen ? from.width / 4 : 9,
        "--approach-y": caption ? Math.max(caption.bottom + 16, to.top - 60) - box.top : 0,
      };
      for (const [key, value] of Object.entries(values)) boundary.style.setProperty(key, `${value}px`);
    }

    function queue() {
      if (frame === undefined) frame = requestAnimationFrame(measure);
    }

    function interrupt(event) {
      if (!event.target.closest(exchange ? "button, select, input, summary" : "button, select, input") ||
          !event.target.closest(".career41-controls, .dealer41")) return;
      const progress = Number(boundary.style.getPropertyValue("--cut"));
      if (progress <= 0 || progress >= 1 || resume) return;
      boundary.setAttribute("data-interrupted", "");
      resume = new MutationObserver(() => {
        const next = Number(boundary.style.getPropertyValue("--cut"));
        if (next > 0 && next < 1) return;
        boundary.removeAttribute("data-interrupted");
        resume.disconnect();
        resume = undefined;
      });
      resume.observe(boundary, { attributes: true, attributeFilter: ["style"] });
    }

    const layout = new ResizeObserver(queue);
    layout.observe(outgoing);
    layout.observe(incoming);
    const content = new MutationObserver(queue);
    const changes = {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["open", "src", "data-included", "data-selection", "data-source", "data-lookup", "data-removed", "data-input"],
    };
    content.observe(outgoing, changes);
    content.observe(incoming, changes);
    const pause = new MutationObserver(queue);
    pause.observe(document.documentElement, { attributes: true, attributeFilter: ["data-paused"] });

    const controller = new AbortController();
    const options = { signal: controller.signal };
    window.addEventListener("resize", queue, options);
    document.addEventListener("visibilitychange", queue, options);
    document.fonts?.addEventListener("loadingdone", queue, options);
    media.addEventListener("change", queue, options);
    for (const role of [outgoing, incoming]) {
      role.addEventListener("load", queue, { ...options, capture: true });
      role.addEventListener("click", interrupt, options);
      role.addEventListener("change", interrupt, options);
    }
    measure();

    return () => {
      controller.abort();
      layout.disconnect();
      content.disconnect();
      pause.disconnect();
      resume?.disconnect();
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [material]);

  if (material === "tape") {
    return (
      <div ref={ref} className="career41-transfer" data-cut="career-tape" aria-hidden="true">
        <div className="career41-exchange-stock">
          <div className="career41-exchange-listing">
            <img src="/space/dealer-switchback.webp" width="360" height="232" loading="lazy" decoding="async" alt="" />
          </div>
          <strong className="career41-exchange-ticket">KITE</strong>
        </div>
      </div>
    );
  }

  return (
    <div ref={ref} className="career41-transfer" data-cut={`career-${material}`} aria-hidden="true">
      <span className="career41-transfer-mark">
        {material === "paper" && <><i /><i /><i /></>}
        {material === "ledger" && <i />}
      </span>
    </div>
  );
}

Transfers.propTypes = { material: PropTypes.oneOf(Object.keys(geometry)).isRequired };
