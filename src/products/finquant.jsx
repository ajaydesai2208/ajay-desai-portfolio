import { takeOver, useInstrument } from "./financialMotion.js";
import PropTypes from "prop-types";
import { useState } from "react";
import { riskProfiles } from "../studies/featured-model.js";
import { dollars, dollarsCents } from "./table/format.js";
import { researchBrief, sizingNotes, sizingResult } from "./table/quant-model.js";
import "./table/motion.css";
import "./table/quant.css";
import "./money43.css";

const percent = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format;

function PricePlot({ series, indexed, selected }) {
  const scope = useInstrument();
  const [session, setSession] = useState(5);
  const cursorX = 12 + session * 91;
  function inspect(event) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    setSession(Math.max(0, Math.min(5, Math.round(((event.clientX - left) * 480 / width - 12) / 91))));
  }
  const bounds = indexed ? [95, 120] : [40, 140];
  const ticks = indexed ? [120, 110, 100] : [140, 100, 60];
  const vertical = (value) => 184 - (value - bounds[0]) / (bounds[1] - bounds[0]) * 166;
  const horizontal = (index) => 12 + index * 91;
  return (
    <figure ref={scope} className="quant-plot" aria-label={indexed ? "Closing prices rebased to 100" : "Closing prices in dollars"}>
      <div className="quant-grid">
        <div aria-hidden="true" className="quant-scale">
          {ticks.map((tick) => (
            <span key={tick} style={{ top: `${vertical(tick) / 2}%` }}>{indexed ? tick : dollars(tick)}</span>
          ))}
        </div>
        <svg onPointerMove={e => { if (e.pointerType === "mouse") inspect(e); }} onPointerDown={inspect} viewBox="0 0 480 200" preserveAspectRatio="none" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <line key={index} x1={horizontal(index)} x2={horizontal(index)} y1="14" y2="185" className="quant-gridline" />
          ))}
          {ticks.map((tick) => (
            <line key={tick} x1="12" x2="467" y1={vertical(tick)} y2={vertical(tick)}
              className={tick === 100 && indexed ? "quant-origin" : "quant-gridline"} />
          ))}
          <g className="px-scope" style={{transform: `translateX(${cursorX}px)`}}>
            <path d="M0 10V184" stroke="#effffb" strokeOpacity=".6" strokeDasharray="2 3" />
            {series.map(({ label, values }) => (
              <g key={label} className={`table-glide quant-track--${label}`} style={{transform:`translateY(${vertical(values[session])}px)`}}>
                <circle r="15" fill="currentColor" opacity=".14"/>
                <circle r="10" fill="none" stroke="currentColor" strokeWidth="1.3"/>
              </g>
            ))}
          </g>
          {series.map(({ label, values }) => (
            <g key={label} id={selected === label ? "active-price-line" : undefined} className={`quant-track quant-track--${label}`} data-chart-selected={selected === label}
              data-artifact={selected === label ? "finquant" : undefined}>
              {values.slice(0, -1).map((value, index) => {
                const rise = vertical(values[index + 1]) - vertical(value);
                return (
                  <line key={index} x2="91" vectorEffect="non-scaling-stroke" className="table-glide quant-pen"
                    style={{ transform: `translate(${horizontal(index)}px, ${vertical(value)}px) skewY(${Math.atan2(rise, 91)}rad)` }} />
                );
              })}
              {values.map((value, index) => (
                <rect key={index} width="8" height="8" x="-4" y="-4" className="table-glide quant-mark"
                  style={{ transform: `translate(${horizontal(index)}px, ${vertical(value)}px)`, "--money43-beat": index }} />
              ))}
            </g>
          ))}
        </svg>
        <label className="px-session">
          <input aria-label="Compare closing session" type="range" min="1" max="6" value={session + 1} onChange={e => setSession(Number(e.target.value) - 1)}/>
          <span>Session {session + 1}</span>
          {series.map(({label,values,name}) => <span className={`quant-track--${label}`} key={label}>{name} {indexed ? values[session] : dollars(values[session])}</span>)}
        </label>
      </div>
    </figure>
  );
}

PricePlot.propTypes = { series: PropTypes.array.isRequired, indexed: PropTypes.bool.isRequired, selected: PropTypes.string.isRequired };

