import { useId, useState } from "react";
import PropTypes from "prop-types";
import { advanceDelivery, deliveryAttemptLimit, findRenewalEvidence, initialDelivery } from "../flight/field.js";
import "../sections/field-studies.css";

function OrbitDiagram({ delivery, animate, stopAnimation }) {
  const haloId = useId();
  const { message, attempt, status } = delivery;
  const confirmed = status === "confirmed";
  const sent = status !== "ready";

  return (
    <svg className="field-orbit" viewBox="0 0 360 164" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={haloId}>
          <stop stopColor="#162e35" />
          <stop offset="1" stopColor="#10262d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="180" cy="82" rx="180" ry="79" fill={`url(#${haloId})`} />
      <g className="field-orbit-grid">
        <path d="M10 82H350M180 16V148M16 39H34M326 125H344" />
        <ellipse cx="180" cy="82" rx="166" ry="60" />
        <ellipse cx="180" cy="82" rx="140" ry="48" />
        <path d="M180 17v10m0 110v10M101 26l3 8m152 96 3 8M101 138l3-8m152-96 3-8" />
        <circle cx="180" cy="82" r="19" />
        <circle cx="180" cy="82" r="24" strokeDasharray="1 5" />
      </g>
      <path className="field-route field-route-out" data-active={sent} d="M89 82Q180 0 271 82" />
      <path className="field-route field-route-back" data-active={sent} d="M271 82Q180 164 89 82" />
      {sent && !confirmed && <path className="field-route-break" d="m176 119 8 8m0-8-8 8" />}
      <g className="field-device field-device-sender" transform="translate(55 82)">
        <circle r="34" />
        <circle className="field-device-ticks" r="29" />
        <path d="M-16 6V-11h32V6M-20 6h40l3 6h-46Z M-11-6h22" />
        <circle className="field-device-contact" cx="34" r="3" />
      </g>
      <g className="field-device field-device-receiver" transform="translate(305 82)">
        <circle r="34" />
        <circle className="field-device-ticks" r="29" />
        <path d="M-8-15H8a2 2 0 0 1 2 2v26a2 2 0 0 1-2 2H-8a2 2 0 0 1-2-2v-26a2 2 0 0 1 2-2Zm5 4h6m-9 9h12M-2 10h4" />
        <circle className="field-device-contact" cx="-34" r="3" />
      </g>
      {sent && (
        <g key={`${message}-${attempt}-${status}`} data-animate={animate} onAnimationEnd={stopAnimation}>
          <circle className="field-packet" cx="259" cy="72" r="4.5" />
          {confirmed
            ? <path className="field-ack" d="m101 88 5 4-5 4-5-4Z" />
            : <circle className="field-ack field-ack-lost" cx="191" cy="122" r="3" />}
        </g>
      )}
    </svg>
  );
}

OrbitDiagram.propTypes = {
  delivery: PropTypes.shape({
    message: PropTypes.number.isRequired,
    attempt: PropTypes.number.isRequired,
    status: PropTypes.string.isRequired,
  }).isRequired,
  animate: PropTypes.bool.isRequired,
  stopAnimation: PropTypes.func.isRequired,
};

function DeliveryStudy() {
  const [delivery, setDelivery] = useState(initialDelivery);
  const [dropAck, setDropAck] = useState(true);
  const [animate, setAnimate] = useState(false);
  const { message, attempt, status, retryIn } = delivery;
  const deviceStates = {
    ready: ["Ready to send", "Inbox empty"],
    waiting: ["Waiting for ACK", "Received · 1 copy"],
    unconfirmed: ["Unconfirmed", "Received · 1 copy"],
    confirmed: ["Delivery confirmed", "Received · 1 copy"],
  };
  const [sender, receiver] = deviceStates[status];
  const action = {
    ready: "Send message",
    waiting: "Retry message",
    unconfirmed: "Try again",
    confirmed: "Send another",
  }[status];
  const summary = {
    ready: "An acknowledgment (ACK) tells the sender its message arrived.",
    waiting: `Attempt ${attempt} of ${deliveryAttemptLimit}. The message arrived and its ACK was lost. Retry advances the simulated clock by ${retryIn} s.`,
    unconfirmed: `Attempt limit reached (${deliveryAttemptLimit}). Clear Drop acknowledgments and try again to confirm the same message.`,
    confirmed: `Message ${String(message).padStart(2, "0")} confirmed. The receiver kept one copy.`,
  }[status];

  function send(event) {
    setAnimate(event.detail > 0
      && !document.documentElement.hasAttribute("data-paused")
      && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setDelivery((current) => advanceDelivery(current, dropAck));
  }

  function reset() {
    setDelivery(initialDelivery);
    setDropAck(true);
    setAnimate(false);
  }

  return (
    <div className="field-study field-mesh">
      <OrbitDiagram delivery={delivery} animate={animate} stopAnimation={(event) => {
        if (event.target.classList.contains("field-ack")) setAnimate(false);
      }} />
      <dl className="field-devices">
        <div><dt>Sender</dt><dd>{sender}</dd></div>
        <div><dt>Receiver</dt><dd>{receiver}</dd></div>
      </dl>
      <p className="field-outcome" role="status" aria-atomic="true">{summary}</p>
      <div className="field-controls">
        <label className="field-check">
          <input type="checkbox" checked={dropAck} onChange={(event) => setDropAck(event.target.checked)} />
          Drop acknowledgments
        </label>
        <div className="field-buttons">
          <button type="button" className="field-primary" onClick={send}>{action}</button>
          <button type="button" className="field-reset" onClick={reset}>Reset link</button>
        </div>
      </div>
    </div>
  );
}

function LegalStudy() {
  const [includeRule, setIncludeRule] = useState(true);
  const { source, before, highlight, after, days, searched } = findRenewalEvidence(includeRule);
  const supported = days !== null;

  return (
    <div className="field-study field-legal">
      <p className="field-question">When is a permit renewal due?</p>
      <div className="field-finding" role="status" aria-atomic="true">
        <span className="field-finding-label">{supported ? "Supported by the handbook" : "Insufficient evidence"}</span>
        <p>{supported
          ? `File at least ${days} calendar days before the permit expires.`
          : "The checklist mentions renewal without giving a deadline."}</p>
      </div>
      <div className="field-excerpt">
        <p className="field-citation">{source} <span>· {searched} {searched === 1 ? "passage" : "passages"} searched</span></p>
        <blockquote>
          {before}{highlight && <mark>{highlight}</mark>}{after}
        </blockquote>
      </div>
      <div className="field-controls">
        <label className="field-check">
          <input type="checkbox" checked={includeRule} onChange={(event) => setIncludeRule(event.target.checked)} />
          Include renewal rule
        </label>
        <button type="button" className="field-reset" onClick={() => setIncludeRule(true)}>Reset evidence</button>
      </div>
    </div>
  );
}

export default function FieldStudies({ illustration }) {
  if (illustration === "mesh") return <DeliveryStudy />;
  if (illustration === "legal") return <LegalStudy />;
  return null;
}

FieldStudies.propTypes = { illustration: PropTypes.oneOf(["mesh", "legal"]).isRequired };
