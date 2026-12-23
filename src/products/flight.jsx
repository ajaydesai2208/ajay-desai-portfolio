import { useId, useState } from "react";
import PropTypes from "prop-types";
import { airlines, airports, destinations, initialFlight, itinerary, origins } from "./route/flight-model.js";
import { useStageMotion } from "./route/use-stage-motion.js";
import "./route/flight.css";
import "./money43.css";
import "./airspace.css";

const options = ["direct", "connecting"];
const passName = { direct: "Direct", connecting: "Connecting" };
const duration = (minutes) => `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
const elapsed = (result) => result.error || `${duration(result.elapsed)} elapsed`;

function Airway({ from, to, stops, valid }) {
  const id = useId();
  const [x, y] = airports[from].point;
  const [a, b] = airports[to].point;
  const dx = a - x;
  const dy = b - y;
  const bend = Math.min(0.35, 68 / (Math.hypot(dx, dy) || 1));
  const cx = (x + a) / 2 + dy * bend;
  const cy = (y + b) / 2 - dx * bend;
  const markers = Array.from({ length: stops }, (_, i) => (i + 1) / (stops + 1));
  const trajectory = stops ? `M${x} ${y}Q${cx} ${cy} ${a} ${b}` : `M${x} ${y}L${a} ${b}`;
  return (
    <svg className="route-flight-map" viewBox="65 -10 438 390" aria-hidden="true">
      <defs>
        <radialGradient id={id} cx=".82" cy=".26" r=".8">
          <stop stopColor="#386585" /><stop offset=".6" stopColor="#152d45" /><stop offset="1" stopColor="#050a14" />
        </radialGradient>
        <radialGradient id={id+"-night"} cx=".9" cy=".23" r=".91">
          <stop stopColor="#cbf5ff" stopOpacity=".25" />
          <stop offset=".56" stopColor="#092036" stopOpacity=".06" />
          <stop offset="1" stopColor="#010613" stopOpacity=".84" />
        </radialGradient>
        <clipPath id={id+"-limb"}><circle cx="284" cy="185" r="191" /></clipPath>
      </defs>
      <circle cx="284" cy="185" r="191" fill={`url(#${id})`} stroke="#93e8ff" strokeOpacity=".5" />
      <g clipPath={`url(#${id}-limb)`}>
        <g className="airspace-grid">
          {[46,95,136,167,185].map(r => <ellipse key={r} cx="284" cy="185" rx={r} ry="191" />)}
          {[-3,-2,-1,0,1,2,3].map(i => <path key={i} d={`M90 ${185+i*44}q194 ${i*20} 388 0`} />)}
        </g>
      <path className="route-flight-land" d="M89 72l48-49 42 7 30-7 55 17 24 30 41 37 14 25 34 11 34-18 61-14 18 18-28 32-22 39-14 43 16 45-29-18-19-39-19-43-28-5-19 25-29 25-16 39-29 18-12 36-20 24-17-21-12-43-20-40-8-32-32-12-18-23 39-17-19-26-23-14-26-38z" />
      <path className="route-flight-land" d="M271 314l9-6 10 10-1 17-10 8-10-10z" />
      <path className="route-flight-contour" d="M134 86l24-24 40-3 19-18 41 10 24 35 29 20 26 33 40 16 35-15 51-15M127 102l30-19 48-1 24-23 23 5 18 33 26 17 32 36 48 20 41-19 54-17M111 116l36-5 27-13 37 5 22-24 24 28 34 20 22 30 63 20 48-18 35-10M113 131l40-2 19-16 40 5 23-22 24 25 26 17 21 32 75 18 40-16M151 152l30-16 38 1 17-18 35 25 25 36 42 13" />
      <path className="route-flight-border" d="M145 180l31-15 27-29 10-22 29-11 27 4 34 22 28 6 27 25 29 2 26-10m-29 35 13 11 14-17 12-8m-222 27 19 11 34-10 20 17 21-6m-79 53 23-9 26 15 20-8" />
        <circle cx="284" cy="185" r="191" fill={`url(#${id}-night)`} />
        <path className="airspace-limb" d="M284 -6 A191 191 0 0 1 475 185" fill="none" stroke="#cff9ff" strokeWidth="4" />
      </g>
      {Object.values(airports).map(({ point, code }, _, list) => {
        if (list.find(({ code: candidate }) => candidate === code).point !== point) return null;
        return <circle className="route-flight-airport" key={code} cx={point[0]} cy={point[1]} r="3" />;
      })}
      {valid && <path className="route-flight-track" pathLength={stops === 0 ? 1 : undefined} data-selected={stops === 0}
        data-artifact={stops === 0 ? "flight" : undefined} d={`M${x} ${y}L${a} ${b}`} />}
      {valid && stops > 0 && <path className="route-flight-track" pathLength="1" data-selected="true"
        data-artifact="flight" d={`M${x} ${y}Q${cx} ${cy} ${a} ${b}`} />}
      {valid && <g key={`${trajectory}:${stops}`} className="airspace-jet" style={{offsetPath: `path("${trajectory}")`}}>
        <path fill="#ffde97" d="M-26 0L0-2V2Z" />
        <path fill="white" d="M12 0Q11-2 3-2L-3-10H-5L-3-2L-8-1L-10-4H-11L-10 0L-11 4H-10L-8 1L-3 2L-5 10H-3L3 2Q11 2 12 0" />
      </g>}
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
      {valid && <circle key={trajectory} className="airspace-arrival" cx={a} cy={b} r="10" />}
      <circle className="route-flight-node" cx={a} cy={b} r="6" />
    </svg>
  );
}

