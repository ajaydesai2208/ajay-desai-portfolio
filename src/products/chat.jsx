import { useLayoutEffect, useReducer, useRef, useState } from "react";
import PropTypes from "prop-types";
import { playCue } from "../components/media-sound.js";
import { address, initialTerminal, terminalStep } from "./route/terminal-model.js";
import { useStageMotion } from "./route/use-stage-motion.js";
import "./route/terminal.css";
import "./signal43.css";
import "./relays.css";

const names = { server: "Sam", client: "Riley" };
const scripts = { server: "chat_server.py", client: "chat_client.py" };
const panelStatus = {
  stopped: { server: "Stopped", client: "Idle" },
  listening: { server: "Listening", client: "Idle" },
  prompt: { server: "Connected", client: "Connected" },
  waiting: { server: "Connected", client: "Waiting for server" },
  "server-exited": { server: "Closed", client: "At prompt" },
  closed: { server: "Closed", client: "Closed" },
};
const sessionStatus = {
  stopped: "Start Sam’s server to open the session.",
  listening: "Sam is listening. Connect Riley’s client.",
  prompt: "Connected. Riley can send a line.",
  waiting: "Riley is waiting in receive. Sam can reply or send bye.",
  "server-exited": "Sam exited. Riley will see the close on the next receive.",
  closed: "Session closed. Start the server to try again.",
};

function Shell({ side, state, controlPhase, text, setText, onSend, onCommand, controlRef }) {
  const server = side === "server";
  const name = names[side];
  const { phase, exit } = state;
  const hasPrompt = server
    ? controlPhase === "prompt" || controlPhase === "waiting"
    : controlPhase === "prompt" || controlPhase === "server-exited";
  const lines = state[side];
  const closed = phase === "closed";
  const listening = controlPhase === "listening";

  return (
    <section className="route-terminal-panel" aria-label={`${name}’s ${side} terminal`} data-shell={side}>
      <div className="route-terminal-title">
        <span>{side} · {name}</span><span data-status={panelStatus[phase][side]}>{panelStatus[phase][side]}</span>
      </div>
      <div className="route-terminal-screen">
        <div className="route-terminal-log" data-artifact={server ? "chat" : undefined}>
          {closed && (!server || exit === "client") ? (
            <p>{server ? "Connection closed." : "Disconnected from the server."}</p>
          ) : <>
            <p className="route-terminal-command">$ python {scripts[side]}</p>
            {server && phase !== "stopped" && <p>Server listening on {address}</p>}
            {server && !["stopped", "listening"].includes(phase) && <p>[+] Riley connected</p>}
            {!server && !["stopped", "listening"].includes(phase) && <p>Connected to the server at {address}</p>}
            {lines.length > 0 && <ol className="route-terminal-lines" aria-label={`${name}’s transcript`}>
              {lines.map(({ id, who, message, time }, index) => (
                <li key={id} className={who === name ? "route-terminal-sent" : "route-terminal-received"}
                  data-receiving={who !== name && index === lines.length - 1}>
                  {who === name ? <><span>{name}-&gt;</span> {message}</> : <>
                    {server && "Client: "}<time>{time}</time> {who}: {message}
                  </>}
                </li>
              ))}
            </ol>}
            {server && exit === "server" && <p className="route-terminal-ended">You disconnected from the chat.</p>}
          </>}
          {!server && phase === "waiting" && <p className="route-terminal-wait">Waiting for server…</p>}
        </div>
        <div className="route-terminal-action">
          {hasPrompt && (
            <form onSubmit={(event) => { event.preventDefault(); onSend(side, text); }}>
              <label className="route-terminal-input">
                <span aria-hidden="true">{name}-&gt;</span>
                <input aria-label={`${name}’s message`} ref={controlRef} value={text}
                  onChange={(event) => setText(event.target.value)} maxLength={100}
                  autoComplete="off" spellCheck="false" required />
              </label>
              <div className="route-terminal-buttons">
                <button type="submit">{server ? "Send from server" : "Send from client"}</button>
                <button type="button" aria-label={`Send bye from ${side}`} onClick={() => onSend(side, "bye")}>Send bye</button>
              </div>
            </form>
          )}
          {server && (controlPhase === "stopped" || controlPhase === "closed") && (
            <button type="button" className="signal43-start" ref={controlRef} onClick={() => onCommand("start")}>Start server</button>
          )}
          {!server && listening && (
            <button type="button" ref={controlRef} onClick={() => onCommand("connect")}>Connect client</button>
          )}
        </div>
      </div>
    </section>
  );
}

Shell.propTypes = {
  side: PropTypes.string, controlPhase: PropTypes.string, state: PropTypes.object, text: PropTypes.string, setText: PropTypes.func,
  onSend: PropTypes.func, onCommand: PropTypes.func, controlRef: PropTypes.object,
};

