import { useId, useState } from "react";
import PropTypes from "prop-types";
import FieldStudies from "./FieldStudies";
import { clips, searchClips } from "../flight/feed.js";

import { comparison, evaluateFeedback, feedbackCases, reconcile } from "../flight/studies.js";

const usd = (cents) => `$${(cents / 100).toFixed(2)}`;
const gain = (change) => `${change > 0 ? "+" : ""}${change}%`;

function ComparisonStudy() {
  const [indexed, setIndexed] = useState(false);
  const [a, b] = comparison(indexed);
  const ticks = indexed ? [120, 110, 100, 90] : [140, 115, 90, 65, 40];
  const min = ticks.at(-1);
  const max = ticks[0];
  const y = (value) => 151 - (value - min) * 124 / (max - min);
  const points = (values) => values.map((value, index) => `${53 + index * 63},${y(value)}`).join(" ");
  const format = (value) => indexed ? value.toFixed(1) : usd(value * 100);

  return (
    <>
      <svg className="work-study-plate" viewBox="0 0 408 191" aria-hidden="true" focusable="false">
        {ticks.map((tick) => (
          <g key={tick}>
            <text x="44" y={y(tick) + 4} textAnchor="end">{indexed ? tick : `$${tick}`}</text>
            <path className="work-grid" d={`M53 ${y(tick)}H369`} />
          </g>
        ))}
        <path className="work-outline" d="M53 27V151H369" />
        <polyline className="work-trace-secondary work-dashed" points={points(b.values)} />
        <polyline className="work-trace" pathLength="1" points={points(a.values)} />
        <circle cx="368" cy={y(a.values.at(-1))} r="4" className="work-point" />
        <path className="work-ice-point" d={`M368 ${y(b.values.at(-1)) - 4}l4 4-4 4-4-4Z`} />
        <text x="53" y="175">DAY 1</text><text x="369" y="175" textAnchor="end">DAY 6</text>
      </svg>
      <ul className="work-readout work-compare-readout" aria-live="polite" aria-label={indexed ? "Indexed prices" : "Raw prices"}>
        {[a, b].map(({ label, values, change }) => (
          <li key={label}>
            <span className={`work-key work-key-${label.toLowerCase()}`}>Stock {label}</span>
            <strong>{format(values[0])} <span aria-hidden="true">→</span><span className="work-sr-only"> to </span> {format(values.at(-1))}</strong>
            <span>{gain(change)}</span>
          </li>
        ))}
      </ul>
      <div className="work-instrument-controls">
        <label className="work-check"><input type="checkbox" checked={indexed} onChange={(event) => setIndexed(event.target.checked)} /> Index to 100</label>
      </div>
      <details className="work-instrument-disclosure">
        <summary>Report preview</summary>
        <p>Both stocks use the same six sessions. Returns compare the first and last close.</p>
        <table className="work-data-table">
          <caption>{indexed ? "Synthetic closes indexed to day one" : "Synthetic closing prices"}</caption>
          <thead><tr><th scope="col">Day</th><th scope="col">Stock A</th><th scope="col">Stock B</th></tr></thead>
          <tbody>{a.values.map((value, index) => (
            <tr key={index}><th scope="row">{index + 1}</th><td>{format(value)}</td><td>{format(b.values[index])}</td></tr>
          ))}</tbody>
        </table>
      </details>
    </>
  );
}

function ImportStudy() {
  const [replayed, setReplayed] = useState(false);
  const [mapped, setMapped] = useState(false);
  const { total, subscriptions, transactions, skipped } = reconcile(replayed, mapped);

  return (
    <>
      <svg className="work-study-plate" viewBox="0 0 408 185" aria-hidden="true" focusable="false">
        <path className="work-outline" d="M20 28H141V83H20Z M20 105H141V160H20Z M265 58H388V130H265Z" />
        <path className="work-grid" d="M141 55H168Q187 55 207 94M141 132H168Q187 132 207 94H265" />
        <path className="work-trace" pathLength="1" d="M141 55H168Q187 55 207 94H265" />
        {replayed && <path className="work-trace-secondary" d="M141 132H168Q187 132 207 94" />}
        <path className="work-outline" d="M207 82L219 94L207 106L195 94Z" />
        <circle className="work-point" cx="207" cy="94" r="3" />
        <text x="31" y="50">FIRST IMPORT</text><text x="31" y="71">2 ROWS</text>
        <text x="31" y="127">SECOND IMPORT</text><text x="31" y="148">{replayed ? "1 SKIPPED" : "2 READY"}</text>
        <text x="274" y="86">LEDGER</text><text x="274" y="109">{transactions.length} UNIQUE</text>
      </svg>
      <dl className="work-readout work-ledger-total" aria-live="polite">
        <div><dt>Ledger total</dt><dd>{usd(total)}</dd></div>
        <div><dt>Subscriptions</dt><dd>{usd(subscriptions)}</dd></div>
      </dl>
      <p className="work-instrument-note" role="status">
        {replayed ? `${skipped[0]} skipped. TX-03 added.` : "Two records are ready to replay. One ID is already in the ledger."}
      </p>
      <div className="work-instrument-controls">
        <button type="button" className="work-instrument-button" onClick={() => setReplayed(!replayed)}>{replayed ? "Reset import" : "Replay import"}</button>
        <label className="work-check"><input type="checkbox" checked={mapped} onChange={(event) => setMapped(event.target.checked)} /> Apply budget rule</label>
      </div>
      <details className="work-instrument-disclosure">
        <summary>View ledger</summary>
        <p>Budget rule: map Paper Moon to Subscriptions.</p>
        <ul className="work-ledger">
          {transactions.map(({ id, merchant, cents, budget }) => (
            <li key={id}><div><span>{id}</span> {merchant}<small>{budget}</small></div><strong>{usd(cents)}</strong></li>
          ))}
        </ul>
      </details>
    </>
  );
}

