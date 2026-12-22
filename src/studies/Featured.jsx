import { useEffect, useId, useLayoutEffect, useReducer, useRef, useState } from "react";
import PropTypes from "prop-types";
import { comparison } from "../flight/studies.js";
import { clips } from "../flight/feed.js";
import {
  compareExtraction, initialLink, legalEvidence, positionSize, retryDelays,
  riskProfiles, searchTitles, spending, updateLink,
} from "./featured-model.js";
import solarFrames from "./Solar.jpg";
import valleyFrames from "./Valley.jpg";
import "./featured.css";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const dollars = (value) => currency.format(value).replace(/\.00$/, "");

function Finsight() {
  const [mode, setMode] = useState("ready");
  const [syncs, setSyncs] = useState(0);
  const id = useId();
  const { total, totals, skipped } = spending(mode);
  const status = {
    ready: "$46 recorded. The next batch contains TX-01 again and a new $8 purchase.",
    category: `${skipped[0]} was skipped. Both Paper Moon purchases land in Shopping in this preview.`,
    merchant: "Paper Moon’s merchant rule wins. Both purchases move to Books in this preview.",
    hypothetical: "If the duplicate counted, Shopping would rise to $32 and total spending to $66.",
  };

  return <>
    <figure className="fs-figure fs-orbit" data-mode={mode}>
      <svg viewBox="0 0 640 310" aria-hidden="true">
        <defs>
          <radialGradient id={id + "disk"} cx="33%" cy="23%" r="77%">
            <stop stopColor="#173161" /><stop offset=".57" stopColor="#09132e" /><stop offset="1" stopColor="#02040d" />
          </radialGradient>
          <linearGradient id={id + "limb"} x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#c4ecff" /><stop offset=".32" stopColor="#75b3e9" /><stop offset=".76" stopColor="#132f57" /><stop offset="1" stopColor="#091123" />
          </linearGradient>
        </defs>
        <g className="fs-orbits">
          <ellipse cx="320" cy="171" rx="254" ry="62" transform="rotate(-17 320 171)" />
          <ellipse cx="320" cy="171" rx="212" ry="53" transform="rotate(-17 320 171)" />
          <ellipse cx="320" cy="171" rx="178" ry="44" transform="rotate(-17 320 171)" />
        </g>
        <circle className="fs-limb-haze" cx="320" cy="151" r="98" />
        <circle cx="320" cy="151" r="96" fill={`url(#${id}disk)`} stroke={`url(#${id}limb)`} strokeWidth="1.5" />
        <path className="fs-trail fs-trail-duplicate" d="M43 168 Q121 65 201 126" />
        <path className="fs-trail fs-trail-new" d="M44 223 C142 263 345 270 539 178" />
        <path className="fs-trail fs-trail-books" d="M539 178 Q572 103 454 61" />
        <circle className="fs-match" cx="201" cy="126" r="7" />
        <text className="fs-svg-label" x="179" y="108">TX-01</text>
        <circle className="fs-orbit-dot fs-paper-old" cx="0" cy="0" r="4" />
        {mode !== "ready" && <circle className="fs-orbit-dot fs-paper-new" cx="0" cy="0" r="5" />}
        {syncs > 0 && <g key={syncs}>
          <circle className="fs-orbit-dot fs-incoming-duplicate" cx="0" cy="0" r="5" />
          {syncs === 1 && <circle className="fs-orbit-dot fs-incoming-new" cx="0" cy="0" r="5" />}
        </g>}
        {mode === "ready" && <g className="fs-packets">
          <circle className="fs-orbit-dot fs-static-duplicate" cx="43" cy="168" r="5" />
          <circle className="fs-orbit-dot" cx="44" cy="223" r="5" />
          <text className="fs-svg-label" x="31" y="190">+$12</text>
          <text className="fs-svg-label" x="31" y="245">+$8</text>
        </g>}
      </svg>
      <div className="fs-orbit-value"><span>{mode === "hypothetical" ? "If counted twice" : "Total spending"}</span><strong>{dollars(total)}</strong></div>
    </figure>
    <dl className="fs-readout" aria-label="Spending by category">
      {Object.entries(totals).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{dollars(value)}</dd></div>)}
    </dl>
    <div className="fs-actions">
      <button type="button" className="fs-primary" onClick={() => {
        setMode("category");
        setSyncs((count) => count + 1);
      }}>{mode === "ready" ? "Sync sample transactions" : "Sync same batch"}</button>
      {mode !== "ready" && <>
        <button type="button" aria-pressed={mode === "category"} onClick={() => setMode("category")}>Category rule</button>
        <button type="button" aria-pressed={mode === "merchant"} onClick={() => setMode("merchant")}>Merchant rule</button>
        <button type="button" aria-pressed={mode === "hypothetical"} onClick={() => setMode("hypothetical")}>Count duplicate (hypothetical)</button>
      </>}
    </div>
    <p className="fs-status" role="status">{status[mode]}{syncs > 1 && mode === "category" ? " Resync leaves the total at $54." : ""}</p>
  </>;
}

