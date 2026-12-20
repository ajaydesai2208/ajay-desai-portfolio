import { useRef, useState } from "react";
import { contactEmail } from "../constants";

export default function Film() {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  const [portrait, setPortrait] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <>
      <button className="watch" aria-haspopup="dialog" onClick={() => {
        setPortrait(matchMedia("(orientation: portrait)").matches);
        setFailed(false);
        setOpen(true);
        dialog.current.showModal();
      }}>
        <span aria-hidden="true">▶</span> Watch the film <small>00:54</small>
      </button>
      <dialog ref={dialog} className="film" aria-labelledby="film-title" onClose={() => {
        if (!dialog.current.open) setOpen(false);
      }}>
        <div className="film-bar">
          <h2 id="film-title">Ajay Desai · Selected work</h2>
          <button aria-label="Close film" onClick={() => dialog.current.close()}>×</button>
        </div>
        {open && !failed && <video controls playsInline autoPlay muted poster={portrait ? "/film/vertical.jpg" : "/film/poster.jpg"}
          aria-label="Silent portfolio film" onError={() => setFailed(true)}>
          {portrait && <source src="/film/vertical.mp4" type="video/mp4" />}
          <source src="/film/ajay.mp4" type="video/mp4" />
          <source src="/film/ajay.webm" type="video/webm" />
        </video>}
        {failed && <div role="alert">Playback unavailable. <button onClick={() => setFailed(false)}>Try again</button> · <a href="/film/ajay.webm" download>Download WebM</a></div>}
        <details>
          <summary>Read the film</summary>
          <p>00:00 · Ajay Desai, software engineer. An explorer rises above a sunlit ridge. The tether turns into a timeline.</p>
          <p>00:05 · Faster claims reporting at LTIMindtree, legal search at Syracuse, a trading view at JPMorgan Chase, and AI tools with human approval at Revvable.</p>
          <p>00:13 · FinQuant puts two synthetic stocks on the same starting line. A gained 16.7%, B gained 5%. Finsight skips one duplicate across two imports, leaving three transactions totaling $54.</p>
          <p>00:25 · Lapchat delivers a message. The receipt gets lost, so the sender retries. This time the acknowledgment arrives.</p>
          <p>00:31 · A fictional library policy allows two renewals unless another reader has a hold. The highlighted passage explains why the answer is no. Feedback Insights catches a model that identified the sentiment and themes but missed “Please let me save my filters.”</p>
          <p>00:43 · Ajay’s portrait appears above the valley. “My favorite compliment is ‘Wait, that’s it?’ Getting there takes a little work.” Building something interesting? <a className="text-link" href={`mailto:${contactEmail}`}>{contactEmail}</a></p>
        </details>
      </dialog>
    </>
  );
}
