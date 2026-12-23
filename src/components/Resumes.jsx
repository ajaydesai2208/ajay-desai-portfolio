import { useRef } from "react";
import PropTypes from "prop-types";

const options = [
  ["Software Engineer", "Ajay_Desai_Software_Engineer.pdf", "/space/Ajay_Desai_Software_Engineer.webp"],
  ["Software Engineer — Applied AI", "Ajay_Desai_Software_Engineer_Applied_AI.pdf", "/space/Ajay_Desai_Software_Engineer_Applied_AI.webp"],
];

function attract(event) {
  if (event.pointerType !== "mouse") return;
  const link = event.currentTarget;
  const rect = link.getBoundingClientRect();
  link.style.setProperty("--pull-x", Math.max(-12, (event.clientX - rect.right + 24) * .12) + "px");
  link.style.setProperty("--pull-y", (event.clientY - rect.top - rect.height / 2) * .22 + "px");
}

export default function Resumes({ inline = false }) {
  const dialog = useRef(null);
  const links = <div className="downloads">{options.map(([label, file, preview]) =>
    <a key={file} href={`/resumes/${file}`} download onPointerMove={inline ? attract : undefined}>{label}
      <small>PDF ↓{inline && <img src={preview} loading="lazy" width="81" height="105" alt="" />}</small></a>)}</div>;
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