function FinQuant() {
  const [indexed, setIndexed] = useState(true);
  const [mode, setMode] = useState("summary");
  const [profile, setProfile] = useState("Balanced");
  const [equity, setEquity] = useState(10000);
  const [stop, setStop] = useState(5);
  const series = comparison(indexed);
  const lower = indexed ? 90 : 40;
  const upper = indexed ? 120 : 135;
  const y = (value) => 158 - (value - lower) * 112 / (upper - lower);
  const x = (index) => 92 + index * 91;
  const size = positionSize(equity, 100, stop, profile, mode);

  return <>
    <figure className="fs-figure fs-chart" aria-label="Two fictional stock price tracks across six sessions">
      <svg viewBox="0 0 620 205" aria-hidden="true">
        {[46, 83, 121, 158].map((value) => <path key={value} className="fs-chart-grid" d={`M92 ${value}H547`} />)}
        <path className="fs-chart-reference" d={`M92 37V166 M92 ${y(100)}H547`} />
        <text className="fs-svg-label" x="22" y={y(100) + 5}>{indexed ? "100" : "$100"}</text>
        <text className="fs-svg-label" x="92" y="185">Day 1</text>
        <text className="fs-svg-label" x="501" y="185">Day 6</text>
        {series.map(({ label, values }) => <g key={label} className={`fs-track fs-track-${label}`}>
          {values.slice(1).map((value, index) => {
            const rise = y(value) - y(values[index]);
            return <rect className="fs-track-line" key={index} x="0" y="-1" height="2" width={Math.hypot(91, rise)}
              style={{ transform: `translate(${x(index)}px, ${y(values[index])}px) rotate(${Math.atan2(rise, 91)}rad)` }} />;
          })}
          {values.map((value, index) => <circle className="fs-track-point" key={index} cx="0" cy="0" r={index === 5 ? 4 : 2.5}
            style={{ transform: `translate(${x(index)}px, ${y(value)}px)` }} />)}
          <text className="fs-track-id" x="567" y="0" style={{ transform: `translateY(${y(values.at(-1)) + 5}px)` }}>{label}</text>
        </g>)}
      </svg>
      <figcaption>Fictional closes · {indexed ? "Both tracks start at 100." : "Dollar closes share one scale."}</figcaption>
    </figure>
    <div className="fs-actions" role="group" aria-label="Chart scale">
      <button type="button" aria-pressed={indexed} onClick={() => setIndexed(true)}>Rebase to 100</button>
      <button type="button" aria-pressed={!indexed} onClick={() => setIndexed(false)}>Show dollar closes</button>
    </div>
    <dl className="fs-readout" aria-live="polite">
      {series.map(({ label, values, change }) => <div key={label}>
        <dt>Stock {label}</dt>
        <dd>{indexed ? values[0] : dollars(values[0])} → {indexed ? values.at(-1) : dollars(values.at(-1))} <small>+{change}%</small></dd>
      </div>)}
    </dl>
    <div className="fs-envelope">
      <h4>Risk envelope</h4>
      <p>Fictional $100 entry. Change the stop distance to see how many whole shares fit.</p>
      <div className="fs-actions" role="group" aria-label="Sizing method">
        <button type="button" aria-pressed={mode === "summary"} onClick={() => setMode("summary")}>Sizing summary</button>
        <button type="button" aria-pressed={mode === "plan"} onClick={() => setMode("plan")}>Trade plan sizing</button>
      </div>
      <div className="fs-inputs">
        <label>Risk profile<select value={profile} onChange={(event) => setProfile(event.target.value)}>
          {Object.entries(riskProfiles).map(([key, value]) => <option key={key} value={key}>{key} · {value * 100}%</option>)}
        </select></label>
        <label>Sample equity<select value={equity} onChange={(event) => setEquity(Number(event.target.value))}>
          <option value="10000">$10,000</option><option value="500">$500</option><option value="0">Unavailable</option>
        </select></label>
      </div>
      <label className="fs-slider">Stop distance <strong>{stop}%</strong>
        <input type="range" min="1" max="20" step="1" value={stop} onChange={(event) => setStop(Number(event.target.value))} />
      </label>
      <div className="fs-gauge" aria-hidden="true" style={{ "--exposure": size ? Math.min(1, size.exposure / size.budget) : 0 }}><i /></div>
      <p className="fs-status" role="status">{size
        ? `${size.shares} ${size.shares === 1 ? "share" : "shares"} · ${dollars(size.distance)} per share at a ${size.percent}% stop · ${dollars(size.exposure)} at the stop on a ${dollars(size.budget)} risk budget.${size.exposure > size.budget ? " The one-share minimum exceeds this budget." : ""}`
        : "Sizing unavailable without positive sample equity."}</p>
    </div>
  </>;
}

