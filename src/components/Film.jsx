import { useEffect, useRef, useState } from "react";
import { getSiteSound, pauseOtherMedia, stopSiteMotif } from "./media-sound.js";
import "./film.css";

export default function Film() {
  const dialog = useRef(null);
  const player = useRef(null);
  const trigger = useRef(null);
  const playButton = useRef(null);
  const previousAudio = useRef(null);
  const [screening, setScreening] = useState(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    function hide() {
      if (document.hidden) player.current?.pause();
    }
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);

  function rememberAudio(video) {
    previousAudio.current = {
      preference: screening.preference,
      muted: video.muted,
      volume: video.volume,
    };
  }

  function open() {
    stopSiteMotif();
    pauseOtherMedia();
    const preference = getSiteSound();
    const previous = previousAudio.current;
    setScreening({
      portrait: matchMedia("(orientation: portrait)").matches,
      preference,
      muted: previous?.preference === preference ? previous.muted : !preference.enabled,
      volume: previous?.volume ?? 1,
    });
    setStarted(false);
    setFailed(false);
    dialog.current.showModal();
  }

  function close() {
    const video = player.current;
    if (video && started) rememberAudio(video);
    video?.pause();
    dialog.current.close();
  }

  function play() {
    const video = player.current;
    if (!video || !video.paused || document.hidden) return;
    stopSiteMotif();
    pauseOtherMedia(video);
    if (video.volume !== screening.volume) video.volume = screening.volume;
    video.muted = screening.muted;
    video.play().catch(error => {
      if (error.name !== "AbortError" && player.current === video && dialog.current?.open) setFailed(true);
    });
  }

  const portrait = screening?.portrait;
  return <>
    <button ref={trigger} type="button" className="watch" aria-haspopup="dialog" onClick={open}>
      <span aria-hidden="true">▶</span> Watch the film <small>00:40</small>
    </button>
    <dialog ref={dialog} className="film" aria-labelledby="film-title"
      onCancel={event => { event.preventDefault(); close(); }}
      onClose={() => {
        if (dialog.current.open) return;
        player.current?.pause();
        setScreening(null);
        trigger.current.focus({ preventScroll: true });
      }}>
      <div className="film-bar">
        <h2 id="film-title">The Second Copy</h2>
        <button type="button" aria-label="Close film" onClick={close}>×</button>
      </div>
      {screening && !failed && <>
        {!started && <p className="film-play">
          <button ref={playButton} type="button" className="action secondary" onClick={play}>
            {screening.muted || screening.volume === 0 ? "Play muted" : "Play with sound"}
          </button>
          <span>Site sound sets the default. Change it in the player.</span>
        </p>}
        <video ref={player} controls={started} playsInline muted preload="none"
          tabIndex={started ? 0 : -1}
          poster={portrait ? "/film/vertical.jpg" : "/film/poster.jpg"}
          aria-hidden={!started}
          aria-label="Portfolio film with optional instrumental score"
          onPlay={event => {
            const video = event.currentTarget;
            if (!dialog.current.open || document.hidden) {
              video.pause();
              return;
            }
            setStarted(true);
            if (document.activeElement === playButton.current) requestAnimationFrame(() => {
              if (player.current === video && dialog.current.open) video.focus({ preventScroll: true });
            });
          }}
          onVolumeChange={event => { if (started) rememberAudio(event.currentTarget); }}
          onError={event => { if (event.target === event.currentTarget) setFailed(true); }}>
          {portrait && <source src="/film/vertical.mp4" type="video/mp4" />}
          <source src="/film/ajay.mp4" type="video/mp4" />
          <source src="/film/ajay.webm" type="video/webm" onError={() => setFailed(true)} />
        </video>
      </>}
      {failed && <div role="alert">Playback unavailable. <button type="button" onClick={() => {
        if (previousAudio.current?.preference === screening.preference) {
          const { muted, volume } = previousAudio.current;
          setScreening({ ...screening, muted, volume });
        }
        setStarted(false);
        setFailed(false);
      }}>Try again</button> · <a href="/film/ajay.webm" download>Download WebM</a></div>}
      <details>
        <summary>Read the film</summary>
        <p><strong>00:00 · Receipt.</strong> Two $12 Paper Moon receipts carry TX-01. Counting both would turn $54 into $66. Finsight skips the repeat and keeps the new $8 purchase. The bank shows $54 spent, with $46 posted to the budget and $8 awaiting a category.</p>
        <p><strong>00:10 · Message.</strong> Workshop receives “Meet at the side door,” but its acknowledgment gets lost. Studio retries M-01. Workshop keeps one message and the second acknowledgment reaches Studio.</p>
        <p><strong>00:24 · Feedback.</strong> “Search keeps timing out. Please let me save my filters.” The scripted extraction labels the sentiment Negative and the theme Search, leaving the request blank. Comparing the result with the quoted words recovers “Save filters.”</p>
        <p><strong>00:34 · Credits.</strong> Ajay Desai, Software Engineer. A three-note instrumental theme carries through the receipt, relay and recovery. The examples use fictional records.</p>
      </details>
    </dialog>
  </>;
}
