import { useLayoutEffect, useReducer, useRef, useState } from "react";
import PropTypes from "prop-types";
import { checkFilename, fileSamples, fileTypes } from "../compact/fixtures.js";
import { initialMail, mailDate, mailStep } from "./route/mail-model.js";
import { useStageMotion } from "./route/use-stage-motion.js";
import "./route/mail.css";
import "./signal43.css";

export default function Files({ active = true, paused = false }) {
  const [state, dispatch] = useReducer(mailStep, initialMail);
  const [recipient, setRecipient] = useState("maya@example.test");
  const [date, setDate] = useState("2027-05-13");
  const motion = useStageMotion(active, paused);
  const documentRef = useRef(null);
  const sheetRef = useRef(null);
  const pickupOrigin = useRef(null);
  const validation = state.filename && checkFilename(state.filename);
  const { letter } = state;
  const delivered = letter?.delivered;
  const queued = !!letter && !delivered;
  const phase = delivered ? "delivered" : queued ? "queued" : validation?.accepted ? "ready" : "empty";
  const filename = letter?.filename || state.filename;

  useLayoutEffect(() => {
    const origin = pickupOrigin.current;
    pickupOrigin.current = null;
    if (!delivered || !motion || !origin || !sheetRef.current?.animate) return;
    const sheet = sheetRef.current;
    const target = sheet.getBoundingClientRect();
    const x = origin.left + (origin.width - target.width) / 2 - target.left;
    const y = origin.top + (origin.height - target.height) / 2 - target.top;
    const transfer = sheet.animate([
      { transform: `translate(${x}px, ${y}px) rotate(-6deg)`, opacity: .9 },
      { transform: "translateY(-28px) rotate(-4deg)", opacity: 1 },
    ], { duration: 280, easing: "cubic-bezier(.2,.7,.2,1)", fill: "both" });
    transfer.onfinish = () => transfer.cancel();
    return () => transfer.cancel();
  }, [delivered, motion]);

  function schedule(event) {
    event.preventDefault();
    dispatch({ type: "schedule", recipient, date });
  }

  function advance(sameDay = false) {
    const next = mailStep(state, { type: "advance", sameDay });
    if (queued && next.letter.delivered && motion && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      pickupOrigin.current = documentRef.current?.getBoundingClientRect();
    }
    dispatch({ type: "advance", sameDay });
  }

  return (
    <div className="route-mail" data-route-stage="files" data-motion={motion} data-phase={phase}>
      <div className="route-mail-table">
        <div className="route-mail-calendar">
          <span>Local simulation</span>
          <time dateTime={state.day}>{mailDate(state.day)}</time>
        </div>
        <div className="route-mail-station">
          <div className="route-mail-tray" data-artifact={phase === "empty" ? "files" : undefined}>
            <span>Outbox</span>
            <div className="route-mail-tab">{queued ? mailDate(letter.date) : "Dispatch"}</div>
            {(phase === "ready" || queued) && <div className="route-mail-document" ref={documentRef} data-artifact="files">
              <span>Attachment</span>
              <strong>{filename}</strong>
              <i aria-hidden="true" />
            </div>}
          </div>
          <div className="route-mail-inbox">
            <span>Recipient inbox</span>
            <div className="route-mail-envelope" aria-hidden="true" data-artifact={delivered ? "files" : undefined}>
              <div className="route-mail-liner" />
              <div className="route-mail-received-sheet" ref={sheetRef} />
              <div className="route-mail-flaps" />
              <div className="route-mail-stamp" />
            </div>
          </div>
          <div className="route-mail-preview">
            {delivered ? <>
              <strong>1 mock email · {mailDate(letter.date)}</strong>
              <span>To {letter.recipient}</span>
              <span>Attached · {letter.filename}</span>
            </> : "No mail yet"}
          </div>
        </div>
      </div>
      <div className="route-mail-controls">
        <form className="route-mail-form" onSubmit={schedule}>
          <label className="signal43-file-choice">Sample file
            <select value={state.filename} disabled={!!letter}
              onChange={(event) => dispatch({ type: "choose", filename: event.target.value })}>
              <option value="">Choose a file</option>
              {fileSamples.map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label>Recipient
            <input type="email" value={recipient} required disabled={!!letter}
              onChange={(event) => setRecipient(event.target.value)} />
          </label>
          <label>Delivery date
            <input type="date" value={date} min={state.day} required disabled={!!letter}
              onChange={(event) => setDate(event.target.value)} />
          </label>
          <button className="route-mail-post" type="submit" disabled={!!letter || !validation?.accepted}>Schedule attachment</button>
        </form>
        <div className="route-mail-clock">
          <button type="button" onClick={() => advance()}>Advance one day</button>
          {queued && letter.date === state.day && (
            <button type="button" onClick={() => advance(true)}>Run today’s pickup</button>
          )}
        </div>
        <p className="route-mail-status" role="status">
          {state.error || (delivered ? `Delivered to the mock inbox · ${letter.filename}`
            : queued ? `Queued for ${mailDate(letter.date)} · ${letter.recipient}`
            : validation ? validation.accepted ? `${filename} accepted · .${validation.extension}`
              : `.${validation.extension} rejected. Choose a supported file.`
              : "Choose a file to schedule an attachment.")}
        </p>
        <p className="route-mail-formats">Supported types · {fileTypes.join(", ")}</p>
      </div>
    </div>
  );
}

Files.propTypes = { active: PropTypes.bool, paused: PropTypes.bool };
