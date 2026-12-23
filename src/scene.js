import { beatAt, crossing } from "./beat";
import { useEffect } from "react";

const clamp = value => Math.min(1, Math.max(0, value));
const ease = t => t * t * (3 - 2 * t);
function set(node, key, value) {
  if (node.style.getPropertyValue(key) !== value) node.style.setProperty(key, value);
}

function layout(subjects, strip, theatre, sky, path) {
  const offset = scrollY;
  const anchors = subjects.map(node => {
    const rect = node.getBoundingClientRect();
    return { node, y: rect.top + offset, center: rect.top + offset + rect.height / 2 };
  });
  const cues = ["#about", ".dealer41-inventory", ".trade41-track", ".research41-paper", ".claims41-index", ".proof44", "#contact"]
    .map((selector, index) => {
      const rect = document.querySelector(selector)?.getBoundingClientRect();
      return rect && { name: ["photo", "dealer", "trade", "research", "claims", "stories", "horizon"][index],
        center: rect.top + offset + Math.min(rect.height / 2, 330) };
    }).filter(Boolean);
  const active = theatre.querySelector(".frame41:not([hidden])");
  const receipt = active?.querySelector(".finsight__bank-total");
  const total = receipt?.getBoundingClientRect();
  const example = active?.querySelector(".sample44");
  const exampleBox = example?.getBoundingClientRect();
  const artifact = active?.querySelector("[data-artifact]") || theatre;
  const landing = active?.querySelector("[data-landing=row]") ||
    active?.querySelector("[data-landing=entry]") || artifact;
  const row = document.querySelector(".claims41-index > div").getBoundingClientRect();
  const bank = landing.getBoundingClientRect();
  strip.dataset.destination = landing.dataset.landing || active?.dataset.product || "entry";
  const start = strip.getBoundingClientRect();
  const from = artifact.getBoundingClientRect();
  const edge = sky.getBoundingClientRect();
  const last = [...document.querySelectorAll(".stage41:not([hidden]) .theatre41")].at(-1) || theatre;
  const frame = last.getBoundingClientRect();

  // A specular edge leaves the active sheet, skirts the links, then rounds the limb.
  const svg = path.ownerSVGElement;
  const width = edge.width;
  const end = edge.height * .66;
  const margin = (frame.right + width) / 2;
  const left = Math.min(frame.right, from.right);
  const y = frame.bottom - edge.top;
  const radius = Math.min(width * .09, 115);
  const lead = Math.min(from.width * .6, 245);
  svg.style.top = y + "px";
  svg.style.height = (end - y + 12) + "px";
  svg.setAttribute("viewBox", "0 "+y+" "+width+" "+(end-y+12));
  path.setAttribute("d", [
    "M",left-lead,y,"H",left,
    "Q",margin,y,margin,y+radius,
    "V",-radius,"C",margin,end*.65,width*.73,end,width*.5,end,
    "Q",width*.4,end,width*.32,end+4,
  ].join(" "));
  // The index edge leaves down the outside of the page, clear of the disclosure.
  const source = row.bottom - start.top - start.height/2;
  const startX = row.right - start.width/2;
  const dx = bank.left + bank.width/2 - start.left - start.width/2;
  const dy = bank.top - start.top - start.height/2;
  const paper = Math.min(width * .82,bank.width,460);
  return { anchors, example, exampleY: exampleBox && exampleBox.top + offset + exampleBox.height/2, receipt, totalY: total && total.top + offset + total.height / 2, cues, source, startX, width, paper, dx, start:start.top+offset+start.height/2,
    dy, exit:edge.top+offset, y, h:innerHeight };
}

function carryEdge(strip, geometry, scroll, paused) {
  const { source, startX, width, paper, dx, dy, start, h } = geometry;
  const position = scroll + h * .42 - start;
  const approach = clamp(1 - position / source);
  // Seat the mark as the receipt enters, before the visitor reaches the controls.
  const dock = dy - Math.min(dy * .46, h * .32);
  const depart = clamp(position / Math.max(1,dock));
  const side = width/2 - 11;
  // Fold before travelling down the gutter, open onto the real artifact’s upper edge.
  const lift = ease(clamp(approach/.15));
  const wide = ease(clamp(1 + position / Math.min(285, h * .31))) * (1-ease(clamp(depart/.44)));
  const land = ease(clamp((depart-.8)/.2));
  const gutter = position > 0 && dx < -width*.1 ? -side : side;
  const x = (startX + (gutter-startX)*lift)*(1-wide)*(1-land) + dx*land;
  const y = source*(1-ease(clamp((approach-.18)/.53))) + dy*ease(clamp((depart-.44)/.36));
  const breadth = 10 + (paper-10)*(wide+land);
  const height = 49 - 45*land + 37*wide;
  const opacity = paused ? 0 : lift*(1-ease(clamp((depart-.965)/.035)));
  set(strip,"--x",x.toFixed(1)+"px");
  set(strip,"--y",y.toFixed(1)+"px");
  set(strip,"--width",breadth.toFixed(1)+"px");
  set(strip,"--height",height.toFixed(1)+"px");
  set(strip,"--light",opacity.toFixed(3));
  set(strip,"--tilt",(wide * (1-approach)*-22).toFixed(1)+"deg");
}

