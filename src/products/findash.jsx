import { takeOver, useInstrument } from "./financialMotion.js";
import PropTypes from "prop-types";
import { useState } from "react";
import { dollars } from "./table/format.js";
import { missingSale, openingLedger, salesFigures, updateLedger } from "./table/sales-model.js";
import "./table/motion.css";
import "./table/sales.css";
import "./money43.css";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthX = (index) => 10 + index * 20;
const salesY = (sales) => 168 - (sales - 14800) / 20;
const ticks = [17800, 16800, 15800, 14800];
const decemberX = monthX(11);
const baseline = salesFigures({ ...openingLedger, forecast: true });
const baselineJanuary = baseline.projected[0];

function LedgerPlot({ observed, fitted, projected, corrected }) {
  const scope = useInstrument();
  const fittedRise = salesY(fitted.at(-1)) - salesY(fitted[0]);
  const projectedRise = projected ? salesY(projected.at(-1)) - salesY(projected[0]) : 0;
  const decemberY = salesY(observed.at(-1));
  const decemberGap = salesY(fitted.at(-1)) - decemberY;
  return (
    <figure ref={scope} className="sales-chart" aria-label="Monthly revenue and linear regression">
      <div className="sales-chart-grid">
        <div aria-hidden="true" className="sales-scale">
          {ticks.map((tick) => <span key={tick} style={{ top: `${salesY(tick) / 1.84}%` }}>${tick / 1000}k</span>)}
        </div>
        <svg viewBox="0 0 480 184" preserveAspectRatio="none" aria-hidden="true">
          <rect x="240" y="0" width="240" height="184" className="sales-future-paper" />
          {Array.from({ length: 24 }, (_, index) => (
            <path key={index} d={`M${monthX(index)} 0v168`} className="sales-columns" />
          ))}
          {ticks.map((tick) => (
            <path key={tick} d={`M0 ${salesY(tick)}H480`} className="sales-gridline" />
          ))}
          <line className="sales-yearline" x1="240" x2="240" y2="184" />
          {observed.map((sale, i) => (
            <g key={i} style={{"--beat":i}}>
              <rect className="px-bar" x={monthX(i)-5} y={salesY(sale)} width="10" height={168-salesY(sale)}
                fill={i===11 ? "#aa391c" : "#655139"} fillOpacity={i===11 ? .55 : .2}/>
            </g>
          ))}
          {projected && <g key={String(corrected)} className="px-projection">
            {projected.map((sale,i) => <path key={i} d={`M${monthX(i+12)} ${salesY(sale)}V168`} stroke="#aa391c" strokeWidth="3" strokeOpacity=".24" />)}
            {corrected && <path d={`M250 ${salesY(baselineJanuary)} L470 ${salesY(baseline.projected.at(-1))} L470 ${salesY(projected.at(-1))} L250 ${salesY(projected[0])}Z`} fill="#ae461b" fillOpacity=".28"/>}
          </g>}
          <line x2="220" vectorEffect="non-scaling-stroke" className="table-glide sales-fit" data-artifact={projected ? undefined : "findash"}
            style={{ transform: `translate(10px, ${salesY(fitted[0])}px) skewY(${Math.atan2(fittedRise, 220)}rad)` }} />
          <line y2="1" vectorEffect="non-scaling-stroke" className="table-glide money43-sales-gap"
            style={{ transform: `translate(${decemberX}px, ${decemberY}px) scaleY(${decemberGap})` }} />
          {observed.map((sales, index) => (
            <circle key={index} r={index === 11 ? 4.5 : 3.1} className="table-glide sales-observation"
              data-corrected={index === 11 && corrected} data-december={index === 11 ? "" : undefined}
              style={{ transform: `translate(${monthX(index)}px, ${salesY(sales)}px)` }} />
          ))}
          {projected && <>
            <line x2="220" vectorEffect="non-scaling-stroke" className="table-glide sales-projected" data-artifact="findash"
              style={{ transform: `translate(250px, ${salesY(projected[0])}px) skewY(${Math.atan2(projectedRise, 220)}rad)` }} />
            <circle r="4.5" className="table-glide sales-next-jan"
              style={{ transform: `translate(250px, ${salesY(projected[0])}px)` }} />
          </>}
        </svg>
        <div className="sales-years">
          <div><span>Recorded year</span><small>Jan – Dec</small></div>
          <div><span>Next year</span><small>Jan – Dec</small></div>
        </div>
      </div>
      <figcaption className="sales-legend">
        <span className="sales-key-actual">Actuals</span>
        <span className="sales-key-fit">Linear fit</span>
        {projected && <span className="sales-key-future">Forecast</span>}
        {projected && corrected && <span className="px-impact">Shaded gain · +{dollars(projected[0]-baselineJanuary)} in Jan → +{dollars(projected.at(-1)-baseline.projected.at(-1))} in Dec</span>}
      </figcaption>
    </figure>
  );
}

