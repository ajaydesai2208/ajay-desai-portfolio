import { takeOver, useInstrument } from "./financialMotion.js";
import { useId, useLayoutEffect, useState, useRef } from "react";
import PropTypes from "prop-types";
import { playCue } from "../components/media-sound.js";
import { reconciliationExample, finsightView, initialFinsight, updateFinsight } from "./finsight-model.js";
import "./finsight.css";
import "./money43.css";

const dollars = (amount) => `$${amount}`;
const printAmount = (amount) => `$${amount.toFixed(2)}`;

function announcement(state) {
  const expense = state.posted.at(-1);

  switch (state.event) {
    case "connect": return "Sample account connected.";
    case "sync":
      return state.sync.added.length
        ? "TX-01 skipped. TX-03 added."
        : "Both transaction IDs already seen.";
    case "import": return `${dollars(expense.amount)} posted to ${expense.budget}.`;
    case "reimport": return "0 new expenses. TX-03 was already posted.";
    default: return "";
  }
}

const sample = reconciliationExample();
const connected = updateFinsight(initialFinsight, { type: "connect" });
const synced = updateFinsight(connected, { type: "sync" });
const routed = updateFinsight(synced, { type: "rule", merchant: true });
const examples = [connected, synced, routed, updateFinsight(routed, { type: "import" })];