export function useSceneProgress(paused) {
  useEffect(() => {
    const subjects = [...document.querySelectorAll("[data-beat],[data-scene],[data-cut]")];
    const assembly = document.querySelector(".assembly input");
    const strip = document.querySelector(".register41");
    const theatre = document.querySelector(".theatre41");
    const sky = document.querySelector(".chapter41-sky");
    const path = document.querySelector(".return43 path");
    let frame, geometry, previous;
    function draw() {
      frame = 0;
      if (document.hidden) return;
      geometry ??= layout(subjects, strip, theatre, sky, path);
      const {anchors,exit,y,h} = geometry;
      const scroll = scrollY;
      const cue = !paused && geometry.cues.find(c => crossing(previous, scroll, h, c.center));
      if (cue) window.dispatchEvent(new CustomEvent("journey-beat", { detail: cue.name }));
      previous = scroll;
      for (const {node, y:anchor, center} of anchors) {
        if (node.dataset.beat === "assembly" && assembly) {
          if (Math.abs(center - scroll - h / 2) > h) delete node.dataset.manual;
          if (!node.hasAttribute("data-manual") && document.activeElement !== assembly) {
            const pose = paused ? 63 : Math.round(63 * beatAt(center - scroll, h));
            if (assembly.valueAsNumber !== pose) {
              assembly.value = pose;
              assembly.dispatchEvent(new Event("pose"));
            }
          }
        } else if (node.hasAttribute("data-beat")) set(node, "--beat", (paused ? 1 : beatAt((center-scroll)*.85+h*.14,h)).toFixed(4));
        const top = (anchor-scroll)/h;
        if (node.hasAttribute("data-scene")) set(node,"--scene",(paused ? 1 : clamp((1-top)/.76)).toFixed(4));
        if (node.hasAttribute("data-cut")) {
          // The listing is above the employer boundary and the tape below it.
          // Use the travel of both subjects, including when the boundary is offscreen.
          const progress = node.dataset.cut === "career-tape" ? (1.12 - top) / 1.16 : (.86 - top) / .68;
          set(node, "--cut", (paused ? 1 : clamp(progress)).toFixed(4));
        }
      }
      if (geometry.example) set(geometry.example, "--match", (paused ? 1 : ease(clamp((beatAt(geometry.exampleY-scroll,h)-.06)*2.35))).toFixed(3));
      if (geometry.receipt) {
        const position = (geometry.totalY - scroll) / h;
        const energy = paused ? 0 : ease(clamp((.88 - position) / .18)) * ease(clamp((position - .25) / .25));
        set(geometry.receipt, "--rim", energy.toFixed(3));
      }
      carryEdge(strip, geometry, scroll, paused);
      const arc = paused ? 1 : clamp((scroll+h*.68-exit-y)/(.48*h-y));
      set(path,"--trace",arc.toFixed(4));
    }
    function queue() {
      if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
    }
    function measure() { previous = null; geometry = null; queue(); }
    const resize = new ResizeObserver(measure);
    for (const node of [document.body,theatre,sky,...document.querySelectorAll("main > section,.career41-role")]) resize.observe(node);
    const changes = new MutationObserver(measure);
    changes.observe(theatre, {childList:true,subtree:true,attributes:true,attributeFilter:["hidden","data-landing","open"]});
    const controller = new AbortController();
    const options = { passive:true, signal:controller.signal };
    window.addEventListener("resize",measure,options);
    document.addEventListener("visibilitychange",measure,options);
    document.addEventListener("load",measure,{...options,capture:true});
    document.fonts.addEventListener("loadingdone",measure,options);
    if (!paused) window.addEventListener("scroll",queue,options);
    draw();
    return () => {
      controller.abort();
      resize.disconnect();
      changes.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [paused]);
}
