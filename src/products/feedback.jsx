import PropTypes from "prop-types";
import { useReducer } from "react";
import { playCue } from "../components/media-sound.js";
import { feedbackInbox, initialReview, readReview, updateReview } from "./signal/feedback-model.js";
import "./signal/feedback.css";
import "./paper43.css";

export default function Feedback({ active, paused }) {
  const [review, dispatch] = useReducer(updateReview, initialReview);
  const { comment, extracted, scores } = readReview(review);
  const evidenceStart = comment.evidence ? comment.excerpt.indexOf(comment.evidence) : -1;
  const missing = Boolean(scores && comment.request && !scores[2].score);
  const complete = review.view === "complete";
  const fields = [extracted.sentiment, extracted.themes.join(", "), extracted.requests.join(", ") || "None found"];

  function toggleExtraction() {
    if (scores && comment.id === "search") {
      dispatch({ type: "compare" });
      if (missing) playCue("recover");
    } else {
      dispatch({ type: "reveal" });
    }
  }

  return (
    <div className="signal-feedback" data-active={active} data-still={paused}>
      <div className="signal-feedback-desk">
        <nav className="signal-feedback-inbox" aria-label="Feedback inbox">
          <div className="signal-feedback-label"><strong>Inbox</strong><span>Sample comments</span></div>
          <ul>
            {feedbackInbox.map(({ id, topic }, index) => (
              <li key={id}>
                <button type="button" aria-pressed={id === review.id} onClick={() => dispatch({ type: "select", id })}>
                  <span aria-hidden="true">0{index + 1}</span>{topic}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <figure className="signal-feedback-paper" data-artifact data-missing={missing} data-compared={complete}>
          <figcaption>Customer comment</figcaption>
          <blockquote key={review.id}>
            {evidenceStart < 0 ? comment.excerpt : <>
              {comment.excerpt.slice(0, evidenceStart)}
              <mark data-phrase>{comment.evidence}</mark>
              {comment.excerpt.slice(evidenceStart + comment.evidence.length)}
            </>}
          </blockquote>
          <span className="signal-feedback-annotation">
            {missing ? "Request missed" : scores && comment.request ? "Request captured" : ""}
          </span>
        </figure>

        <section className="signal-feedback-result" aria-label="Extraction review">
          <div className="signal-feedback-label"><strong>Extraction</strong><span>Scripted fixture</span></div>
          <div className="signal-feedback-fields" aria-live="polite">
            {scores ? (
              <dl>
                {scores.map(({ label, score, count, matched }, index) => (
                  <div key={label} data-missed={score === 0}>
                    <dt>{label}</dt>
                    <dd>
                      {label === "Requests" && complete ? (
                        <span className="paper43-action"><span>Proposed action</span><strong>{fields[index]}</strong></span>
                      ) : fields[index]}
                      <small>{count ? `${matched}/${count} match`
                        : score ? "No request expected or found" : "Unexpected request"}</small>
                    </dd>
                  </div>
                ))}
              </dl>
            ) : <p>Check what made it through.</p>}
          </div>
          <button type="button" onClick={toggleExtraction}>
            {!scores ? "Reveal extraction" : comment.id !== "search" ? "Hide extraction" :
              complete ? "Show missed extraction" : "Compare complete extraction"}
          </button>
        </section>
      </div>
    </div>
  );
}

Feedback.propTypes = { active: PropTypes.bool.isRequired, paused: PropTypes.bool.isRequired };
