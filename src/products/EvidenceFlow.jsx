import { useLayoutEffect, useRef } from "react";
import PropTypes from "prop-types";
import "./evidence-flow.css";

// Project from document edge to result edge so a wrapped quote never sits beneath a trace.
export function EvidenceFlow({ legal = false }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const svg = ref.current;
    const root = svg.parentElement;
    const paper = root.querySelector(legal ? ".shelf-legal-page" : ".signal-feedback-paper");
    const targets = [...root.querySelectorAll(legal ? ".shelf-legal-answer" : ".signal-feedback-fields dl > div")];
    function project() {
      const bounds = svg.getBoundingClientRect();
      const page = paper.getBoundingClientRect();
      const origin = (paper.querySelector("mark") || paper).getBoundingClientRect();
      targets.forEach((el, i) => {
        const box = el.getBoundingClientRect();
        const vertical = box.top >= page.bottom || box.bottom <= page.top;
        const side = legal ? -1 : 1;
        const a = (side > 0 ? page.right : page.left) - bounds.left;
        const b = (origin.top + origin.height * .5) - bounds.top;
        const x = (side > 0 ? box.left - 5 : box.right + 5) - bounds.left;
        const y = (box.top + box.height * .5) - bounds.top;
        const mid = (a+x)/2;
        const path = svg.children[i];
        // On narrow screens the fields sit below a header. Keep the trace in the gutter.
        const gutter = Math.min(page.left,box.left) - bounds.left - 6;
        const d = vertical ? `M${gutter},${b} V${y} h4` :
          `M${a},${b} C${mid},${b} ${mid},${y} ${x},${y}`;
        path.setAttribute("d", d);
        path.dataset.miss = el.dataset.missed || false;
      });
    }
    const observer = new ResizeObserver(project);
    [root, paper, ...targets].forEach(el => observer.observe(el));
    project();
    return () => observer.disconnect();
  }, [legal]);
  return <svg className="evidence-flow" aria-hidden="true" ref={ref}>
    {(legal ? [0] : [0,1,2]).map(i => <path key={i} pathLength="1" />)}
  </svg>;
}
EvidenceFlow.propTypes = { legal: PropTypes.bool };
