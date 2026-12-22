import { useEffect, useRef, useState } from "react";
import "./build-story.css";

export default function BuildStory() {
  const film = useRef(null);
  const launcher = useRef(null);
  const modal = useRef(null);
  const [open, setOpen] = useState(false);
  const [after, setAfter] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    function openStory(event) {
      launcher.current = event.target;
      launcher.current.focus({ preventScroll: true });
      document.querySelectorAll("video").forEach(video => video.pause());
      setAfter(true);
      setOpen(true);
      modal.current.showModal();
    }
    document.addEventListener("show-build-story", openStory);
    const stop = () => { if (document.hidden) film.current?.pause(); };
    document.addEventListener("visibilitychange", stop);
    return () => {
      document.removeEventListener("visibilitychange", stop);
      document.removeEventListener("show-build-story", openStory);
    };
  }, []);
  function toggle() {
    const player = film.current;
    if (playing) player.pause();
    else {
      if (failed) { setFailed(false); player.load(); }
      player.play().catch(error => {
        if (error.name !== "AbortError") setFailed(true);
      });
    }
  }
  return (
    <dialog ref={modal} aria-labelledby="build-title" className="story42" onClose={event => {
      // A queued close event can arrive after the next opening.
      if (event.currentTarget.open) return;
      film.current?.pause();
      setPlaying(false);
      setFailed(false);
      setOpen(false);
      launcher.current?.focus({preventScroll:true});
    }}>
      <form method="dialog"><button aria-label="Close case study">×</button></form>
      <div className="story42-grid">
        <div>
          <h2 id="build-title">Publish worked. The proof was offscreen.</h2>
          <p>V4.1 → V4.2 · I asked Codex to put the proof beside my thumb. A separate Codex reviewer checked that the storefront appeared without moving the page.</p>
          <div className="story42-controls" role="group" aria-label="Compare the same tap">
            <button aria-pressed={!after} onClick={() => setAfter(false)}>Before</button>
            <button aria-pressed={after} onClick={() => setAfter(true)}>After</button>
            <button onClick={toggle}>{failed ? "Retry" : playing ? "Pause" : "Play"}</button>
          </div>
          <p aria-live="polite">{after ? "The building assembles beside Publish. The page stays put." : "The listing updates. The building stays above the screen."}</p>
          <details>
            <summary>How I worked with Codex</summary>
            <p>I asked Codex to reproduce the failure before changing the layout.</p>
            <p>A Codex session in Herdr built a compact storefront using the same page data. Checking the confirmation alone would have passed the old design too.</p>
            <p>A separate Codex reviewer scrolled the building out of sight and tapped Publish in a phone-sized browser. The small storefront assembled in view. The page stayed put.</p>
          </details>
          {failed && <p role="alert">Recording unavailable. The live example is in Experience.</p>}
        </div>
        <div className="story42-screen" data-after={after}>
          {open && <video ref={film} aria-label="Matched touch recordings of the sample dealership" muted playsInline
            src="/film/publish.mp4" poster="/film/publish.jpg" preload="metadata"
            onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
            onError={() => setFailed(true)}/>}
        </div>
      </div>
    </dialog>
  );
}
