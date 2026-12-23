import { useLayoutEffect, useReducer, useRef, useState } from "react";
import PropTypes from "prop-types";
import { checkFilename, fileSamples, fileTypes } from "../compact/fixtures.js";
import { initialMail, mailDate, mailStep } from "./route/mail-model.js";
import { useStageMotion } from "./route/use-stage-motion.js";
import "./route/mail.css";
import "./signal43.css";
import "./relays.css";

const attachment = mailStep(initialMail, {type:"choose", filename:fileSamples[0]});
const scheduled = mailStep(attachment, {type:"schedule", recipient:"maya@example.test", date:"2027-05-13"});
const frames = [initialMail, attachment, scheduled, mailStep(scheduled, {type:"advance"})];

export default function Files({ active = true, paused = false, preview = null }) {
  const [manual, dispatch] = useReducer(mailStep, initialMail);
  const state = frames[preview] ?? manual;
  const [recipient, setRecipient] = useState("maya@example.test");
  const [date, setDate] = useState("2027-05-13");
  const motion = useStageMotion(active, paused);
  const documentRef = useRef(null);
  const sheetRef = useRef(null);
  const pickupOrigin = useRef(null);
  const validation = state.filename ? checkFilename(state.filename) : null;
  const { letter } = state;
  const delivered = letter?.delivered;
  const queued = !!letter && !delivered;
  const phase = delivered ? "delivered" : queued ? "queued" : validation?.accepted ? "ready" : "empty";
  const filename = letter?.filename || state.filename;

  useLayoutEffect(() => {
    const origin = preview === 3 ? documentRef.current?.getBoundingClientRect() : pickupOrigin.current;
    pickupOrigin.current = null;
    if (!delivered || !motion || !origin || !sheetRef.current?.animate) return;
    const sheet = sheetRef.current;
    // Resolve both anchors in the unrotated table, outside the envelope's clipping stack.
    const bounds = sheet.getBoundingClientRect();
    const x = origin.left + origin.width / 2 - bounds.left - bounds.width / 2;
    const y = origin.top + origin.height / 2 - bounds.top - bounds.height / 2;
    const slices = [...sheet.children].map((slice, index) => {
      const spread = index - 3.5;
      return slice.animate([
        { transform: `translate(${x}px,${y}px) scale(${origin.width/bounds.width},${origin.height/bounds.height})`, opacity: 1 },
        { offset: .46, transform: `translate(${x * .52}px,${y * .5 - 28 + spread * 5}px) scale(.36,.48)`, opacity: 1 },
        { offset: .84, transform: "translateY(-28px) rotate(-1deg)", opacity: 1 },
        { transform: "translateY(-20px) rotate(-1deg)", opacity: 0 },
      ], { duration: 730, delay: index * 24, easing: "cubic-bezier(.32,.02,.28,1)", fill: "both" });
    });
    return () => slices.forEach(animation => animation.cancel());
  }, [delivered, motion, preview]);

  function schedule(event) {
    event.preventDefault();
    dispatch({ type: "schedule", recipient, date });
  }

  function advance(sameDay = false) {
    const next = mailStep(manual, { type: "advance", sameDay });
    if (queued && next.letter.delivered && motion && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      pickupOrigin.current = documentRef.current?.getBoundingClientRect();
    }
    dispatch({ type: "advance", sameDay });
  }

  return (
    <div className="route-mail" data-route-stage="files" data-motion={motion} data-phase={phase}
      data-trace={JSON.stringify({
        phase, extension: validation?.extension.toUpperCase(), day: mailDate(state.day),
        due: letter && mailDate(letter.date),
      })}>
      <div className="route-mail-table">
        <div className="route-mail-calendar">
          <span>{preview == null ? "Local simulation" : "Sample replay"}</span>
          <time dateTime={state.day}>{mailDate(state.day)}</time>
        </div>
        <div className="route-mail-station">
          <div className="route-mail-tray" data-artifact={phase === "empty" ? "files" : undefined}>
            <span>Outbox</span>
            <div className="route-mail-tab">{queued ? mailDate(letter.date) : "Dispatch"}</div>
            {(phase === "ready" || queued || preview === 3) && <div style={preview === 3 ? {visibility:"hidden"} : undefined} className="route-mail-document" ref={documentRef} data-artifact="files">
              <span>Attachment</span>
              <strong>{filename}</strong>
              <i aria-hidden="true" />
            </div>}
          </div>
          <div className="route-mail-inbox">
            <span>Recipient inbox</span>
            <div className="route-mail-envelope" aria-hidden="true" data-artifact={delivered ? "files" : undefined}>
              <div className="route-mail-liner" />
              <div className="route-mail-received-sheet" />
              <div className="route-mail-flaps" />
              <div className="route-mail-stamp" />
            </div>
          </div>
          <div className="relay-sheet" aria-hidden="true" ref={sheetRef}>
            {Array.from({length:8}, (_, i) => <i key={i} style={{clipPath:`inset(${i*12.5}% 0 ${(7-i)*12.5}% 0)`}} />)}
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
            <select value={manual.filename} disabled={!!manual.letter}
              onChange={(event) => dispatch({ type: "choose", filename: event.target.value })}>
              <option value="">Choose a file</option>
              {fileSamples.map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label>Recipient
            <input type="email" value={recipient} required disabled={!!manual.letter}
              onChange={(event) => setRecipient(event.target.value)} />
          </label>
          <label>Delivery date
            <input type="date" value={date} min={manual.day} required disabled={!!manual.letter}
              onChange={(event) => setDate(event.target.value)} />
          </label>
          <button className="route-mail-post" type="submit" disabled={!!manual.letter || !manual.filename || !checkFilename(manual.filename).accepted}>Schedule attachment</button>
        </form>
        <div className="route-mail-clock">
          <button type="button" onClick={() => advance()}>Advance one day</button>
          {queued && letter.date === state.day && (
            <button type="button" onClick={() => advance(true)}>Run today’s pickup</button>
          )}
        </div>
        <p className="route-mail-status" role="status" aria-live={preview == null ? "polite" : "off"}>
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

Files.propTypes = { preview: PropTypes.number, active: PropTypes.bool, paused: PropTypes.bool };
