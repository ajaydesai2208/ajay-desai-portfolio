import { useEffect, useId, useRef } from "react";
import PropTypes from "prop-types";

export default function ProjectDetails({ project, onClose }) {
  const { title, description, subDescription, image, tags, href } = project;
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const startedOnBackdrop = useRef(false);
  const titleId = useId();
  const internal = href.startsWith("#");

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    closeRef.current.focus({ preventScroll: true });

    document.body.style.overflow = "hidden";
    document.body.classList.add("modal-open");
    window.dispatchEvent(new CustomEvent("modal-open-change", { detail: true }));

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      document.body.classList.remove("modal-open");
      window.dispatchEvent(new CustomEvent("modal-open-change", { detail: false }));
    };
  }, []);

  return (
    <dialog
      className="work-dialog"
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={(event) => {
        if (!event.currentTarget.open) onClose();
      }}
      onPointerDown={(event) => {
        startedOnBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (startedOnBackdrop.current && event.target === event.currentTarget) event.currentTarget.close();
        startedOnBackdrop.current = false;
      }}
    >
      <div className="work-dialog-inner">
        <header>
          <h3 id={titleId}>{title}</h3>
          <button type="button" ref={closeRef} onClick={() => dialogRef.current.close()} aria-label="Close project details">
            <span aria-hidden="true">×</span>
          </button>
        </header>
        <img className="work-dialog-image" src={image} alt="" decoding="async" />
        <p>{description}</p>
        {subDescription.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        <ul className="work-tags" aria-label="Technologies">
          {tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
        <a
          className="work-dialog-link"
          href={href}
          target={internal ? undefined : "_blank"}
          rel={internal ? undefined : "noopener noreferrer"}
          onClick={internal ? () => {
            dialogRef.current.close();
            document.getElementById(href.slice(1))?.focus({ preventScroll: true });
          } : undefined}
        >
          {internal ? "View Syracuse role" : "View repository"} <span aria-hidden="true">{internal ? "↑" : "↗"}</span>
        </a>
      </div>
    </dialog>
  );
}

ProjectDetails.propTypes = {
  project: PropTypes.shape({
    title: PropTypes.string.isRequired,
    description: PropTypes.string.isRequired,
    subDescription: PropTypes.arrayOf(PropTypes.string).isRequired,
    image: PropTypes.string.isRequired,
    tags: PropTypes.arrayOf(PropTypes.string).isRequired,
    href: PropTypes.string.isRequired,
  }).isRequired,
  onClose: PropTypes.func.isRequired,
};