export default function Finsight({ active = true, paused = false, preview = null }) {
  const [ledger, setLedger] = useState(initialFinsight);
  const state = examples[preview] ?? ledger;
  const dispatch = action => setLedger(current => updateFinsight(current, action));
  const view = finsightView(state);
  const pending = view.pending[0];
  const original = state.posted.find((row) => row.id === "TX-01");
  const uid = useId();
  const scope = useInstrument();
  const table = useRef(null);
  const ticket = useRef(null);
  const previous = useRef(state);

  useLayoutEffect(() => {
    const changed = previous.current !== state;
    previous.current = state;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!changed || !active || paused || document.hidden || motion.matches ||
        document.documentElement.hasAttribute("data-paused")) return;
    if (state.event !== "sync" && state.event !== "import") return;

    const surface = table.current;
    if (state.event === "sync") {
      if (!state.sync.added.length) return;
      const marks = surface.querySelectorAll(".money43-receipt-id, [data-bank='TX-01']");
      const stamps = Array.from(marks, (mark) => mark.animate([
        { outlineColor: "transparent" },
        { outlineColor: "currentColor", offset: .4 },
        { outlineColor: "transparent" },
      ], { duration: 440, easing: "ease-out" }));
      const stop = () => stamps.forEach((stamp) => stamp.cancel());
      document.addEventListener("visibilitychange", stop);
      motion.addEventListener("change", stop);
      return () => {
        stop();
        document.removeEventListener("visibilitychange", stop);
        motion.removeEventListener("change", stop);
      };
    }

    const from = surface.querySelector('[data-bank="TX-03"]').getBoundingClientRect();
    const to = surface.querySelector('[data-posted="TX-03"]').getBoundingClientRect();
    const bounds = surface.getBoundingClientRect();
    const endX = to.left - bounds.left;
    const endY = to.top - bounds.top;
    const startX = from.left - bounds.left;
    const startY = from.top - bounds.top;
    const label = ticket.current;
    const lift = Math.min(52, Math.hypot(startX - endX, startY - endY) * .14);
    const stamp = (x, y, angle, opacity) => ({
      transform: `translate(${x}px, ${y}px) rotate(${angle}deg)`,
      opacity,
    });
    const frames = [
      stamp(startX, startY, 0, 0),
      stamp(startX, startY, -5, 1),
      stamp((startX + endX) / 2 + lift, (startY + endY) / 2 - lift, -3, 1),
      stamp(endX, endY, 1, 1),
      stamp(endX, endY, 0, 0),
    ];
    const transfer = label.animate(frames, { duration: 840, easing: "cubic-bezier(.2,.72,.2,1)" });
    const stop = () => transfer.cancel();
    document.addEventListener("visibilitychange", stop);
    motion.addEventListener("change", stop);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", stop);
      motion.removeEventListener("change", stop);
    };
  }, [active, paused, state]);

  const primary = !state.connected ? { type: "connect", label: "Connect sample account" }
    : !state.sync ? { type: "sync", label: "Sync sample transactions" }
      : pending ? { type: "import", label: `Import ${dollars(pending.amount)} expense` }
        : { type: "import", label: "Import again" };
  function sync() {
    dispatch({ type: "sync" });
    playCue("paper");
  }
  const primaryButton = (
    <button
      type="button"
      className={state.connected ? "finsight__primary" : "finsight__primary finsight__connect"}
      onClick={primary.type === "sync" ? sync : () => dispatch({ type: primary.type })}
    >
      {primary.label}<span aria-hidden="true">↗</span>
    </button>
  );

  return (
    <div {...takeOver(preview, () => setLedger(state))} className="finsight" data-sample-frame={preview} data-connected={state.connected} data-synced={Boolean(state.sync)}
      data-pending={Boolean(pending)} data-budget={pending?.budget ?? state.posted.find(row => row.id === "TX-03")?.budget}
      data-example={state.hypothetical ? view.hypotheticalTotal : undefined}
      data-motion={active && !paused ? "on" : "off"}>
      <div className="finsight__controls" data-connected={state.connected}>
        <div className="finsight__actions">
          {primaryButton}
          {state.sync && (
            <>
              <button type="button" onClick={sync}>Sync same batch</button>
              <button type="button" aria-pressed={state.hypothetical} aria-controls={`${uid}-hypothetical`} onClick={() => dispatch({ type: "hypothetical" })}>
                What if the repeat counted?
              </button>
            </>
          )}
          {state.sync && !pending && (
            <button
              type="button"
              className="finsight__question"
              aria-expanded={state.insight}
              aria-controls={`${uid}-answer`}
              onClick={() => dispatch({ type: "ask" })}
            >
              Where did the extra $8 go?<span aria-hidden="true">{state.insight ? "−" : "+"}</span>
            </button>
          )}
          <div className="finsight__what-if-result" id={`${uid}-hypothetical`} role={preview == null ? "status" : undefined}>
            {state.hypothetical && <p>With repeat: <strong>{dollars(view.hypotheticalTotal)}</strong> (hypothetical)</p>}
          </div>
          <div className="finsight__answer" id={`${uid}-answer`} role={preview == null ? "status" : undefined}>
            {view.insightExpense && (
              <>
                <strong>Scripted insight</strong>
                <p>The extra $8 went to {view.insightExpense.budget} for Paper Moon (TX-03).</p>
              </>
            )}
          </div>
        </div>
        <div ref={scope} className="finsight__result" role={preview == null ? "status" : undefined} aria-atomic="true">
          <dl className="finsight__totals">
            <div><dt>Bank spend</dt><dd>{state.connected ? dollars(view.bankTotal) : "—"}</dd></div>
            <div><dt>Posted</dt><dd>{state.connected ? dollars(view.postedTotal) : "—"}</dd></div>
          </dl>
          {state.connected && <div className="px-ledger" aria-hidden="true">
            {[state.bank,state.posted].map((rows,i) => (
              <div key={i}>
                {rows.map(row => <span key={row.id} data-tx={row.id} style={{width: `${100*row.amount/view.bankTotal}%`}}><i>TX-</i>{row.id.slice(-2)}</span>)}
                {i===1 && pending && <span className="px-outstanding" style={{width: `${100*pending.amount/view.bankTotal}%`}}>+${pending.amount}</span>}
              </div>
            ))}
          </div>}
          <p className="finsight__status">{announcement(state)}</p>
        </div>
        {pending && (
          <fieldset className="finsight__rules">
            <legend>Where should TX-03 go?</legend>
            <div className="finsight__options">
              {[["Shopping", "Category rule"], ["Books", "Merchant rule"]].map(([budget, rule], index) => (
                <label key={budget}>
                  <input
                    type="radio"
                    name={`${uid}-rule`}
                    checked={state.merchantRule === Boolean(index)}
                    onChange={() => dispatch({ type: "rule", merchant: Boolean(index) })}
                  />
                  <span>{budget}<small>{rule}</small></span>
                </label>
              ))}
            </div>
            <p className="finsight__rule-result" role={preview == null ? "status" : undefined} aria-atomic="true">
              TX-03 preview: {dollars(pending.amount)} to {pending.budget}.
            </p>
          </fieldset>
        )}
      </div>
      <div
        className="finsight__tabletop"
        data-synced={Boolean(state.sync)}
        data-posted={Boolean(state.sync && !pending)}
        ref={table}
      >
        <section className="finsight__slip" data-artifact="finsight" data-landing={state.connected ? undefined : "entry"} aria-labelledby={`${uid}-receipt`}>
          <div className="finsight__slip-top">
            <p className="finsight__imprint">Sample checking</p>
            <span className="finsight__seal" aria-hidden="true">✳</span>
          </div>
          <h3 id={`${uid}-receipt`} className="finsight__receipt-title">Bank receipt</h3>
          <p className="finsight__slip-meta">USD <span aria-hidden="true">/</span> {state.sync ? "Batch 001" : "Sample data"}</p>
          <dl className="finsight__bank-total">
            <dt>Bank spend</dt>
            <dd>{state.connected ? dollars(view.bankTotal) : "—"}</dd>
          </dl>
          {state.sync ? (
            <ul className="finsight__batch" aria-label="Synced transactions and matching original">
              <li className="finsight__line money43-receipt-original">
                <div>
                  <span className="money43-receipt-id">{original.id}</span>
                  <span className="finsight__merchant">{original.merchant}</span>
                </div>
                <div className="finsight__amount">
                  <strong>{printAmount(original.amount)}</strong>
                  <span className="finsight__row-note">Original kept</span>
                </div>
              </li>
              {view.batch.map((row) => {
                const duplicate = row.id === "TX-01";
                return (
                  <li key={row.id} className="finsight__line" data-receipt-disposition={duplicate ? "repeat" : "valid"}>
                    <div>
                      <span className={duplicate ? "finsight__match" : undefined} data-bank={row.id}>{row.id}</span>
                      <span className="finsight__merchant">{row.merchant}</span>
                    </div>
                    <div className="finsight__amount">
                      <strong>{printAmount(row.amount)}</strong>
                      <span className={duplicate ? "finsight__mark" : "finsight__row-note"}>
                        {duplicate ? "Repeat skipped" : pending ? "Awaiting import" : "Posted"}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="finsight__receipt-note">{state.connected ? "Batch 001 ready to sync." : "Sample account disconnected."}</p>
          )}
          {pending && (
            <p className="money43-receipt-balance">
              {dollars(view.postedTotal)} posted + {dollars(pending.amount)} awaiting import
            </p>
          )}
          {state.hypothetical && (
            <div className="finsight__what-if">
              <span>What if TX-01 counted twice?</span>
              <strong>{dollars(view.hypotheticalTotal)}</strong>
              <small>{dollars(view.bankTotal)} bank spend + {dollars(original.amount)} repeat · hypothetical</small>
            </div>
          )}
          <div className="finsight__barcode" aria-hidden="true" />
        </section>

        <section className="finsight__ledger" aria-labelledby={`${uid}-ledger`}>
          <div className="finsight__ledger-head">
            <h3 id={`${uid}-ledger`}>Budget ledger</h3>
            <dl>
              <dt>Posted</dt>
              <dd>{state.connected ? dollars(view.postedTotal) : "—"}</dd>
            </dl>
          </div>
          {state.connected ? (
            <>
              <ul className="finsight__expenses" aria-label="Posted expenses">
                {state.posted.map((row) => (
                  <li key={row.id} className="finsight__line" data-landing={row.id === "TX-01" ? "row" : undefined}>
                    <div>
                      <span className="finsight__merchant">{row.merchant}</span>
                      <span className={state.sync && row.id === "TX-01" ? "finsight__match" : undefined} data-posted={row.id}>{row.id}</span>
                    </div>
                    <div className="finsight__amount">
                      <strong>{printAmount(row.amount)}</strong>
                      <span className="finsight__row-note">{row.budget}</span>
                    </div>
                  </li>
                ))}
              </ul>
              <dl className="finsight__budgets" aria-label={pending ? "Budget totals with import preview" : "Posted budget totals"}>
                {view.budgets.map(({ label, posted, incoming }) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>
                      {dollars(posted)}
                      {incoming > 0 && (
                        <span className="finsight__preview">
                          <span aria-hidden="true"> → </span>
                          <span className="sr-only"> would become </span>{dollars(posted + incoming)}
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </>
          ) : <div className="sample44">
            <p>After sync · Example</p>
            <div>Bank spend <strong>{dollars(sample.bankTotal)}</strong></div>
            <div>Posted to budget <strong>{dollars(sample.postedTotal)}</strong></div>
            <p><b>{dollars(sample.pending[0].amount)} at {sample.pending[0].merchant}</b> still needs a category.</p>
          </div>}
        </section>
        <span className="finsight__transfer" ref={ticket} aria-hidden="true">TX-03 · {dollars(sample.pending[0].amount)}</span>
      </div>

    </div>
  );
}

Finsight.propTypes = {
  preview: PropTypes.number, active: PropTypes.bool,
  paused: PropTypes.bool,
};