function SizingWorksheet({ instrument, entry }) {
  const [manual, setManual] = useState(false);
  const [mode, setMode] = useState("summary");
  const [equity, setEquity] = useState(10000);
  const [profile, setProfile] = useState("Balanced");
  const [stop, setStop] = useState(5);
  const { implied, atr, name } = instrument;
  const notes = manual ? null : sizingNotes({ equity, entry, profile, implied, atr });
  const options = mode === "plan"
    ? [["Trade plan", notes?.plan]]
    : [["Implied-move stop", notes?.baseline], ["ATR stop", notes?.atr]];
  const rows = manual ? [["Manual stop", sizingResult(equity, 100, stop, profile, mode)]] : options;
  return (
    <details className="quant-sizing">
      <summary>Inspect sizing</summary>
      <div className="quant-worksheet">
        <div className="quant-sizing-inputs">
          <div className="quant-switch" role="group" aria-label="Sizing inputs">
            <button type="button" aria-pressed={!manual} onClick={() => setManual(false)}>Brief inputs</button>
            <button type="button" aria-pressed={manual} onClick={() => setManual(true)}>Manual what-if</button>
          </div>
          <div className="quant-switch" role="group" aria-label="Sizing method">
            <button type="button" aria-pressed={mode === "summary"} onClick={() => setMode("summary")}>Sizing summary</button>
            <button type="button" aria-pressed={mode === "plan"} onClick={() => setMode("plan")}>Trade plan</button>
          </div>
          <div className="quant-fields">
            <label>Sample equity
              <select value={equity} onChange={(event) => setEquity(Number(event.target.value))}>
                <option value="10000">$10,000</option>
                <option value="500">$500</option>
                <option value="0">$0</option>
              </select>
            </label>
            <label>Risk profile
              <select value={profile} onChange={(event) => setProfile(event.target.value)}>
                {Object.entries(riskProfiles).map(([label, rate]) => (
                  <option key={label} value={label}>{label} · {rate * 100}%</option>
                ))}
              </select>
            </label>
          </div>
          {manual ? (
            <label className="quant-range">
              <span>Stop distance <strong>{stop}%</strong></span>
              <input type="range" min="0.5" max="20" step="0.5" value={stop}
                aria-valuetext={`${stop}%`} onChange={(event) => setStop(Number(event.target.value))} />
            </label>
          ) : (
            <p className="quant-formula">
              {mode === "summary" ? "Baseline uses 75% of implied move (3–20%). ATR uses a profile multiplier."
                : "The plan uses the larger of 1.2× ATR% and half the implied move, bounded to 1–12%."}
            </p>
          )}
        </div>
        <div className="quant-calculation" role="status" aria-atomic="true">
          <p className="quant-entry">{manual ? "Separate $100 entry" : `${name} · ${dollarsCents(entry)} entry`}</p>
          {!manual && <p className="quant-signals">{implied}% implied move · {dollarsCents(atr)} ATR</p>}
          {equity === 0 ? <p>Sizing requires positive sample equity.</p> : rows.map(([label, result]) => (
            <div className="quant-result" key={label}>
              <p>{label} · {percent(result.percent)}% <span>({dollarsCents(result.stopPrice)} stop price)</span></p>
              <strong>{result.shares} {result.shares === 1 ? "share" : "shares"}</strong>
              <p>{dollarsCents(result.exposure)} at stop / {dollarsCents(result.budget)} risk budget</p>
              <p>{dollarsCents(result.distance)} risk per share</p>
              {mode === "plan" && !manual && <p>Targets {dollarsCents(result.targetOne)} / {dollarsCents(result.targetTwo)}</p>}
              {manual && stop !== result.percent && <p>Trade plan bounds this stop to {result.percent}%.</p>}
              {result.exposure > result.budget && <p className="quant-over">The one-share minimum exceeds the budget.</p>}
              {result.shares === 0 && <p>The budget covers less than one share.</p>}
            </div>
          ))}
        </div>
      </div>
    </details>
  );
}

SizingWorksheet.propTypes = { instrument: PropTypes.object.isRequired, entry: PropTypes.number.isRequired };

export default function FinQuant({ active = true, paused = false, preview = null }) {
  const [manualIndex, setIndexed] = useState(false);
  const [manualSelection, setSelected] = useState("A");
  const indexed = preview == null ? manualIndex : preview >= 2;
  const selected = preview == null ? manualSelection : preview === 1 || preview === 2 ? "B" : "A";
  const handoff = takeOver(preview, () => {
    setIndexed(indexed);
    setSelected(selected);
  });
  const { series, instrument, closes, entry } = researchBrief(indexed, selected);
  return (
    <div {...handoff} className="quant" data-table-study="finquant" data-indexed={indexed} data-selected={selected}
      data-still={paused || !active}>
      <header className="quant-head">
        <div>
          <p>Research brief · Fictional instruments</p>
          <h3>Which moved more?</h3>
        </div>
      </header>
      <div className="quant-spread">
        <div className="quant-price">
          <PricePlot series={series} indexed={indexed} selected={selected} />
          <div className="quant-instruments" aria-label="Select an instrument" role="group">
            {series.map(({ label, name, values }) => (
              <button key={label} type="button" aria-pressed={selected === label}
                data-instrument={label} onClick={() => setSelected(label)}>
                <span>{name}</span>
                <strong>{indexed ? values[0] : dollars(values[0])} → {indexed ? values.at(-1) : dollars(values.at(-1))}</strong>
              </button>
            ))}
          </div>
          <button className="quant-rebase" type="button" onClick={() => setIndexed((value) => !value)}>
            {indexed ? "Show dollar closes" : "Rebase to 100"}
          </button>
        </div>
        <div className="quant-note" role={preview == null ? "status" : undefined} aria-atomic="true">
          <p>{instrument.name} · Six closing prices</p>
          <strong key={selected} className="quant-return">+{instrument.change}%</strong>
          <p>{indexed ? "Both tracks start at 100." : "Dollar closes share one scale."} {instrument.name} went from {dollars(closes[0])} to {dollars(entry)}.</p>
          <ol className="quant-closes" aria-label={`${instrument.name} closes by session`}>
            {closes.map((close, index) => <li key={index}>{dollars(close)}</li>)}
          </ol>
        </div>
      </div>
      <SizingWorksheet instrument={instrument} entry={entry} />
    </div>
  );
}

FinQuant.propTypes = { preview: PropTypes.number, active: PropTypes.bool, paused: PropTypes.bool };
