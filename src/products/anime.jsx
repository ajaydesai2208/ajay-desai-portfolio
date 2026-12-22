import { useLayoutEffect, useReducer, useRef } from "react";
import PropTypes from "prop-types";
import { animeShortlist, animeSorts, favoriteAnime, initialAnime, paperSignalCutoff, updateAnime } from "./shelf/anime-model.js";
import "./shelf/anime.css";
import "./paper43.css";

export default function Anime({ active, paused }) {
  const [state, dispatch] = useReducer(updateAnime, initialAnime);
  const ratings = useRef({});
  const prints = useRef(null);
  const beforeMove = useRef(null);
  const tiles = animeShortlist(state);
  const firstResult = tiles[0];
  const edited = state.submitted && favoriteAnime.some(({ id }) => state.submitted[id] !== state.draft[id]);

  function capturePrints() {
    if (!state.submitted || paused || !active || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    beforeMove.current = new Map(Array.from(prints.current.children, (print) => [
      print.dataset.print, print.getBoundingClientRect(),
    ]));
  }

  useLayoutEffect(() => {
    const before = beforeMove.current;
    beforeMove.current = null;
    if (!before || paused || !active) return;

    const moves = Array.from(prints.current.children, (print) => {
      const from = before.get(print.dataset.print);
      const to = print.getBoundingClientRect();
      return [print, from.left - to.left, from.top - to.top];
    }).filter(([, x, y]) => x || y);
    const animations = moves.map(([print, x, y]) => print.animate(
      [{ transform: `translate(${x}px, ${y}px)` }, { transform: "translate(0, 0)" }],
      { duration: 280, easing: "cubic-bezier(.25,.72,.18,1)" },
    ));
    return () => animations.forEach((animation) => animation.cancel());
  }, [active, paused, state.sort, state.submitted]);

  function submit(event) {
    event.preventDefault();
    const action = { type: "submit" };
    const nextState = updateAnime(state, action);
    if (nextState.submitted !== state.submitted) capturePrints();
    dispatch(action);
    ratings.current[nextState.invalid[0]]?.focus();
  }

  return (
    <div className="shelf-anime" data-shelf="anime" data-still={paused || !active}>
      <form className="shelf-anime-ratings" noValidate onSubmit={submit}>
        <header>
          <p>Fictional watchlist</p>
          <h3>Rate three favorites</h3>
          <span>Whole numbers from 1 to 10</span>
        </header>
        {favoriteAnime.map(({ id, title }) => (
          <div key={id} className="shelf-anime-rating">
            <label htmlFor={`shelf-anime-${id}`}>{title}</label>
            <input id={`shelf-anime-${id}`} ref={(element) => { ratings.current[id] = element; }}
              type="number" inputMode="numeric" min="1" max="10" step="1" required
              value={state.draft[id]} aria-invalid={state.invalid.includes(id)}
              aria-describedby={state.invalid.includes(id) ? "shelf-anime-error" : undefined}
              onChange={(event) => dispatch({ type: "rate", value: event.target.value, id })} />
          </div>
        ))}
        {state.invalid.length > 0 && <p id="shelf-anime-error" role="alert">Enter a whole rating from 1 to 10.</p>}
        <div className="shelf-anime-actions">
          <button className="shelf-anime-submit" type="submit">Submit ratings</button>
          {firstResult && <p className="shelf-anime-first" aria-hidden="true">
            <span>First result</span>
            <strong>{firstResult.title}</strong>
          </p>}
        </div>
        <p className="shelf-anime-status">Only Paper Signal changes the sample order. Try a rating below {paperSignalCutoff}.</p>
      </form>

      <div className="shelf-anime-screen" data-revealed={Boolean(state.submitted)}>
        <div className="shelf-anime-anticipation" data-artifact={!state.submitted || undefined}
          hidden={Boolean(state.submitted)} aria-hidden="true">
          <span /><span /><span />
        </div>
        <div hidden={!state.submitted}>
          <div className="shelf-anime-readout">
            <h3>Sample recommendations</h3>
            <div className="shelf-anime-sorts" role="group" aria-label="Sort recommendations">
              {Object.entries(animeSorts).map(([sort, label]) => (
                <button key={sort} type="button" aria-pressed={state.sort === sort}
                  onClick={() => {
                    if (sort === state.sort) return;
                    capturePrints();
                    dispatch({ type: "sort", value: sort });
                  }}>{label}</button>
              ))}
            </div>
          </div>
          <p className="shelf-anime-status" role="status">
            {state.submitted && <>Submitted ratings {favoriteAnime.map(({ id }) => state.submitted[id]).join(" / ")}
              {" · "}{edited ? "Submit to update ratings" : `Sorted by ${animeSorts[state.sort].toLowerCase()}`}
              <span className="sr-only">. First result: {firstResult.title}.</span></>}
          </p>
          <ol className="shelf-anime-prints" aria-label="Sample recommendations" ref={prints}>
            {tiles.map(({ id, title, episodes, members }) => (
              <li key={id} data-print={id}>
                <div className="shelf-anime-cover" data-artifact={id === firstResult.id || undefined}
                  aria-hidden="true"><span /><span /><span /></div>
                <h4>{title}</h4>
                <p>{episodes} episodes · {members} members</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

Anime.propTypes = { active: PropTypes.bool.isRequired, paused: PropTypes.bool.isRequired };
