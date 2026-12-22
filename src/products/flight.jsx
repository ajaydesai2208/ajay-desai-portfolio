import { useId, useState } from "react";
import PropTypes from "prop-types";
import { airlines, airports, destinations, initialFlight, itinerary, origins } from "./route/flight-model.js";
import { useStageMotion } from "./route/use-stage-motion.js";
import "./route/flight.css";
import "./money43.css";

const options = ["direct", "connecting"];
const passName = { direct: "Direct", connecting: "Connecting" };
const duration = (minutes) => `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
const elapsed = (result) => result.error || `${duration(result.elapsed)} elapsed`;

function Airway({ from, to, stops, valid }) {
  const [x, y] = airports[from].point;
  const [a, b] = airports[to].point;
  const dx = a - x;
  const dy = b - y;
  const bend = Math.min(0.35, 68 / (Math.hypot(dx, dy) || 1));
  const cx = (x + a) / 2 + dy * bend;
  const cy = (y + b) / 2 - dx * bend;
  const markers = Array.from({ length: stops }, (_, i) => (i + 1) / (stops + 1));
  return (
    <svg className="route-flight-map" viewBox="80 22 408 326" aria-hidden="true">
      <g className="route-flight-grid">
        {[100, 148, 196, 244, 292, 340, 388, 436, 484].map((line) => <path key={line} d={`M${line} 22v326`} />)}
        {[44, 92, 140, 188, 236, 284, 332].map((line) => <path key={line} d={`M80 ${line}h408`} />)}
      </g>
      <path className="route-flight-land" d="M89 72l48-49 42 7 30-7 55 17 24 30 41 37 14 25 34 11 34-18 61-14 18 18-28 32-22 39-14 43 16 45-29-18-19-39-19-43-28-5-19 25-29 25-16 39-29 18-12 36-20 24-17-21-12-43-20-40-8-32-32-12-18-23 39-17-19-26-23-14-26-38z" />
      <path className="route-flight-land" d="M271 314l9-6 10 10-1 17-10 8-10-10z" />
      <path className="route-flight-contour" d="M134 86l24-24 40-3 19-18 41 10 24 35 29 20 26 33 40 16 35-15 51-15M127 102l30-19 48-1 24-23 23 5 18 33 26 17 32 36 48 20 41-19 54-17M111 116l36-5 27-13 37 5 22-24 24 28 34 20 22 30 63 20 48-18 35-10M113 131l40-2 19-16 40 5 23-22 24 25 26 17 21 32 75 18 40-16M151 152l30-16 38 1 17-18 35 25 25 36 42 13" />
      <path className="route-flight-border" d="M145 180l31-15 27-29 10-22 29-11 27 4 34 22 28 6 27 25 29 2 26-10m-29 35 13 11 14-17 12-8m-222 27 19 11 34-10 20 17 21-6m-79 53 23-9 26 15 20-8" />
      <g className="route-flight-compass" transform="translate(109 56)">
        <path d="M0-19V19M-19 0H19M0-15l4 12-4-2-4 2z" />
      </g>
      {Object.values(airports).map(({ point, code }, _, list) => {
        if (list.find(({ code: candidate }) => candidate === code).point !== point) return null;
        return <circle className="route-flight-airport" key={code} cx={point[0]} cy={point[1]} r="3" />;
      })}
      {valid && <path className="route-flight-track" pathLength={stops === 0 ? 1 : undefined} data-selected={stops === 0}
        data-artifact={stops === 0 ? "flight" : undefined} d={`M${x} ${y}L${a} ${b}`} />}
      {valid && stops > 0 && <path className="route-flight-track" pathLength="1" data-selected="true"
        data-artifact="flight" d={`M${x} ${y}Q${cx} ${cy} ${a} ${b}`} />}
      {valid && markers.map((t, index) => {
        const u = 1 - t;
        const centerX = u * u * x + 2 * u * t * cx + t * t * a;
        const centerY = u * u * y + 2 * u * t * cy + t * t * b;
        return (
          <g className="money43-flight-stop" key={t} transform={`translate(${centerX} ${centerY})`}>
            <circle className="route-flight-node" r="8.5" />
            <text textAnchor="middle" dominantBaseline="central">{index + 1}</text>
          </g>
        );
      })}
      <circle className="route-flight-node" cx={x} cy={y} r="6" />
      <circle className="route-flight-node" cx={a} cy={b} r="6" />
    </svg>
  );
}

Airway.propTypes = { from: PropTypes.string, to: PropTypes.string, stops: PropTypes.number, valid: PropTypes.bool };

export default function Flight({ active = true, paused = false }) {
  const [state, setState] = useState(initialFlight);
  const motion = useStageMotion(active, paused);
  const results = Object.fromEntries(options.map((option) => [option, itinerary(state, option)]));
  const selected = results[state.selected];
  const editorId = useId();

  const set = (field, value) => setState((previous) => ({ ...previous, [field]: value }));
  const select = (field) => (event) => set(field, event.target.value);

  return (
    <div className="route-flight" data-route-stage="flight" data-motion={motion}>
      <div className="route-flight-spread">
        <figure className="route-flight-chart">
          <span className="route-flight-label">Local simulation · India</span>
          <div className="route-flight-codes">
            <span>{airports[state.from].code}</span>
            <span aria-label="to">→</span>
            <span>{airports[state.to].code}</span>
          </div>
          <Airway from={state.from} to={state.to} stops={state.selected === "direct" ? 0 : state.stops} valid={!selected.error} />
          <figcaption>Route sketch · {passName[state.selected]}</figcaption>
        </figure>
        <div className="route-flight-passes" role="group" aria-label="Compare itineraries">
          {options.map((option) => {
            const result = results[option];
            const stops = option === "direct" ? 0 : state.stops;
            return (
              <button key={option} type="button" className="route-flight-pass" data-pass={option}
                aria-pressed={state.selected === option} onClick={() => set("selected", option)}>
                <span className="route-flight-pass-body">
                  <span className="route-flight-pass-label">{passName[option]} <span>{stops} {stops === 1 ? "stop" : "stops"}</span></span>
                  <strong>{result.error ? "Check times or route" : duration(result.elapsed)}</strong>
                  <span>{state.departure.slice(11) || "—"} → {state[option].slice(11) || "—"}</span>
                  {state[option] && state.departure && state[option].slice(0, 10) !== state.departure.slice(0, 10) && (
                    <span>Arrives {state[option].slice(0, 10)}</span>
                  )}
                </span>
                <span className="route-flight-stub">
                  <span>{airports[state.from].code}</span><span>{airports[state.to].code}</span>
                  <span className="route-flight-barcode" aria-hidden="true" />
                </span>
              </button>
            );
          })}
          <p className="route-flight-result" data-artifact={selected.error ? "flight" : undefined} role="status">
            {selected.error || `${passName[state.selected]} · ${elapsed(selected)}`}
          </p>
        </div>
      </div>
      <div className="route-flight-editor">
        <label>Origin<select value={state.from} onChange={select("from")}>{origins.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>Destination<select value={state.to} onChange={select("to")}>{destinations.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>Airline<select value={state.airline} onChange={select("airline")}>{airlines.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>Connecting stops<select value={state.stops} onChange={(event) => set("stops", Number(event.target.value))}>
          {[1, 2, 3, 4].map((value) => <option key={value}>{value}</option>)}
        </select></label>
        <div className="route-flight-time">
          <label>Departure · IST<input type="datetime-local" value={state.departure} onChange={select("departure")}
            aria-describedby={`${editorId}-departure`} /></label>
          <p className="route-flight-time-result" id={`${editorId}-departure`}>
            {passName[state.selected]} · {elapsed(selected)}
          </p>
        </div>
        {options.map((option) => (
          <div className="route-flight-time" key={option}>
            <label>{passName[option]} arrival · IST<input type="datetime-local" value={state[option]} onChange={select(option)}
              aria-describedby={`${editorId}-${option}`} /></label>
            <p className="route-flight-time-result" id={`${editorId}-${option}`}>{elapsed(results[option])}</p>
          </div>
        ))}
      </div>
      <details className="route-flight-details">
        <summary>Model inputs</summary>
        <p>The Flask app subtracts clock hours and clock minutes separately. An overnight trip can have a 22-hour clock difference.</p>
        {state.to === "New Delhi" && <p>The form sends “New Delhi.” The estimator expects “New_Delhi,” so all destination flags are zero.</p>}
        {state.airline === "Air Asia" && <p>Air Asia is the baseline. All airline flags are zero.</p>}
        {selected.features && <dl>{selected.features.map(([name, value]) => (
          <div key={name}><dt>{name}</dt><dd>{value}</dd></div>
        ))}</dl>}
      </details>
    </div>
  );
}

Flight.propTypes = { active: PropTypes.bool, paused: PropTypes.bool };