const linkLabels = { offline: "Link down", lost: "Drop ACK", online: "Link restored" };

function Lapchat() {
  const [state, dispatch] = useReducer(updateLink, initialLink);
  const { phase, link, message, retries, received, broadcasts } = state;
  const open = link !== "offline";
  const statuses = {
    ready: "Ready to send. Choose what happens to the link.",
    pending: received ? "One receiver row, but the sender is still waiting for an acknowledgment." : "The sender saved the message. The link is down, so the receiver is still waiting.",
    delivered: received > 1 ? "The same message replaced the receiver row. A fresh acknowledgment confirmed delivery." : "The receiver wrote one row. The acknowledgment confirmed delivery.",
    failed: "No acknowledgment after six retries. The sender marks this message failed.",
  };

  return <>
    <figure className="fs-figure fs-lap" data-open={open} data-phase={phase}>
      <svg viewBox="0 0 620 232" aria-hidden="true">
        <path className="fs-satellite-orbit" d="M45 132 Q114 20 223 101 M389 134 Q486 211 577 101" />
        <path className="fs-link-arc" d="M150 121 Q310 -17 470 121" />
        <path className="fs-ack-arc" d="M470 121 Q310 247 150 121" />
        <path className="fs-link-break" d="M302 48l16 16m0-16l-16 16" />
        {[150, 470].map((point) => <g className="fs-satellite" key={point} transform={`translate(${point} 121)`}>
          <circle r="39" className="fs-satellite-field" />
          <path d="M-13-11h26v22h-26zm-27 4h22v14h-22zm58 0h22v14H18M-18 0h5m26 0h5m-7-11 8-9m-1 0h5" />
          <path d="M-33-7V7m7-14V7m51-14V7m7-14V7" />
        </g>)}
        {broadcasts > 0 && <g key={broadcasts}>
          <circle className="fs-lap-message" cx="0" cy="0" r="5" />
          {phase === "delivered" && <circle className="fs-lap-ack" cx="0" cy="0" r="4" />}
        </g>}
        <text className="fs-svg-label" x="150" y="198" textAnchor="middle">Sender</text>
        <text className="fs-svg-label" x="470" y="198" textAnchor="middle">Receiver</text>
      </svg>
      <figcaption>{message ? `Message M${message} · ${received ? "1 receiver row" : "Receiver inbox empty"}` : "Message path and acknowledgment path"}</figcaption>
    </figure>
    <div className="fs-actions" role="group" aria-label="Link condition">
      {Object.entries(linkLabels).map(([value, label]) => <button type="button" key={value} aria-pressed={link === value}
        onClick={() => dispatch({ type: "link", value })}>{label}</button>)}
    </div>
    <div className="fs-actions">
      <button type="button" className="fs-primary" onClick={() => dispatch({ type: phase === "pending" ? "advance" : "send" })}>
        {phase === "ready" ? "Send message" : phase === "pending"
          ? retries === 6 ? "Advance to failure check" : "Advance to next retry"
          : "Send a new message"}
      </button>
    </div>
    <div className="fs-retry-clock" aria-label="Nominal retry wait intervals">
      {retryDelays.map((seconds, index) => <span key={index} className={phase === "pending" && index === retries ? "fs-current-tick" : undefined}>
        <i style={{ "--wait": seconds }} />{seconds}s
      </span>)}
    </div>
    <p className="fs-status" role="status">{statuses[phase]} {phase === "pending" && `Retries sent: ${retries}/6. Next wait: ${retryDelays[retries]}s.`}</p>
    <p className="fs-footnote">Step through nominal waits. The running app adds jitter of up to 20%.</p>
  </>;
}

