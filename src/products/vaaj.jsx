import { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import PropTypes from "prop-types";
import { searchTitles } from "../studies/featured-model.js";
import { canPlayClip, initialFeed, shouldPauseClip, updateFeed } from "./shelf/vaaj-model.js";
import "./shelf/vaaj.css";
import "./signal43.css";

const visualCaptions = {
  "/film/Solar.mp4": "An astronaut drifts above jagged mountains as an eclipse glows orange.",
  "/film/Valley.mp4": "Orange light traces a winding valley beneath a huge blue planet.",
};

function captionTrack(video) {
  return `data:text/vtt;charset=utf-8,${encodeURIComponent(
    `WEBVTT\n\n00:00:00.000 --> 00:00:06.000\n${visualCaptions[video]}\n`
  )}`;
}

export default function Vaaj({ active, paused }) {
  const [input, setInput] = useState("");
  const [state, dispatch] = useReducer(updateFeed, initialFeed);
  const opener = useRef(null);
  const opening = useRef(false);
  const searchInput = useRef(null);
  const closeControl = useRef(null);
  const player = useRef(null);
  const matches = searchTitles(state.query);
  const selection = matches.find(({ video }) => video === state.selected);
  const failed = state.playback === "failed";

  function playbackAllowed() {
    return canPlayClip(active, document.hidden);
  }

  useLayoutEffect(() => {
    if (!active || !state.selected || !opening.current) return;
    opening.current = false;
    closeControl.current?.focus({ preventScroll: true });
  }, [state.selected, active]);

  useEffect(() => {
    if (!selection) return;
    if (!active) {
      dispatch({ type: "ready", video: selection.video });
      return;
    }
    const root = document.documentElement;
    const video = player.current;
    function sync() {
      if (shouldPauseClip(active, paused || root.hasAttribute("data-paused"), document.hidden)) video?.pause();
    }
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["data-paused"] });
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      video?.pause();
    };
  }, [active, paused, selection]);

  function close() {
    player.current?.pause();
    dispatch({ type: "close" });
    const returnTo = opener.current?.isConnected ? opener.current : searchInput.current;
    returnTo?.focus({ preventScroll: true });
  }

  function search(value) {
    player.current?.pause();
    dispatch({ type: "search", value });
  }

  function play() {
    const video = player.current;
    if (!video || !playbackAllowed()) return;
    if (failed) {
      dispatch({ type: "retry" });
      video.load();
    } else if (!video.paused) {
      video.pause();
      return;
    }
    video.play().catch((error) => {
      if (player.current === video && error.name !== "AbortError") {
        dispatch({ type: "failed", video: state.selected });
      }
    });
  }

  return (
    <div className="shelf-vaaj" data-shelf="vaaj" data-still={paused || !active} data-screening={Boolean(selection)} onKeyDown={(event) => {
      if (event.key === "Escape" && selection && !event.defaultPrevented) {
        event.preventDefault();
        close();
      }
    }}>
      <div className="shelf-vaaj-toolbar">
        <p>Local screenings</p>
        <form onSubmit={(event) => {
          event.preventDefault();
          search(input);
        }}>
          <label htmlFor="shelf-vaaj-search">Search clip titles</label>
          <input ref={searchInput} id="shelf-vaaj-search" type="search" value={input} maxLength={48}
            onChange={(event) => setInput(event.target.value)} />
          <button type="submit">Search</button>
          {(input || state.query) && (
            <button type="button" onClick={() => {
              setInput("");
              search("");
              searchInput.current?.focus({ preventScroll: true });
            }}>Clear search</button>
          )}
        </form>
      </div>

      <p className="shelf-vaaj-count" role="status" data-artifact={matches.length === 0 ? "vaaj" : undefined}>
        {matches.length ? `${matches.length} ${matches.length === 1 ? "clip" : "clips"}${state.query ? ` for “${state.query}”` : ""}`
          : `No titles match “${state.query}”`}
      </p>

      <ul className="shelf-vaaj-reel" aria-label="Matching clips">
        {matches.map((clip, index) => (
          <li key={clip.video}>
            <button type="button" aria-expanded={clip === selection}
              className="signal43-frame"
              aria-controls={clip === selection ? "shelf-vaaj-screening" : undefined}
              onClick={(event) => {
                if (clip === selection) {
                  close();
                } else {
                  player.current?.pause();
                  opener.current = event.currentTarget;
                  opening.current = true;
                  dispatch({ type: "open", video: clip.video });
                }
              }}>
              <img data-artifact={!selection && index === 0 ? "vaaj" : undefined}
                src={clip.image} width="640" height="360" alt="" decoding="async" loading="lazy" />
              <span>{clip.title}<i aria-hidden="true" /></span>
            </button>
          </li>
        ))}
      </ul>

      {selection && (
        <section id="shelf-vaaj-screening" className="shelf-vaaj-screening" key={selection.video}
          aria-labelledby="shelf-vaaj-clip-title">
          <div className="shelf-vaaj-monitor" data-artifact="vaaj">
            {active ? (
              <video ref={player} src={selection.video} poster={selection.image}
                controls={!failed} muted playsInline preload="none" tabIndex={failed ? -1 : 0}
                aria-label={`${selection.title} clip`}
                onPlay={(event) => {
                  if (!playbackAllowed()) event.currentTarget.pause();
                }}
                onPlaying={(event) => {
                  if (!playbackAllowed()) {
                    event.currentTarget.pause();
                  } else {
                    dispatch({ type: "playing", video: selection.video });
                  }
                }}
                onPause={() => dispatch({ type: "ready", video: selection.video })}
                onEnded={() => dispatch({ type: "ready", video: selection.video })}
                onError={() => dispatch({ type: "failed", video: selection.video })}>
                <track kind="captions" label="English · visual description" srcLang="en"
                  src={captionTrack(selection.video)} />
              </video>
            ) : <img src={selection.image} width="640" height="360" alt="" />}
          </div>
          <div className="shelf-vaaj-notes">
            <h3 id="shelf-vaaj-clip-title">{selection.title}</h3>
            {failed && <p role="alert">This clip could not load.</p>}
            <div className="shelf-vaaj-actions">
              <button ref={closeControl} type="button" onClick={close}>Close player</button>
              <button type="button" onClick={play} disabled={!active}>
                {failed ? "Retry playback" : state.playback === "playing" ? "Pause clip" : "Play clip"}
              </button>
            </div>
          </div>
          <div className="shelf-vaaj-prompt">
            <p className="shelf-vaaj-prompt-label">Sample prompt</p>
            <p>{selection.prompt}</p>
          </div>
        </section>
      )}
    </div>
  );
}

Vaaj.propTypes = { active: PropTypes.bool.isRequired, paused: PropTypes.bool.isRequired };
