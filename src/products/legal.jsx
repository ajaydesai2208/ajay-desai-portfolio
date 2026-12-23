import { useStudy, revealAnswer } from "./evidence-flow";
import { EvidenceFlow } from "./EvidenceFlow";
import { useState } from "react";
import PropTypes from "prop-types";
import { initialCase, questions, readCase, updateCase } from "./shelf/legal-model.js";
import "./shelf/legal.css";
import "./paper43.css";

const pageReferences = {
  "Intake checklist": "Item 2",
  "Permit handbook": "Section 4",
  "Filing receipt": "Applicant copy",
};

const supported = updateCase(initialCase, { type: "ask", value: questions.deadline });
const withdrawn = updateCase(supported, { type: "handbook" });
const frames = [initialCase, supported, withdrawn, updateCase(withdrawn, { type: "handbook" })];

export default function Legal({ active, paused, preview = null }) {
  const [state, dispatch, takeover] = useStudy(updateCase, frames, preview);
  const [edited, setDraft] = useState(null);
  const draft = edited ?? state.inquiry;
  const { pages, supportingPage, evidence, inspected } = readCase(state);
  const highlight = supportingPage === inspected;

  function ask(value) {
    dispatch({ type: "ask", value });
    setDraft(value.trim());
  }

  return (
    <div {...takeover} className="shelf-legal" data-trace={evidence?.days ?? state.question ?? "idle"} data-shelf="legal" data-still={paused || !active}>
      {highlight && evidence && <EvidenceFlow legal key={state.inquiry} />}
      <div className="shelf-legal-docket">
        <header className="shelf-legal-label">Fictional permit case file</header>
        <form className="shelf-legal-query" onSubmit={(event) => {
          event.preventDefault();
          ask(draft);
          revealAnswer(event.currentTarget, ".shelf-legal-answer");
        }}>
          <label htmlFor="shelf-legal-question">Ask the file</label>
          <input id="shelf-legal-question" value={draft} onChange={(event) => setDraft(event.target.value)}
            maxLength={140} placeholder="Type a sample question" required />
          <button type="submit" disabled={!draft.trim()}>Ask</button>
        </form>
        <div className="shelf-legal-questions" role="group" aria-label="Sample questions">
          {Object.values(questions).map((question) => (
            <button key={question} type="button" aria-pressed={state.inquiry.toLowerCase() === question.toLowerCase()}
              onClick={event => { ask(question); revealAnswer(event.currentTarget, ".shelf-legal-answer"); }}>{question}</button>
          ))}
        </div>
        <p className="shelf-legal-answer" role="status">
          {evidence ? <><strong key={state.inquiry}>At least {evidence.days} calendar days</strong> before the permit expires.</>
            : state.question ? "No supporting passage" : "Choose a question or inspect a page."}
        </p>
        {state.question && !evidence && (
          <aside className="shelf-legal-related">
            <strong>Related excerpt · {pages[0].title}</strong>
            <p>“{pages[0].text}”</p>
          </aside>
        )}
      </div>

      <div className="shelf-legal-file">
        <div className="shelf-legal-index" role="group" aria-label="Inspect sample pages">
          {pages.map(({ title }) => (
            <button key={title} type="button" aria-pressed={inspected.title === title}
              onClick={() => dispatch({ type: "inspect", title })}>{title}</button>
          ))}
        </div>
        <div className="shelf-legal-stack">
          <article key={inspected.title + state.inquiry} className="shelf-legal-page" data-artifact aria-label="Inspected document" aria-live="polite">
            <p className="shelf-legal-folio">{pageReferences[inspected.title]} · Fictional excerpt</p>
            <h3>{inspected.title}</h3>
            <blockquote>
              <p>
                {inspected.text ?? <>{inspected.before}
                  {highlight ? <mark data-phrase>{inspected.evidence}</mark> : inspected.evidence}
                  {inspected.after}</>}
              </p>
            </blockquote>
          </article>
        </div>
        <button className="shelf-legal-toggle" type="button" onClick={event => {
          dispatch({ type: "handbook" });
          revealAnswer(event.currentTarget, ".shelf-legal-answer");
        }}>
          {state.includeHandbook ? "Remove handbook from sample" : "Restore handbook to sample"}
        </button>
      </div>
    </div>
  );
}

Legal.propTypes = { preview: PropTypes.number, active: PropTypes.bool.isRequired, paused: PropTypes.bool.isRequired };
