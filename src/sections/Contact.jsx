import { useState } from "react";
import Resumes from "../components/Resumes";
import CopyEmailButton from "../components/CopyEmailButton";
import { contactEmail, mySocials } from "../constants";
import { emailDraft } from "../flight/draft";
import "./shell4.css";
import "./chapters41.css";
import "./expedition.css";

export default function Contact() {
  const [status, setStatus] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const href = emailDraft(Object.fromEntries(new FormData(event.currentTarget)));
    if (!href) {
      setStatus("Check your name, email and message. Nothing was sent.");
      return;
    }
    setStatus("Send the draft in your email app. If it didn’t open, copy my address above.");
    window.location.href = href;
  }

  return (
    <section className="shell4-contact chapter41-contact" data-scene data-cut="work-contact" id="contact" aria-labelledby="contact-title">
      <div className="chapter41-sky" aria-hidden="true">
        <div className="chapter41-eclipse">
          <img className="chapter41-corona" src="/space/corona.webp" width="1120" height="1120" alt="" loading="lazy" decoding="async" />
          <img className="chapter41-sun" src="/space/sun.webp" width="1120" height="1120" alt="" loading="lazy" decoding="async" />
          <img src="/space/planet.webp" width="1120" height="1120" alt="" loading="lazy" decoding="async" />
        </div>
        <div className="chapter41-horizon" />
      </div>
      <div className="wrap">
        <div className="shell4-contact-layout">
          <div>
            <p className="shell4-meta">Contact · Open to remote work or relocation</p>
            <h2 className="section-title" id="contact-title">What are you building?</h2>
          </div>
          <div className="shell4-contact-methods">
            <a className="shell4-address" href={`mailto:${contactEmail}`}>{contactEmail}</a>
            <div className="shell4-socials">
              {mySocials.filter(item => item.name !== "Email").map(item =>
                <a className="shell4-link" key={item.name} href={item.href}>{item.name} <span aria-hidden="true">↗</span></a>)}
              <CopyEmailButton />
            </div>
            <details className="shell4-draft">
              <summary>Draft a message</summary>
              <form onSubmit={handleSubmit} onInput={() => setStatus("")}>
                <p>Review and send from your own email app.</p>
                <label>Name<input name="name" autoComplete="name" required /></label>
                <label>Email<input name="email" type="email" autoComplete="email" required /></label>
                <label>Message<textarea name="message" rows="4" maxLength={1000} required /></label>
                <button className="action" type="submit">Open email app</button>
                <p role="status">{status}</p>
              </form>
            </details>
          </div>
        </div>
        <Resumes inline />
      </div>
      <div className="expedition">
        <div className="outpost" />
        <button type="button" className="eva" aria-label="Wave to the astronaut" />
      </div>
    </section>
  );
}