const questions = {
  deadline: "When is renewal due?",
  fees: "How much does renewal cost?",
};

function Legal() {
  const [question, setQuestion] = useState(null);
  const [showHandbook, setShowHandbook] = useState(true);
  const { pages, supportingPage } = legalEvidence(question, showHandbook);

  return <>
    <div className="fs-actions" role="group" aria-label="Sample research questions">
      {Object.entries(questions).map(([key, label]) => <button type="button" key={key}
        aria-pressed={question === key} onClick={() => setQuestion(key)}>{label}</button>)}
    </div>
    <figure className="fs-figure fs-atlas" data-supported={Boolean(supportingPage)} data-handbook={showHandbook}>
      <svg viewBox="0 0 620 170" aria-hidden="true">
        <path className="fs-atlas-path" d="M115 109 Q188 125 310 54 Q440 81 508 112" />
        <path className="fs-atlas-branch" d="M115 109L186 42L310 54L406 23L508 112 M310 54l-19 78 217-20" />
        {[[115, 109], [310, 54], [508, 112]].map(([left, top], index) => <g className={`fs-atlas-node fs-atlas-node-${index}`}
          key={left} transform={`translate(${left} ${top})`}>
          <circle r="30" />
          <path d="M-9-14H4l7 7v20H-9zM4-14v7h7M-5 0h12m-12 5h10" />
        </g>)}
        <circle className="fs-atlas-star" cx="186" cy="42" r="2" />
        <circle className="fs-atlas-star" cx="406" cy="23" r="2" />
        <circle className="fs-atlas-star" cx="291" cy="132" r="2" />
      </svg>
      <figcaption>Fictional source set · {pages.length} {pages.length === 1 ? "page" : "pages"} in view</figcaption>
    </figure>
    <div className="fs-passage">
      <p className="fs-status" role="status">{!question ? "Choose a question to trace it to a passage."
        : supportingPage ? "The handbook gives a deadline of 30 calendar days before expiry."
          : "No supporting passage in these sample pages."}</p>
      {supportingPage && <blockquote><span>{supportingPage.title}</span>
        <p>{supportingPage.before}<mark>{supportingPage.evidence}</mark>{supportingPage.after}</p>
      </blockquote>}
      {question && !supportingPage && <p className="fs-related">Related excerpt · {pages[0].title}: “{pages[0].text}”</p>}
    </div>
    <div className="fs-actions">
      <button type="button" onClick={() => setShowHandbook(!showHandbook)}>
        {showHandbook ? "Remove handbook from sample" : "Restore handbook to sample"}
      </button>
    </div>
  </>;
}

const expectedFeedback = { sentiment: "negative", themes: ["Search"], requests: ["Save filters"] };
const extraction = { sentiment: "negative", themes: ["Search"], requests: [] };
const completeExtraction = { ...extraction, requests: ["Save filters"] };

function Feedback() {
  const [sample, setSample] = useState("ready");
  const evaluated = sample !== "ready";
  const actual = sample === "complete" ? completeExtraction : extraction;
  const dimensions = compareExtraction(expectedFeedback, actual);
  const actualValues = [actual.sentiment, actual.themes.join(", "), actual.requests.join(", ")];

  return <>
    <blockquote className="fs-feedback-quote">“Search keeps timing out. Please let me save my filters.”</blockquote>
    <figure className="fs-figure fs-spectrum" data-revealed={evaluated} aria-hidden="true">
      <svg viewBox="0 0 620 180">
        <path className="fs-spectrum-in" d="M54 90H229" />
        <path className="fs-prism" d="M244 39l79 51-79 51-30-51z" />
        {dimensions.map(({ label, score }, index) => <g key={label} className={`fs-beam fs-beam-${index}`} data-match={evaluated && score === 1}>
          <path className="fs-beam-guide" d={`M287 90L395 ${43 + index * 47}H567`} />
          <path className="fs-beam-signal" pathLength="1" d={`M287 90L395 ${43 + index * 47}H567`} />
          <circle cx="567" cy={43 + index * 47} r="5" />
          <text className="fs-svg-label" x="418" y={32 + index * 47}>{label}</text>
        </g>)}
      </svg>
    </figure>
    <div className="fs-actions">
      <button type="button" className="fs-primary" aria-pressed={sample === "missed"} onClick={() => setSample("missed")}>Reveal missed request</button>
      <button type="button" aria-pressed={sample === "complete"} onClick={() => setSample("complete")}>Compare complete extraction</button>
    </div>
    <p className="fs-status" role="status">{sample === "ready" ? "What did the extraction pick up?"
      : sample === "missed" ? "Sentiment and theme match. The save-filters request is missing."
        : "Sentiment, theme and the save-filters request all match."}</p>
    {evaluated && <dl className="fs-readout fs-feedback-results" aria-label="Evaluation scores">
      {dimensions.map(({ label, matched, count }, index) => <div key={label}>
        <dt>{label}</dt><dd>{matched}/{count} · {actualValues[index] || "Missing"}</dd>
      </div>)}
    </dl>}
  </>;
}

