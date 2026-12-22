import { useRef } from "react";
import PropTypes from "prop-types";

const options = [
  ["Software Engineer", "Ajay_Desai_Software_Engineer.pdf"],
  ["Software Engineer — Applied AI", "Ajay_Desai_Software_Engineer_Applied_AI.pdf"],
];

export default function Resumes({ inline = false }) {
  const dialog = useRef(null);
  const links = <div className="downloads">{options.map(([label, file]) =>
    <a key={file} href={`/resumes/${file}`} download>{label} <small>PDF ↓</small></a>)}</div>;
  if (inline) return <div className="resume-pair"><h3 className="eyebrow">Download my résumé</h3>{links}</div>;
  return <>
    <button className="resume-launch" aria-haspopup="dialog" onClick={event => { event.currentTarget.focus({ preventScroll: true }); dialog.current.showModal(); }}>View résumés</button>
    <dialog className="resume-dialog" ref={dialog} aria-labelledby="resume-title">
      <form method="dialog"><h2 id="resume-title">Download a résumé</h2><button aria-label="Close résumés">×</button></form>
      {links}
    </dialog>
  </>;
}
Resumes.propTypes = { inline: PropTypes.bool };
