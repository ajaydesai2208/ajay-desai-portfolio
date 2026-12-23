import { useState } from "react";
import { retrieveReview, reviewArchive, reviewMemo, reviewQuestions } from "./roleScenes.js";
import "./passive44.css";

export default function Research() {
  const [question, setQuestion] = useState("deadline");
  const [memoAvailable, setMemoAvailable] = useState(true);
  const [hasInput, setHasInput] = useState(false);
  const [directVisit] = useState(() => window.location.hash === "#experience-syracuse");
  const { memo, source, answer } = retrieveReview(question, memoAvailable);

  return (
    <div className="career41-spread" data-role-scene="research">
      <div className="career41-shot research41 passive44" data-scene="" data-input={hasInput || undefined}
        data-trace={source ? "cited" : memo ? "unsupported" : "removed"} data-direct={directVisit || undefined} aria-labelledby="research41-title">
        <figure>
          <figcaption>
            <p>Fictional policy archive</p>
            <h4 id="research41-title">Find the words that support the answer</h4>
          </figcaption>
          <div className="research41-table" data-beat="research">
            <div className="research41-archive" aria-hidden="true">
              {reviewArchive.map(({ number, title, subject, passage }) => {
                const removed = !memoAvailable && passage === reviewMemo;
                return (
                  <div key={number} data-archive-memo={number} data-removed={removed || undefined}>
                    <span>MEMO {number}</span>
                    <strong>{removed ? "Removed" : title}</strong>
                    <p>{removed ? "Unavailable to search" : subject}</p>
                    <i className="research41-baselines" />
                  </div>
                );
              })}
            </div>
            <svg key={"route" + question + memoAvailable} aria-hidden="true" className="citation-route" viewBox="0 0 100 100" preserveAspectRatio="none">
              <path pathLength="1" d="M1 75V51Q1 48 3 48H43" />
              <circle cx="1" cy="75" r="1" />
            </svg>
            <div key={question + memoAvailable} className="research41-paper" data-source={source ? "supported" : "empty"}>
              {memo ? (
                <>
                  <p>{memo.id}</p>
                  <h5>{memo.title}</h5>
                  <blockquote>
                    {memo.before}
                    {source ? <mark>{memo.evidence}</mark> : memo.evidence}
                    {memo.after}
                  </blockquote>
                </>
              ) : (
                <>
                  <p>Retrieval</p>
                  <h5>No relevant passage</h5>
                  <p>Memo 14 is outside the searchable archive.</p>
                </>
              )}
              {source ? (
                <div className="research44-answer" aria-hidden="true">
                  <span>Answer</span>
                  <strong>{answer}</strong>
                </div>
              ) : <span className="research41-empty-mark" aria-hidden="true" />}
            </div>
          </div>
        </figure>
        <div className="career41-controls">
          <div className="career41-choice" role="group" aria-label="Question for the policy archive">
            {Object.entries(reviewQuestions).map(([id, item]) => (
              <button type="button" key={id} aria-pressed={question === id} onClick={() => { setHasInput(true); setQuestion(id); }}>{item.label}</button>
            ))}
          </div>
          <p role="status">
            <strong>{answer}</strong>{" "}
            {source ? `Supported by ${source}.` : memo
              ? `Retrieved ${memo.id}. No supporting passage.`
              : "No quotation or citation available."}
          </p>
          <div className="career41-choice">
            <button type="button" onClick={() => { setHasInput(true); setMemoAvailable(current => !current); }}>
              {memoAvailable ? "Remove memo 14" : "Restore memo 14"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
