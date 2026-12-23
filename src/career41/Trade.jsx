import { useState } from "react";
import { applyFill, filledPosition, openingPosition, sampleFill } from "./roleScenes.js";
import "./passive44.css";
import "./transaction442.css";

const bookedPosition = openingPosition + sampleFill.units;

export default function Trade() {
  const [receipt, setReceipt] = useState({ applied: [], duplicate: false });
  const [hasInput, setHasInput] = useState(false);
  const [directVisit] = useState(() => window.location.hash === "#experience-jpmorgan");
  const { applied, duplicate } = receipt;
  const position = filledPosition(applied);

  function deliver() {
    setHasInput(true);
    setReceipt(current => {
      const next = applyFill(current.applied, sampleFill);
      return { applied: next, duplicate: next === current.applied };
    });
  }

  return (
    <div className="career41-spread" data-role-scene="trade">
      <div className="career41-shot trade41 passive44" data-scene="" data-input={hasInput || undefined} data-trace={!hasInput ? "sample" : duplicate ? "repeat" : applied.length ? "filled" : "reset"} data-direct={directVisit || undefined}>
        <figure className="trade41-figure" data-beat="trade" aria-labelledby="trade41-title">
          <figcaption>
            <p>Fictional equity · KITE</p>
            <h4 id="trade41-title">One fill, one position change</h4>
          </figcaption>
          <div
            className="trade44-replay"
            style={{ "--registration": openingPosition / bookedPosition }}
            role="img"
            aria-label={hasInput ? `Position ${position}. ${duplicate ? "Duplicate ignored." : ""}` : `Sample replay. ${openingPosition} units at opening. ${sampleFill.id} adds ${sampleFill.units} units once. Repeating it leaves ${bookedPosition} units.`}
          >
            <div className="trade442-deck" aria-hidden="true">
              <svg className="trade-trails" viewBox="0 0 400 60" preserveAspectRatio="none">
                <path d="M0 44H48L70 26L84 34L120 16L152 29L180 22L210 38L242 28H300L326 12L352 23L380 10H400" />
                <path d="M400 49H348L320 28H300" />
              </svg>
              <div className="trade44-measure">
                <span className="trade44-stock" />
                <span className="trade44-fill" />
                <span className="trade44-stop" />
              </div>
              <div className="trade442-feed">
                <span className="trade442-paper trade442-first">{sampleFill.id}</span>
                <span className="trade442-paper trade442-copy">{sampleFill.id}</span>
                <span className="trade442-gate" />
              </div>
            </div>
            <div className="trade44-log" aria-hidden="true">
              <p><span>Opening</span><strong>{openingPosition}</strong></p>
              <p><span>Filled<span className="trade442-result"> · +{sampleFill.units}</span></span><strong>{bookedPosition}</strong></p>
              <p><span>Duplicate<span className="trade442-result"> · Held</span></span><strong>{bookedPosition}</strong></p>
            </div>
          </div>
          <div
            className="trade41-track"
            style={{ "--before": openingPosition / bookedPosition, "--trade41-position": position / bookedPosition }}
            aria-hidden="true"
          >
            <span className="trade41-rail" />
            <span className="trade41-ribbon trade41-opening" />
            <span className="trade41-ribbon trade41-ending" />
            <span className="trade41-tick" />
            <span key={duplicate ? "copy" : position} className="trade41-ticket">
              <span>{sampleFill.id}</span><strong>{duplicate ? "Duplicate · +0" : applied.length ? "+" + sampleFill.units + " units" : "Pending"}</strong>
            </span>
          </div>
          <div className="trade41-positions">
            {hasInput && (
              <p><span>Your position</span><strong>{position} <small>units</small></strong></p>
            )}
            <p className="trade44-sample" aria-hidden="true">
              <span>Example position</span>
              <strong className="trade44-units">
                <span className="trade44-opening-units">{openingPosition} <small>units</small></span>
                <span className="trade44-booked-units">{bookedPosition} <small>units</small></span>
              </strong>
            </p>
          </div>
        </figure>

        <div className="career41-controls">
          <div className="career41-choice" role="group" aria-label="Sample equity fill">
            <button type="button" onClick={deliver}>Apply fill</button>
            <button type="button" onClick={deliver} disabled={!applied.length}>Replay fill</button>
            <button type="button" onClick={() => { setHasInput(true); setReceipt({ applied: [], duplicate: false }); }}>Reset fill</button>
          </div>
          <p role="status">
            <strong className={hasInput ? undefined : "sr-only"}>{hasInput ? `${position} units · ${applied.length} applied.` : `Your demo starts at ${openingPosition} units.`}</strong>{" "}
            {duplicate ? `Duplicate ${sampleFill.id} ignored.` : applied.length
              ? `Added ${sampleFill.units} units from ${sampleFill.id}.`
              : hasInput ? `Ready to apply ${sampleFill.id} again.`
              : `Try it yourself. Apply ${sampleFill.id}, then replay the same fill.`}
          </p>
        </div>

        <figure className="trade41-report" data-beat="trade-report" aria-labelledby="trade41-report-title">
          <figcaption>
            <h4 id="trade41-report-title">Compliance reporting</h4>
            <p>Several hours <span aria-hidden="true">→</span> under 30 minutes</p>
          </figcaption>
          <div className="trade41-ruler" aria-hidden="true"><span /><i className="trade41-divisions" /></div>
        </figure>
      </div>
    </div>
  );
}
