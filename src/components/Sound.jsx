import { useEffect, useState } from "react";
import { getSiteSound, pauseOtherMedia, playSiteMotif, setSiteSound, stopSiteMotif } from "./media-sound.js";

export default function Sound() {
  const [on, setOn] = useState(() => getSiteSound().enabled);

  useEffect(() => {
    const root = document.documentElement;
    function mediaStarted(event) {
      const media = event.target;
      if (!(media instanceof HTMLMediaElement) || media.paused) return;
      stopSiteMotif();
      pauseOtherMedia(document.hidden ? undefined : media);
    }
    function leave() {
      stopSiteMotif();
      pauseOtherMedia();
    }
    function visibilityChanged() {
      if (document.hidden) leave();
    }
    const motion = new MutationObserver(() => {
      if (root.hasAttribute("data-paused")) leave();
    });
    motion.observe(root, { attributes: true, attributeFilter: ["data-paused"] });
    document.addEventListener("play", mediaStarted, true);
    document.addEventListener("visibilitychange", visibilityChanged);
    window.addEventListener("pagehide", leave);
    window.addEventListener("popstate", stopSiteMotif);
    window.addEventListener("hashchange", stopSiteMotif);
    return () => {
      motion.disconnect();
      document.removeEventListener("play", mediaStarted, true);
      document.removeEventListener("visibilitychange", visibilityChanged);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("popstate", stopSiteMotif);
      window.removeEventListener("hashchange", stopSiteMotif);
      stopSiteMotif();
    };
  }, []);

  if (typeof window === "undefined") return null;
  return <button className="sound-switch" type="button" aria-pressed={on} aria-label="Site sound"
    title="Site sound · Enables action sounds and sets the starting film audio" onClick={event => {
      if (!event.isTrusted) return;
      const enabled = !getSiteSound().enabled;
      setSiteSound(enabled);
      setOn(enabled);
      if (enabled) playSiteMotif();
    }}>
    <svg width="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M3 10h4l5-5v14l-5-5H3Z"/>
      <path d={on ? "M15 8q4 4 0 8M18 5q7 7 0 14" : "M16 9l6 6m0-6-6 6"}/>
    </svg>
  </button>;
}
