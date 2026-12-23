import { useRef } from "react";
import PropTypes from "prop-types";
import useStardust from "../career41/useStardust.js";
import { experiences } from "../constants";
import Assembly from "../career41/Assembly";
import Claims from "../career41/Claims.jsx";
import Dealer from "../career41/Dealer.jsx";
import Research from "../career41/Research.jsx";
import Trade from "../career41/Trade.jsx";
import Transfers from "../career41/Transfers.jsx";
import "../career41/career.css";
import "../career41/roles.css";
import "../career41/transfers.css";

const roleScenes = {
  Revvable: { material: "storefront", scene: <Dealer /> },
  "JPMorgan Chase": { material: "tape", scene: <Trade /> },
  "Syracuse University": { material: "paper", scene: <Research /> },
  LTIMindtree: { material: "ledger", scene: <Claims /> },
};

export default function Experiences({ paused }) {
  const root = useRef(null);
  useStardust(root, paused);
  return (
    <section ref={root} className="shell4-experience career41" id="experience" aria-labelledby="experience-title">
      <div className="wrap">
        <h2 className="section-title" id="experience-title">Experience</h2>
        <nav className="companies43" aria-label="Jump to employer">
          {experiences.map(({ job, anchor }) => <a key={anchor} href={"#" + anchor}>{job}</a>)}
        </nav>
        <ol className="career41-roles" role="list">
          {experiences.map(({ job, title, date, summary, detailLabel, contents, anchor }) => (
            <li
              className="career41-role"
              data-career-material={roleScenes[job].material}
              key={job}
              id={anchor}
              tabIndex={anchor ? -1 : undefined}
            >
              {roleScenes[job].material !== "storefront" && <Transfers material={roleScenes[job].material} />}
              <header className="career41-role-header">
                <h3>{job}</h3>
                <div className="career41-role-meta">
                  <p className="career41-position">{title}</p>
                  <p className="career41-date">{date}</p>
                </div>
                <p className="career41-outcome">{summary}</p>
                <div className="scope-view">
                  <canvas className="instrument-drawing" data-story={roleScenes[job].material}
                    width="980" height="460" aria-hidden="true" />
                  <button type="button" className="scope-replay" aria-label={`Replay ${job} illustration`}
                    title="Replay illustration">↻</button>
                </div>
              </header>
              {roleScenes[job].scene}
              {job === "Revvable" && <Assembly />}
              {job === "Revvable" && <button type="button" className="making42 behind43" aria-haspopup="dialog"
                onClick={event => event.currentTarget.dispatchEvent(new Event("show-build-story", { bubbles: true }))}>
                <img loading="lazy" src="/film/publish-thumb.jpg" width="34" height="54" alt="" />
                <span>How I built this ↗<small>Why Publish needed a phone preview</small></span>
              </button>}
              <div className="career41-evidence">
                <p className="career41-label">{detailLabel}</p>
                <ul role="list">
                  {contents.map(({ heading, body }) => (
                    <li key={heading}>
                      <div className="career41-note">
                        <h4>{heading}</h4>
                        <p>{body}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

Experiences.propTypes = { paused: PropTypes.bool.isRequired };