const strips = { "/film/Solar.mp4": solarFrames, "/film/Valley.mp4": valleyFrames };

function Vaaj() {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState("");
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);
  const player = useRef(null);
  const selectedThumbnail = useRef(null);
  const matches = searchTitles(query);
  const selected = clips.find(({ video }) => video === selection);

  useLayoutEffect(() => {
    if (retry > 0) player.current?.focus();
  }, [retry]);

  useEffect(() => {
    if (!selection) return;
    const root = document.documentElement;
    const pause = () => {
      if (document.hidden || root.hasAttribute("data-paused")) player.current?.pause();
    };
    const observer = new MutationObserver(pause);
    observer.observe(root, { attributes: true, attributeFilter: ["data-paused"] });
    document.addEventListener("visibilitychange", pause);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", pause);
    };
  }, [selection]);

  function open(video) {
    setFailed(false);
    setSelection(video);
  }

  return <>
    <form className="fs-feed-search" onSubmit={(event) => {
      event.preventDefault();
      setQuery(input);
      open("");
    }}>
      <label>Search clip titles<input type="search" value={input} onChange={(event) => setInput(event.target.value)} maxLength={48} /></label>
      <button type="submit" className="fs-primary">Search</button>
      <button type="button" onClick={() => {
        setInput("");
        setQuery("");
        open("");
      }}>Clear search</button>
    </form>
    <p className="fs-status" role="status">{matches.length
      ? `${matches.length} ${matches.length === 1 ? "clip" : "clips"}${query.trim() ? ` for “${query.trim()}”` : ""}.`
      : `No titles match “${query.trim()}”. Clear search to see both clips.`}</p>
    {matches.length > 0 && <ul className="fs-filmstrip" aria-label="Matching clips">
      {matches.map((clip) => <li key={clip.video}>
        <button type="button" ref={clip.video === selection ? selectedThumbnail : null}
          aria-pressed={clip.video === selection} onClick={() => open(clip.video)}>
          <img src={strips[clip.video]} width="432" height="80" loading="lazy" decoding="async" alt="" />
          <span>{clip.title}<span aria-hidden="true">{clip.video === selection ? "●" : "▶"}</span></span>
        </button>
      </li>)}
    </ul>}
    {selected && <div className="fs-player">
      <p><strong>{selected.title}</strong></p>
      {failed ? <p className="fs-status" role="status">This clip could not load.</p> : (
        <video ref={player} key={`${selected.video}-${retry}`} src={selected.video} poster={selected.image} preload="none"
          controls playsInline muted tabIndex={0} aria-label={`${selected.title}, silent clip`} onError={() => setFailed(true)} />
      )}
      <p className="fs-footnote">Visual description · {selected.prompt}</p>
      <div className="fs-actions">
        {failed && <button className="fs-primary" type="button" onClick={() => {
          setRetry((value) => value + 1);
          setFailed(false);
        }}>Retry playback</button>}
        <button type="button" onClick={() => {
          open("");
          selectedThumbnail.current?.focus();
        }}>Close player</button>
      </div>
    </div>}
  </>;
}

const studies = { 8: Finsight, 5: FinQuant, 10: Lapchat, 1: Legal, 9: Feedback, 4: Vaaj };

export default function Featured({ id }) {
  const Study = studies[id];
  return Study ? <div className="v4-featured"><Study /></div> : null;
}

Featured.propTypes = { id: PropTypes.number.isRequired };
