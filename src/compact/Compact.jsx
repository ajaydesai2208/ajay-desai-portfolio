import PropTypes from "prop-types";
import { useReducer, useRef, useState } from "react";
import {
  animeOrder, chatStart, chatStep, checkFilename, departures, fileSamples,
  fileTypes, flightInputs, monthlyRevenue, recipeSample, revenueFit,
} from "./fixtures.js";
import "./compact.css";

function Instrument({ name, visual, children }) {
  return (
    <div className="compact" data-instrument={name}>
      <div className="compact-visual">{visual}</div>
      <div className="compact-console">{children}</div>
    </div>
  );
}

Instrument.propTypes = {
  name: PropTypes.string.isRequired,
  visual: PropTypes.node.isRequired,
  children: PropTypes.node.isRequired,
};

function Diagram({ children }) {
  return <svg className="compact-diagram" viewBox="0 0 480 180" aria-hidden="true">{children}</svg>;
}

Diagram.propTypes = { children: PropTypes.node.isRequired };

function Outcome({ children }) {
  return <p className="compact-outcome" role="status" aria-atomic="true">{children}</p>;
}

Outcome.propTypes = { children: PropTypes.node.isRequired };

function Fridge() {
  const [vegan, setVegan] = useState(false);
  const sample = recipeSample(vegan);

  return (
    <Instrument name="fridge" visual={
      <Diagram>
        <g className="compact-quiet">
          <path d="M98 28l19 60-29 63" />
        </g>
        <g className="compact-trace">
          <path d="M98 28Q154 28 196 55T370 50" />
          <path d="M117 88Q173 88 196 55" />
        </g>
        <g className="compact-trace compact-periwinkle" data-branch={vegan ? "excluded" : "included"}>
          <path d="M117 88Q173 88 209 125T370 128" />
          <path d="M88 151Q157 155 209 125" />
        </g>
        <g className="compact-ice-dot">
          {sample.ingredients.map(({ name, point: [x, y] }, index) => (
            <g key={name}>
              <circle cx={x} cy={y} r="6" />
              <text x={x - 30} y={y + 7} textAnchor="middle">{index + 1}</text>
            </g>
          ))}
        </g>
        <circle className="compact-signal-dot" cx="385" cy="50" r="10" />
        <circle className="compact-ice-dot" cx="385" cy="128" r="10" data-branch={vegan ? "excluded" : "included"} />
        <path className="compact-exclusion" opacity={vegan ? 1 : 0} d="M378 121l14 14m0-14-14 14" />
        <text x="401" y="57">Bowl</text>
        <text x="401" y="135" className="compact-small-label">Gratin</text>
      </Diagram>
    }>
      <p className="compact-note">Prewritten recipe samples</p>
      <ol className="compact-pantry" aria-label="Ingredients in expiry order">
        {sample.ingredients.map(({ name, expiry }) => (
          <li key={name}>{name} <span>{expiry ? <time dateTime={expiry}>{expiry.slice(-2)} Jan</time> : "No expiry"}</span></li>
        ))}
      </ol>
      <div className="compact-actions">
        <button type="button" aria-pressed={vegan} onClick={() => setVegan((value) => !value)}>Vegan filter</button>
      </div>
      <Outcome>
        <strong>{sample.recipes.join(" and ")}</strong>
        {vegan && <span>Spinach Gratin is excluded because it contains cheese.</span>}
      </Outcome>
    </Instrument>
  );
}

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const monthX = (index) => 51 + index * 17.6;
const valueY = (value) => 146 - (value - 14800) * 0.036;

function ChartLine({ start, end, from, to, forecast = false }) {
  const run = monthX(to) - monthX(from);
  const rise = valueY(end) - valueY(start);
  const angle = Math.atan2(rise, run) * 180 / Math.PI;
  return (
    <g transform={`translate(${monthX(from)} 0)`}>
      <g className="compact-chart-moving" style={{ transform: `translateY(${valueY(start)}px) rotate(${angle}deg)` }}>
        <line
          className={forecast ? "compact-chart-projection" : "compact-chart-fit"}
          x2={Math.hypot(run, rise)}
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </g>
  );
}

ChartLine.propTypes = {
  start: PropTypes.number.isRequired,
  end: PropTypes.number.isRequired,
  from: PropTypes.number.isRequired,
  to: PropTypes.number.isRequired,
  forecast: PropTypes.bool,
};