Airway.propTypes = { from: PropTypes.string, to: PropTypes.string, stops: PropTypes.number, valid: PropTypes.bool };

export default function Flight({ active = true, paused = false, preview = null }) {
  const [manual, setState] = useState(initialFlight);
  const state = preview >= 2 ? { ...initialFlight, selected: "connecting" } : manual;
  function takeOver(event) {
    if (preview >= 2 && event.pointerType !== "touch") setState(state);
  }
  const motion = useStageMotion(active, paused);
  const results = Object.fromEntries(options.map((option) => [option, itinerary(state, option)]));
  const selected = results[state.selected];
  const delta = results.connecting.elapsed - results.direct.elapsed;
  const editorId = useId();

  const set = (field, value) => setState((previous) => ({ ...previous, [field]: value }));
  const select = (field) => (event) => set(field, event.target.value);

  return (
    <div className="route-flight" data-passive={preview}
      onPointerDownCapture={takeOver} onFocusCapture={takeOver} onClickCapture={takeOver}
      data-route-stage="flight" data-motion={motion}
      data-trace={JSON.stringify({
        from: airports[state.from].code, to: airports[state.to].code, selected: state.selected,
        stops: state.stops, direct: !results.direct.error && duration(results.direct.elapsed),
        connecting: !results.connecting.error && duration(results.connecting.elapsed),
      })}>
      <div className="route-flight-spread">
        <figure className="route-flight-chart">
          <span className="route-flight-label">Local simulation · India</span>
          <div className="route-flight-codes">
            <span>{airports[state.from].code}</span>
            <span aria-label="to">→</span>
            <span>{airports[state.to].code}</span>
          </div>
          <Airway from={state.from} to={state.to} stops={state.selected === "direct" ? 0 : state.stops} valid={!selected.error} />
          <figcaption>Route sketch · {passName[state.selected]}
            {Number.isFinite(delta) && <span className="airspace-delta" key={delta}>Connections {delta < 0 ? "−" : "+"}{duration(Math.abs(delta))} vs direct</span>}</figcaption>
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

Flight.propTypes = { preview: PropTypes.number, active: PropTypes.bool, paused: PropTypes.bool };
