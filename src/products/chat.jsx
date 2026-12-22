import { useLayoutEffect, useReducer, useRef, useState } from "react";
import PropTypes from "prop-types";
import { playCue } from "../components/media-sound.js";
import { address, initialTerminal, terminalStep } from "./route/terminal-model.js";
import { useStageMotion } from "./route/use-stage-motion.js";
import "./route/terminal.css";
import "./signal43.css";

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

function Shell({ side, state, text, setText, onSend, onCommand, controlRef }) {
  const server = side === "server";
  const name = names[side];
  const { phase, exit } = state;
  const hasPrompt = server
    ? phase === "prompt" || phase === "waiting"
    : phase === "prompt" || phase === "server-exited";
  const lines = state[side];
  const closed = phase === "closed";
  const listening = phase === "listening";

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
          {server && (phase === "stopped" || closed) && (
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
  side: PropTypes.string, state: PropTypes.object, text: PropTypes.string, setText: PropTypes.func,
  onSend: PropTypes.func, onCommand: PropTypes.func, controlRef: PropTypes.object,
};

const samples = { client: "Ready?", server: "Ready." };

export default function Chat({ active = true, paused = false }) {
  const motion = useStageMotion(active, paused);
  const [state, dispatch] = useReducer(terminalStep, initialTerminal);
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
    const next = terminalStep(state, action);
    const newest = next.client.at(-1);
    if (active && !paused && newest?.who === names.server && newest.id !== state.client.at(-1)?.id) {
      playCue("reply");
    }
    if (next.phase === "closed" || next.phase === "waiting") focusSide.current = "server";
    else if (next.phase === "prompt" || next.phase === "server-exited") focusSide.current = "client";
    setDrafts((previous) => ({ ...previous, [side]: "" }));
    dispatch(action);
  }

  return (
    <div className="route-terminal" data-route-stage="chat" data-motion={motion} data-phase={state.phase}>
      <div className="route-terminal-rack">
        <span>Local simulation</span>
        <code>{address}</code>
      </div>
      <div className="route-terminal-pair">
        <Shell side="server" state={state} text={drafts.server} controlRef={serverRef} onCommand={command}
          setText={(server) => setDrafts((drafts) => ({ ...drafts, server }))} onSend={send} />
        <Shell side="client" state={state} text={drafts.client} controlRef={clientRef} onCommand={command}
          setText={(client) => setDrafts((drafts) => ({ ...drafts, client }))} onSend={send} />
      </div>
      <p className="route-terminal-status" role="status">{sessionStatus[state.phase]}</p>
    </div>
  );
}

Chat.propTypes = { active: PropTypes.bool, paused: PropTypes.bool };
