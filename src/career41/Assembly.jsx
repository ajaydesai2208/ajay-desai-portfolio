import { useEffect, useRef } from "react";

export default function Assembly() {
  const stage = useRef(null);
  useEffect(() => {
    const element = stage.current;
    const canvas = element.querySelector("canvas");
    const slider = element.querySelector("input");
    const ctx = canvas.getContext("2d");
    if (!ctx || !window.IntersectionObserver) return;
    const sheet = new Image();
    let disposed = false;
    let ready = false;
    let last;
    function draw() {
      const frame = slider.valueAsNumber;
      if (!ready || last === frame) return;
      // Eight rows of eight Blender frames share one deferred image.
      last = frame;
      ctx.clearRect(0, 0, 512, 256);
      ctx.drawImage(sheet, frame % 8 * 512, Math.floor(frame / 8) * 256, 512, 256, 0, 0, 512, 256);
      slider.setAttribute("aria-valuetext", frame === 63 ? "Assembled" : frame === 0 ? "Exploded" : Math.round(frame / 63 * 100) + "% assembled");
    }
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      sheet.src = "/space/switchback-assembly.webp";
      sheet.decode().then(() => {
        if (disposed) return;
        ready = true;
        draw();
        element.dataset.ready = "";
        slider.disabled = false;
      }).catch(() => { /* Keep the original inventory image if the sequence fails. */ });
    }, { rootMargin: "640px" });
    observer.observe(element);
    function scrub() {
      element.dataset.manual = "";
      draw();
    }
    slider.addEventListener("input", scrub);
    slider.addEventListener("pose", draw);
    return () => {
      disposed = true;
      observer.disconnect();
      slider.removeEventListener("input", scrub);
      slider.removeEventListener("pose", draw);
    };
  }, []);

  return <figure className="assembly" ref={stage} data-beat="assembly">
    <div className="assembly-art">
      <img loading="lazy" src="/space/dealer-switchback.webp" alt="" />
      <canvas width="512" height="256" aria-hidden="true" />
    </div>
    <figcaption>
      <span>Switchback 450</span>
      <strong>Under the tank</strong>
      <label>
        <input type="range" min="0" max="63" defaultValue="63" disabled aria-label="Switchback assembly" />
        <span>Exploded</span><span>Assembled</span>
      </label>
    </figcaption>
  </figure>;
}
