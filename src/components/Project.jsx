import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import ProjectDetails from "./ProjectDetails";

const captions = {
  merge: "Transaction ledger",
  compare: "Six trading sessions",
  mesh: "Delivery simulator",
  legal: "Fictional policy",
  evaluate: "Extraction review",
  feed: "Title search · Local preview",
};

function WorkIllustration({ illustration }) {
  const figure = useRef(null);
  const [Study, setStudy] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    function load() {
      import("./Instruments").then(module => {
        if (active) setStudy(() => module.default);
      }).catch(() => { if (active) setFailed(true); });
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        load();
      }
    }, { rootMargin: "600px" });
    observer.observe(figure.current);
    return () => { active = false; observer.disconnect(); };
  }, []);

  return (
    <figure ref={figure} className="work-figure" data-study={illustration}>
      <figcaption><span>Synthetic data</span> {captions[illustration]}</figcaption>
      {Study ? <Study illustration={illustration} /> : failed ?
        <p role="alert">Study unavailable. <button className="work-instrument-button" onClick={() => location.reload()}>Reload to retry</button></p> : <p>Loading example…</p>}
    </figure>
  );
}

WorkIllustration.propTypes = { illustration: PropTypes.oneOf(Object.keys(captions)).isRequired };

function Project({ project, chapter }) {
  const [open, setOpen] = useState(false);
  const { title, description, href } = project;
  const internal = href.startsWith("#");

  return (
    <article itemScope itemType="https://schema.org/SoftwareSourceCode" className={chapter ? "work-chapter" : "work-archive-row"}>
      <div className="work-copy">
        {chapter && <p className="work-kicker">{chapter.subject}</p>}
        <h3 itemProp="name">{title}</h3>
        <p itemProp="description">{description}</p>
        {chapter && <div className="work-decision"><strong>{chapter.lead}</strong><p>{chapter.choice}</p></div>}
        <div className="work-actions">
          <a itemProp={internal ? "url" : "codeRepository"} href={href} aria-label={internal ? undefined : `View repository for ${title}`} target={internal ? undefined : "_blank"} rel={internal ? undefined : "noopener noreferrer"}>
            {internal ? "Syracuse role" : "View repository"} <span aria-hidden="true">{internal ? "↑" : "↗"}</span>
          </a>
          <button type="button" aria-haspopup="dialog" aria-label={`Details for ${title}`} onClick={() => setOpen(true)}>
            Details <span aria-hidden="true">+</span>
          </button>
        </div>
      </div>
      {chapter && <WorkIllustration illustration={chapter.illustration} />}
      {open && <ProjectDetails project={project} onClose={() => setOpen(false)} />}
    </article>
  );
}

Project.propTypes = {
  project: ProjectDetails.propTypes.project,
  chapter: PropTypes.shape({
    illustration: WorkIllustration.propTypes.illustration,
    subject: PropTypes.string.isRequired,
    lead: PropTypes.string.isRequired,
    choice: PropTypes.string.isRequired,
  }),
};

export default Project;