function Findash() {
  const [forecast, setForecast] = useState(false);
  const [lift, setLift] = useState(false);
  const observed = monthlyRevenue(lift);
  const { fitted, projected, slope } = revenueFit(observed);

  return (
    <Instrument name="revenue" visual={
      <Diagram>
        {[15000, 16000, 17000, 18000].map((value) => (
          <g key={value} transform={`translate(0 ${valueY(value)})`}>
            <path className="compact-quiet" d="M50 0h411" />
            <text x="42" y="5" textAnchor="end" className="compact-scale">${value / 1000}k</text>
          </g>
        ))}
        <path className="compact-quiet compact-dashed" d="M253 19v131" />
        <ChartLine start={fitted[0]} end={fitted[11]} from={0} to={11} />
        <g className="compact-forecast" data-show={forecast}>
          <ChartLine start={fitted[11]} end={projected[11]} from={11} to={23} forecast />
          <g transform={`translate(${monthX(12)} 0)`}>
            <circle r="6" className="compact-chart-predicted compact-chart-moving" style={{ transform: `translateY(${valueY(projected[0])}px)` }} />
          </g>
        </g>
        {observed.map((value, index) => (
          <g key={index} transform={`translate(${monthX(index)} 0)`}>
            <circle r={index === 11 ? 6 : 3.5} className="compact-chart-point compact-chart-moving"
              style={{ transform: `translateY(${valueY(value)}px)` }} />
          </g>
        ))}
        <text x="51" y="173">Recorded year</text>
        <text x="266" y="173">Next year</text>
      </Diagram>
    }>
      <p className="compact-legend"><span>Observed</span><span>Linear fit</span>{forecast && <span>Forecast</span>}</p>
      <div className="compact-actions">
        <button type="button" aria-pressed={forecast} onClick={() => setForecast((value) => !value)}>Next-year forecast</button>
        <button type="button" aria-pressed={lift} onClick={() => setLift((value) => !value)}>Add $780 to December</button>
      </div>
      <Outcome>
        <strong>{forecast ? `${dollars.format(projected[0])} projected for next January` : `${dollars.format(slope)} per month on the fitted line`}</strong>
        <span>{dollars.format(observed[11])} observed in December.</span>
      </Outcome>
    </Instrument>
  );
}

const route = {
  direct: "M63 126Q236 -25 414 102",
  connecting: "M63 126Q144 10 235 43Q337 -10 414 102",
};

function Flight() {
  const [stops, setStops] = useState(0);
  const [departure, setDeparture] = useState(departures[0]);
  const arrival = "13:05";
  const { hourDifference, minuteDifference } = flightInputs(stops, departure, arrival);
  const mode = stops ? "connecting" : "direct";

  return (
    <Instrument name="flight" visual={
      <Diagram>
        <g className="compact-globe">
          <circle cx="239" cy="114" r="64" />
          <ellipse cx="239" cy="114" rx="29" ry="64" />
          <ellipse cx="239" cy="114" rx="64" ry="26" />
          <path d="M175 114h128M239 50v128" />
        </g>
        <g className="compact-quiet compact-dashed">
          <path d={route.direct} />
          <path d={route.connecting} />
        </g>
        <g className="compact-trace">
          {Object.entries(route).map(([key, path]) => (
            <path key={key} className="compact-flight-draw" d={path} pathLength="1" data-live={mode === key} />
          ))}
        </g>
        <circle className="compact-ice-dot" cx="63" cy="126" r="6" />
        <circle className="compact-signal-dot" cx="414" cy="102" r="6" />
        <g className="compact-connection" data-show={stops === 1}>
          <circle className="compact-signal-dot" cx="235" cy="43" r="6" />
          <text x="235" y="18" textAnchor="middle" className="compact-small-label">Connection</text>
        </g>
        <text x="63" y="153" textAnchor="middle">{departure}</text>
        <text x="414" y="129" textAnchor="middle">{arrival}</text>
      </Diagram>
    }>
      <div className="compact-actions">
        <button type="button" aria-pressed={stops === 1} onClick={() => setStops((value) => 1 - value)}>Add a stop</button>
        <label className="compact-select">Depart
          <span className="compact-select-field">
            <select value={departure} onChange={(event) => setDeparture(event.target.value)}>
              {departures.map((time) => <option key={time}>{time}</option>)}
            </select>
          </span>
        </label>
      </div>
      <div className="compact-outcome" role="status" aria-atomic="true">
        <strong>{stops === 1 ? "Connecting · 1 stop" : "Direct · 0 stops"}</strong>
        <span>Departs {departure} · Arrives {arrival}</span>
        <dl className="compact-readings">
          <div><dt>Hour difference</dt><dd>{hourDifference} h</dd></div>
          <div><dt>Minute difference</dt><dd>{minuteDifference} m</dd></div>
        </dl>
      </div>
      <p className="compact-note">Independent clock fields used as model inputs.</p>
    </Instrument>
  );
}

