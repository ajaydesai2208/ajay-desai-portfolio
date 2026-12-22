import PropTypes from "prop-types";
import { useEffect, useId, useReducer, useRef, useState } from "react";
import { playCue } from "../components/media-sound.js";
import { clockTick, initialChat, maxRetries, retrySpeed, updateChat } from "./signal/lapchat-model.js";
import "./signal/lapchat.css";
import "./signal43.css";

const sendLabel = {
  ready: "Ready to send",
  pending: "Waiting for acknowledgment",
  delivered: "Delivered",
  failed: "Unconfirmed · retries exhausted",
};

export default function Lapchat({ active, paused }) {
  const [chat, dispatch] = useReducer(updateChat, initialChat);
  const [clockPaused, setClockPaused] = useState(false);
  const composerId = useId();
  const linkId = useId();
  const lastTransmission = useRef("");
  const { wire, remaining, lastLink } = chat;
  const pending = wire.phase === "pending";
  const transmission = wire.broadcasts ? `${wire.message}-${wire.broadcasts}` : "";

  useEffect(() => {
    if (lastTransmission.current === transmission) return;
    lastTransmission.current = transmission;
    if (!transmission || !active || paused) return;
    if (wire.retries) playCue("retry");
    else if (lastLink !== "online") playCue("lost");
    if (lastLink === "online") {
      const acknowledgment = window.setTimeout(() => playCue("reply"), 160);
      return () => window.clearTimeout(acknowledgment);
    }
  }, [active, lastLink, paused, transmission, wire.retries]);

  useEffect(() => {
    if (!active || paused || clockPaused || !pending) return;

    let timer;
    function syncClock() {
      window.clearInterval(timer);
      if (document.hidden) return;
      timer = window.setInterval(() => {
        if (!document.hidden && !document.documentElement.hasAttribute("data-paused")) {
          dispatch({ type: "tick" });
        }
      }, clockTick);
    }

    syncClock();
    document.addEventListener("visibilitychange", syncClock);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", syncClock);
    };
  }, [active, paused, clockPaused, pending, wire.broadcasts]);

  const code = wire.message ? `LC-${String(wire.message).padStart(2, "0")}` : "—";
  const nextEvent = wire.retries === maxRetries ? "Failure check" : `Retry ${wire.retries + 1} of ${maxRetries}`;
  const receiverLabel = wire.received > 1 ? "Same ID · existing row updated" : wire.received ? "Message received" : "No message received";
  const ackLabel = lastLink === "online" ? "ACK returned" : lastLink === "lost" ? "ACK lost" : "No ACK";
  const stored = Number(wire.received > 0);

  return (
    <div className="signal-lap" data-active={active} data-still={paused || clockPaused} data-phase={wire.phase}>
      <div className="signal-lap-top">
        <span>Local link simulation</span>
        <span>Nominal retry timing · {retrySpeed}×</span>
      </div>
      <div className="signal-lap-bench">
        <section className="signal-lap-device" aria-label="Studio sender">
          <header><span>Studio</span><span>Sender</span></header>
          <div className="signal-lap-screen">
            <div className="signal-lap-readout"><span>{code}</span><span>{wire.broadcasts} sent</span></div>
            <p className={chat.sent ? "signal-lap-bubble" : "signal-lap-placeholder"}>{chat.sent || "Your message will appear here."}</p>
            <p className="signal-lap-status" role="status" aria-live="off">{sendLabel[wire.phase]}</p>
          </div>
        </section>

        <div className="signal-lap-channel" aria-label="Last transmission" data-artifact="lapchat"
          data-ack={lastLink} data-retry={wire.retries > 0}>
          <div className="signal-lap-lane">
            <span>{lastLink === "offline" ? "Signal lost" : wire.retries ? "Same ID retried" : "Message"}</span>
            <i aria-hidden="true">{transmission && <b key={transmission} data-drop={lastLink === "offline"} />}</i>
          </div>
          <div className="signal-lap-lane signal-lap-return">
            <i aria-hidden="true">
              {lastLink && lastLink !== "offline" && <b key={transmission} data-drop={lastLink === "lost"} />}
              {lastLink === "lost" && <span className="signal43-break" key={`break-${transmission}`} />}
            </i>
            <span>{ackLabel}</span>
          </div>
        </div>

        <section className="signal-lap-device signal-lap-workshop" aria-label="Workshop receiver">
          <header><span>Workshop</span><span>Receiver</span></header>
          <div className="signal-lap-screen">
            <div className="signal-lap-readout"><span>{wire.received ? code : "—"}</span><span>{stored} stored</span></div>
            <p className={wire.received ? "signal-lap-bubble" : "signal-lap-placeholder"}>
              {wire.received ? chat.sent : "Waiting for a message."}
              {wire.received > 1 && <span aria-hidden="true" className="signal43-retained" key={transmission} />}
            </p>
            <p className="signal-lap-status" role="status" aria-live="off">{receiverLabel}</p>
          </div>
        </section>
      </div>
      <div className="signal-lap-console">
        <form onSubmit={(event) => { event.preventDefault(); dispatch({ type: "send" }); }} autoComplete="off">
          <label htmlFor={composerId}>Compose</label>
          <div className="signal-lap-composer">
            <input id={composerId} value={chat.draft} maxLength={140} onChange={(event) => dispatch({ type: "draft", value: event.target.value })} />
            <button type="submit" aria-disabled={pending || !chat.draft.trim()}>Send</button>
          </div>
          <p className="signal-lap-receipt" aria-live="polite" aria-atomic="true">
            <span>Receiver · {wire.received ? `${code} · ` : ""}{stored} stored{wire.received > 1 && " · Same ID"}</span>
            <strong>{sendLabel[wire.phase]}</strong>
            {lastLink === "lost" && <span className="signal43-lost-readout">ACK lost on return</span>}
          </p>
        </form>
        <div className="signal-lap-link signal43-connection">
          <label htmlFor={linkId}>Connection</label>
          <select id={linkId} value={wire.link} onChange={(event) => dispatch({ type: "link", value: event.target.value })}>
            <option value="online">Connected</option>
            <option value="lost">Drop acknowledgments</option>
            <option value="offline">Link down</option>
          </select>
        </div>
        <div className="signal-lap-clock">
          <p>{pending ? `${nextEvent} · ${Math.ceil(remaining / 1000)}s` : "Retry clock"}</p>
          <div>
            <button type="button" disabled={paused} onClick={() => setClockPaused(!clockPaused)}>
              {paused ? "Paused" : clockPaused ? "Resume" : "Pause"}
            </button>
            <button type="button" aria-disabled={!pending} onClick={() => dispatch({ type: "advance" })}>Step</button>
          </div>
        </div>
      </div>
    </div>
  );
}

Lapchat.propTypes = { active: PropTypes.bool.isRequired, paused: PropTypes.bool.isRequired };