const samples = { client: "Ready?", server: "Ready." };

const connected = terminalStep(terminalStep(initialTerminal, {type:"start"}), {type:"connect"});
const requested = terminalStep(connected, {type:"client", text:samples.client});
const disconnected = terminalStep(requested, {type:"server", text:"bye"});
const frames = [initialTerminal, connected, requested, disconnected];
const captions = ["Start Sam’s server to try the session.", "Both endpoints connected.", "Riley asks “Ready?” and waits for a reply.", "Sam sends bye. Riley sees the connection close."];

export default function Chat({ active = true, paused = false, preview = null }) {
  const motion = useStageMotion(active, paused);
  const [manual, dispatch] = useReducer(terminalStep, initialTerminal);
  const state = frames[preview] ?? manual;
  const [drafts, setDrafts] = useState(samples);
  const serverRef = useRef(null);
  const clientRef = useRef(null);
  const focusSide = useRef(null);

  useLayoutEffect(() => {
    if (!focusSide.current) return;
    const target = focusSide.current === "server" ? serverRef : clientRef;
    if (active) target.current?.focus();
    focusSide.current = null;
  }, [state, active]);

  function command(type) {
    if (type === "start") setDrafts(samples);
    focusSide.current = "client";
    dispatch({ type });
  }

  function send(side, text) {
    const action = { type: side, text };
    const next = terminalStep(manual, action);
    const newest = next.client.at(-1);
    if (active && !paused && newest?.who === names.server && newest.id !== manual.client.at(-1)?.id) {
      playCue("reply");
    }
    if (next.phase === "closed" || next.phase === "waiting") focusSide.current = "server";
    else if (next.phase === "prompt" || next.phase === "server-exited") focusSide.current = "client";
    setDrafts((previous) => ({ ...previous, [side]: "" }));
    dispatch(action);
  }

  const closed = state.phase === "closed" || state.phase === "server-exited";
  const queued = state.pending.length;
  const outbound = state.server.at(-1)?.who === names.client;
  const lastReply = state.client.at(-1)?.who === names.server;
  const signal = closed ? "cut" : state.phase === "stopped" ? "idle" :
    state.phase === "listening" ? "listen" : !state.next ? "connect" :
      outbound && lastReply ? "exchange" : outbound ? "request" :
        queued ? "queue" : "reply";

  return (
    <div className="route-terminal" data-route-stage="chat" data-motion={motion} data-phase={state.phase}
      data-trace={JSON.stringify({
        phase: state.phase, status: panelStatus[state.phase], pending: state.pending.length,
        reply: state.client.at(-1)?.who === names.server, port: address.split(":")[1],
      })}>
      <div className="route-terminal-rack">
        <span>{preview == null ? "Local simulation" : "Sample replay"}</span>
        <code>{address}</code>
      </div>
      <div className="relay-scope" data-signal={signal} key={state.phase + state.next}>
        <span>Sam</span>
        <svg viewBox="0 0 420 48" preserveAspectRatio="none" aria-hidden="true">
          <path d="M9 24H411" strokeDasharray="1 5" stroke="#486458" />
          <g fill="none" stroke="currentColor">
            <path d="M9 24 H45 L59 10 H361 L375 24 H411 M9 24 H45 L59 38 H361 L375 24 H411" opacity=".32"/>
            <path className="relay-rx" pathLength="100" d="M411 24 H375 L361 38 H59 L45 24 H9"/>
            <path className="relay-tx" pathLength="100" d="M9 24 H45 L59 10 H361 L375 24 H411"/>
            <path className="relay-ping" d="M22 16 Q30 24 22 32 M29 11 Q41 24 29 37 M36 6 Q53 24 36 42"/>
          </g>
          <path className="relay-cut" d="M188 24H232" stroke="#0c1717" strokeWidth="38" />
          <path className="relay-cut" d="M200 31l11-14m-2 14 11-14" stroke="#ffb198" strokeWidth="3"/>
        </svg>
        <span>Riley</span>
        {queued > 0 && <small>{queued} queued for Riley</small>}
      </div>
      <div className="route-terminal-pair">
        <Shell side="server" state={state} controlPhase={manual.phase} text={drafts.server} controlRef={serverRef} onCommand={command}
          setText={(server) => setDrafts((drafts) => ({ ...drafts, server }))} onSend={send} />
        <Shell side="client" state={state} controlPhase={manual.phase} text={drafts.client} controlRef={clientRef} onCommand={command}
          setText={(client) => setDrafts((drafts) => ({ ...drafts, client }))} onSend={send} />
      </div>
      <p className="route-terminal-status" role="status" aria-live={preview == null ? "polite" : "off"}>{captions[preview] ?? sessionStatus[state.phase]}</p>
    </div>
  );
}

Chat.propTypes = { preview: PropTypes.number, active: PropTypes.bool, paused: PropTypes.bool };