function FileGate() {
  const [name, setName] = useState(null);
  const firstSample = useRef(null);
  const result = name && checkFilename(name);
  const lane = result ? result.accepted ? "accepted" : "rejected" : "ready";

  return (
    <Instrument name="gate" visual={
      <Diagram>
        <path className="compact-quiet" d="M53 90h179q28 0 50-21l22-20h112M232 90q28 0 50 21l22 20h112" />
        <path className="compact-quiet compact-gate-outline" d="M217 65v-14h46v14m-46 50v14h46v-14M211 71v38m58-38v38" />
        <path className="compact-trace compact-gate-lane" data-live={lane === "accepted"} d="M53 90h179q28 0 50-21l22-20h112" />
        <path className="compact-exclusion compact-gate-lane" data-live={lane === "rejected"} d="M53 90h179q28 0 50 21l22 20h112" />
        <text x="225" y="156" textAnchor="middle">Filename check</text>
        <text x="422" y="26" textAnchor="end">Accept</text>
        <text x="422" y="158" textAnchor="end">Reject</text>
        <g className="compact-file-token" key={lane} data-lane={lane}>
          <path d="M-10-13h12l8 8v18h-20zM2-13v8h8M-5 2h10m-10 5h8" />
        </g>
      </Diagram>
    }>
      <div className="compact-actions" aria-label="Sample filenames" role="group">
        {fileSamples.map((filename, index) => (
          <button key={filename} ref={index === 0 ? firstSample : null} type="button" aria-pressed={filename === name} onClick={() => setName(filename)}>{filename}</button>
        ))}
        {name && <button type="button" onClick={() => { firstSample.current.focus(); setName(null); }}>Clear</button>}
      </div>
      <Outcome>
        <strong>{result ? `${name} ${result.accepted ? "accepted" : "rejected"}` : "Choose a sample filename"}</strong>
        {result && <span>{result.accepted
          ? `The lowercased extension .${result.extension} matches a configured entry.`
          : `No configured entry contains .${result.extension}.`}</span>}
      </Outcome>
      <p className="compact-note">Configured extensions · {fileTypes.join(", ")}</p>
    </Instrument>
  );
}

function Chat() {
  const [{ connected, turn }, step] = useReducer(chatStep, chatStart);

  return (
    <Instrument name="chat" visual={
      <Diagram>
        <path className="compact-quiet compact-dashed" d="M84 76h312" />
        <path className="compact-trace compact-chat-link" data-show={connected} d={turn === 2 ? "M396 76H84" : "M84 76h312"} />
        <g className="compact-terminal">
          <rect x="34" y="54" width="50" height="45" rx="3" />
          <path d="M46 68l7 7-7 7m13 0h12" />
          <rect x="396" y="54" width="50" height="45" rx="3" />
          <path d="M408 68l7 7-7 7m13 0h12" />
        </g>
        {!!turn && connected && <g key={turn} className="compact-chat-packet" data-turn={turn}>
          <path d={turn === 1 ? "M-7-6l8 6-8 6 M1-6l8 6-8 6" : "M7-6l-8 6 8 6 M-1-6l-8 6 8 6"} />
        </g>}
        <text x="59" y="128" textAnchor="middle">Client</text>
        <text x="421" y="128" textAnchor="middle">Server</text>
      </Diagram>
    }>
      <div className="compact-actions">
        <button type="button" onClick={() => step(connected ? "disconnect" : "connect")}>{connected ? "Disconnect" : "Connect"}</button>
        <button type="button" aria-disabled={!connected || turn === 2} onClick={() => step("exchange")}>
          {turn === 2 && connected ? "Exchange complete" : connected && turn === 1 ? "Reply “Ready.”" : "Send “Ready?”"}
        </button>
      </div>
      <Outcome>
        <strong>{connected ? "Connected" : "Disconnected"}</strong>
        {turn >= 1 && <span>Server received “Ready?”</span>}
        {turn === 2 && <span>Client received the reply “Ready.”</span>}
      </Outcome>
    </Instrument>
  );
}

const orderLabels = { rank: "Rank", episodes: "Episodes", members: "Members" };

function Anime() {
  const [order, setOrder] = useState("rank");
  const titles = animeOrder(order);

  return (
    <Instrument name="anime" visual={
      <ol className="compact-watchlist" aria-label="Fictional recommendations">
        {titles.map(({ id, star, title, episodes, members }, index) => (
          <li key={id} data-title={id} style={{ "--compact-slot": index }}>
            <span className="compact-rank" aria-hidden="true">{index + 1}</span>
            <span className="compact-star" aria-hidden="true">{star}</span>
            <strong>{title}</strong>
            <span className="compact-count">{order === "members" ? `${members} members` : `${episodes} eps`}</span>
          </li>
        ))}
      </ol>
    }>
      <div className="compact-actions" aria-label="Sort recommendations" role="group">
        {Object.entries(orderLabels).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={key === order} onClick={() => setOrder(key)}>{label}</button>
        ))}
      </div>
      <Outcome>
        <strong>{order === "rank" ? "Original recommendation rank" : `Sorted by ${order}`}</strong>
        <span>{titles[0].title} is first of {titles.length}.</span>
      </Outcome>
    </Instrument>
  );
}

const stories = { 3: Fridge, 2: Findash, 11: Flight, 6: FileGate, 12: Chat, 7: Anime };

export default function Compact({ id }) {
  const Story = typeof id === "number" && stories[id];
  return Story ? <Story /> : null;
}

Compact.propTypes = { id: PropTypes.oneOf([3, 2, 11, 6, 12, 7]).isRequired };
