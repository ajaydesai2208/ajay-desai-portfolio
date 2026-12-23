import { useStudy, revealAnswer } from "./evidence-flow";
import "./evidence-flow.css";
import { useLayoutEffect, useRef } from "react";
import PropTypes from "prop-types";
import { animeShortlist, animeSorts, favoriteAnime, initialAnime, paperSignalCutoff, updateAnime } from "./shelf/anime-model.js";
import "./shelf/anime.css";
import "./paper43.css";

const ranked = updateAnime(initialAnime, { type: "submit" });
const rerated = updateAnime(ranked, { type: "rate", id: "signal", value: "7" });
const frames = [initialAnime, ranked, rerated, updateAnime(rerated, { type: "submit" })];

export default function Anime({ active, paused, preview = null }) {
  const [state, dispatch, takeover] = useStudy(updateAnime, frames, preview);
  const ratings = useRef({});
  const prints = useRef(null);
  const beforeMove = useRef(null);
  const lastOrder = useRef(null);
  const tiles = animeShortlist(state);
  const nodes = favoriteAnime.map(({id, title}, i) => {
    const value = state.draft[id];
    const valid = /^(?:[1-9]|10)$/.test(value);
    return { title, x: 96 + i*204, y: valid ? 194-13*Number(value) : 194, value: valid ? value : "–" };
  });
  const firstResult = tiles[0];
  const edited = state.submitted && favoriteAnime.some(({ id }) => state.submitted[id] !== state.draft[id]);

  function capturePrints() {
    if (!state.submitted || paused || !active || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    beforeMove.current = new Map(Array.from(prints.current.children, (print) => [
      print.dataset.print, print.getBoundingClientRect(),
    ]));
  }

  useLayoutEffect(() => {
    const prior = lastOrder.current;
    const list = prints.current;
    lastOrder.current = preview != null && state.submitted ? {
      rating: state.submitted.signal,
      order: new Map(Array.from(list.children, tile => [tile.dataset.print, {left: tile.offsetLeft, top: tile.offsetTop}])),
    } : null;
    const sample = prior && lastOrder.current && prior.rating !== lastOrder.current.rating;
    const before = sample ? prior.order : beforeMove.current;
    beforeMove.current = null;
    if (!before || paused || !active) return;

    const moves = Array.from(prints.current.children, (print) => {
      const from = before.get(print.dataset.print);
      const to = sample ? lastOrder.current.order.get(print.dataset.print) : print.getBoundingClientRect();
      return [print, from.left - to.left, from.top - to.top];
    }).filter(([, x, y]) => x || y);
    const animations = moves.map(([print, x, y]) => print.animate(
      [{ transform: `translate(${x}px, ${y}px)` }, { transform: `translate(${x*.46}px, ${y*.46 + Math.sign(x)*18}px) scale(.92) rotate(${Math.sign(x || y)*4}deg)` }, { transform: "translate(0, 0)" }],
      { duration: 570, easing: "cubic-bezier(.25,.72,.18,1)" },
    ));
    return () => animations.forEach((animation) => animation.cancel());
  }, [active, paused, preview, state.sort, state.submitted]);

  function submit(event) {
    event.preventDefault();
    const action = { type: "submit" };
    const nextState = updateAnime(state, action);
    if (nextState.submitted !== state.submitted) capturePrints();
    dispatch(action);
    if (nextState.invalid.length) ratings.current[nextState.invalid[0]]?.focus();
    else revealAnswer(event.currentTarget, ".shelf-anime-actions");
  }

  return (
    <div {...takeover} className="shelf-anime" data-shelf="anime" data-still={paused || !active}
      data-trace={JSON.stringify({
        rating: state.draft.signal, titles: tiles.map(({ title }) => title), edited,
        sort: animeSorts[state.sort],
      })}>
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
          {firstResult && <p className="shelf-anime-first" key={firstResult.id} aria-hidden="true">
            <span>First result</span>
            <strong>{firstResult.title}</strong>
          </p>}
        </div>
        <p className="shelf-anime-status">Only Paper Signal changes the sample order. Try a rating below {paperSignalCutoff}.</p>
      </form>

      <div className="shelf-anime-screen" data-revealed={Boolean(state.submitted)}>
        <div className="shelf-anime-anticipation" data-artifact={!state.submitted || undefined}
          hidden={Boolean(state.submitted)} aria-hidden="true">
          <svg viewBox="0 0 600 300" className="rating-sky">
            {Array.from({length:92}, (_, i) => <circle key={i} cx={(i*17.29)%600} cy={(i*i*23.3)%300} r={.5+i%3*.42} opacity={.2+i%6*.1} fill="white"/>)}
            <polyline points={nodes.map(n => [n.x,n.y].join(",")).join(" ")} stroke="#edbc85" fill="none" pathLength="1"/>
            {nodes.map(({title,x,y,value}) => <g key={title} transform={`translate(${x} ${y})`}>
              <ellipse rx="68" ry="24" transform="rotate(-25)" stroke="currentColor" opacity=".65" fill="none"/>
              <circle r="39" fill="currentColor" opacity=".1"/>
              <circle r="31" fill="currentColor"/>
              <text y="10" fontSize="30" fill="#151025">{value}</text>
              <text y="64" fontSize="22" fill="#fff0dc">{title}</text>
            </g>)}
          </svg>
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

Anime.propTypes = { preview: PropTypes.number, active: PropTypes.bool.isRequired, paused: PropTypes.bool.isRequired };