function FeedbackStudy() {
  const [sample, setSample] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const resultsId = useId();
  const current = feedbackCases[sample];
  const evaluation = evaluateFeedback(current);

  return (
    <>
      <svg className="work-study-plate" viewBox="0 0 408 185" aria-hidden="true" focusable="false">
        <path className="work-outline" d="M22 61H145V115H56L42 129V115H22Z M250 20H386V62H250Z M250 71H386V113H250Z M250 122H386V164H250Z" />
        <path className="work-grid" d="M145 91H201V41H250M201 91H250M201 91V143H250" />
        <path className="work-trace" pathLength="1" d={revealed && evaluation[2].match ? "M145 91H201V143H250" : "M145 91H201V143H233"} />
        <path className="work-trace-secondary" d="M201 91V41H250M201 91H250" />
        <circle className="work-point" cx="201" cy="91" r="4" />
        {revealed && !evaluation[2].match && <path className="work-trace-secondary" d="M237 137l11 12m0-12-11 12" />}
        <text x="34" y="95">FEEDBACK</text><text x="261" y="46">SENTIMENT</text>
        <text x="261" y="97">THEMES</text><text x="261" y="148">REQUESTS</text>
      </svg>
      <blockquote className="work-feedback-message">{current.message}</blockquote>
      <div className="work-instrument-controls">
        <label className="work-select">Feedback sample
          <select value={sample} onChange={(event) => {
            setSample(Number(event.target.value));
            setRevealed(false);
          }}>
            {feedbackCases.map(({ title }, index) => <option key={title} value={index}>{title}</option>)}
          </select>
        </label>
        <button type="button" className="work-instrument-button" aria-expanded={revealed} aria-controls={resultsId} onClick={() => setRevealed(!revealed)}>
          {revealed ? "Hide evaluation" : "Reveal evaluation"}
        </button>
      </div>
      <div id={resultsId} className="work-evaluation" aria-live="polite">
        {revealed && <dl>
          {evaluation.map(({ dimension, expected, extracted, match }) => (
            <div key={dimension}>
              <dt>{dimension} <span data-match={match}>{match ? "Match" : "Missed"}</span></dt>
              <dd>Expected <strong>{expected}</strong></dd>
              <dd>Extracted <strong>{extracted || "None"}</strong></dd>
            </div>
          ))}
        </dl>}
      </div>
    </>
  );
}


function FeedStudy() {
  const [query, setQuery] = useState("Solar");
  const [title, setTitle] = useState(clips[0].title);
  const [failed, setFailed] = useState(null);
  const found = searchClips(query, title);
  return <>
    <label className="feed-edit">Edit the first title
      <input maxLength={48} value={title} placeholder={clips[0].title} onChange={e => setTitle(e.target.value)} />
    </label>
    <label className="feed-edit">Search titles
      <input type="search" maxLength={48} value={query} onChange={e => setQuery(e.target.value)} />
    </label>
    <p role="status">{found.length ? `${found.length} of 2 posts` : "No titles match. Clear search or reset the example."}</p>
    <div className="clip-list">
      {found.map(clip => <div key={clip.image}>
        {failed === clip.video ? <button onClick={() => setFailed(null)}>Retry clip</button> :
          <video controls playsInline muted preload="none" poster={clip.image} aria-label={`Silent sample · ${clip.title}`}
            width="320" height="180" src={clip.video} onError={() => setFailed(clip.video)} />}
        <div><strong>{clip.title}</strong><p>Prompt · {clip.prompt}</p></div>
      </div>)}
    </div>
    <button className="work-instrument-button" onClick={() => { setQuery("Solar"); setTitle(clips[0].title); setFailed(null); }}>Reset feed</button>
  </>;
}

const studies = { compare: ComparisonStudy, merge: ImportStudy, evaluate: FeedbackStudy, feed: FeedStudy };

export default function Instruments({ illustration }) {
  const Study = studies[illustration];
  return Study ? <Study /> : <FieldStudies illustration={illustration} />;
}
Instruments.propTypes = { illustration: PropTypes.string.isRequired };