LedgerPlot.propTypes = {
  observed: PropTypes.arrayOf(PropTypes.number).isRequired,
  fitted: PropTypes.arrayOf(PropTypes.number).isRequired,
  projected: PropTypes.arrayOf(PropTypes.number),
  corrected: PropTypes.bool.isRequired,
};

export default function Findash({ active = true, paused = false, preview = null }) {
  const [ledger, setLedger] = useState(openingLedger);
  const state = preview == null ? ledger : { corrected: preview >= 2, forecast: preview === 1 || preview === 3 };
  const dispatch = action => setLedger(current => updateLedger(current, action));
  const { observed, fitted, projected, slope } = salesFigures(state);
  const { corrected, forecast } = state;
  return (
    <div {...takeOver(preview, () => setLedger(state))} className="sales" data-sample-frame={preview} data-table-study="findash" data-correction={corrected} data-forecast={forecast}
      data-still={paused || !active}>
      <header className="sales-head">
        <p>Monthly revenue · Simulated sales</p>
        <h3>One missing sale</h3>
        <p>How much would a {dollars(missingSale)} December sale change January’s estimate?</p>
      </header>
      <div className="sales-spread">
        <LedgerPlot observed={observed} fitted={fitted} projected={projected} corrected={corrected} />
        <div className="sales-slip">
          <div role={preview == null ? "status" : undefined} aria-atomic="true" className="sales-total">
            {forecast ? (
              <>
                <span>Next January forecast</span><strong>{dollars(projected[0])}</strong>
                {corrected && <span className="money43-sales-change">+{dollars(projected[0] - baselineJanuary)} after correction</span>}
              </>
            ) : (
              <><span>Fitted monthly growth</span><strong>+{dollars(slope)}</strong></>
            )}
            <div className="sales-december">
              <p>December actual <b>{dollars(observed.at(-1))}</b></p>
              <p>December fit <b>{dollars(fitted.at(-1))}</b></p>
            </div>
          </div>
          <div className="sales-actions" role="group" aria-label="Sales ledger actions">
            <button type="button" onClick={() => dispatch("forecast")}>
              {forecast ? "Hide forecast" : "Show forecast"}
            </button>
            <button type="button" onClick={() => dispatch("correction")}>
              {corrected ? "Undo December sale" : `Record ${dollars(missingSale)} sale`}
            </button>
          </div>
        </div>
      </div>
      <details className="sales-data">
        <summary>Monthly figures</summary>
        <table>
          <thead><tr>
            <th scope="col">Month</th>
            <th scope="col">Actual</th>
            <th scope="col">Fit</th>
            {forecast && <th scope="col">Next year</th>}
          </tr></thead>
          <tbody>
            {months.map((month, index) => (
              <tr key={month}>
                <th scope="row">{month}</th>
                <td>{dollars(observed[index])}</td>
                <td>{dollars(fitted[index])}</td>
                {forecast && <td>{dollars(projected[index])}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

Findash.propTypes = { preview: PropTypes.number, active: PropTypes.bool, paused: PropTypes.bool };
