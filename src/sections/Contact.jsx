import Resumes from "../components/Resumes";
import { useState } from "react";
import CopyEmailButton from "../components/CopyEmailButton";
import { contactEmail, mySocials } from "../constants";

import { emailDraft } from "../flight/draft";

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
    <section id="contact">
      <img className="valley" loading="lazy" src="/orbit/1.webp" srcSet="/orbit/1-sm.webp 820w, /orbit/1.webp 1672w" sizes="100vw" alt="" />
      <div className="wrap">
        <p className="eyebrow">Contact · Open to remote work or relocation</p>
        <h2>Building something<br/><em>interesting?</em></h2>
        <p className="invitation">I’d love to hear what you’re working on.</p>
        <a className="email" href={`mailto:${contactEmail}`}>{contactEmail}</a>
        <div className="socials">
          <CopyEmailButton />
          {mySocials.filter(item => item.name !== "Email").map(item =>
            <a key={item.name} href={item.href}>{item.name} ↗</a>)}
        </div>
        <details>
          <summary>Draft a message</summary>
          <form onSubmit={handleSubmit} onInput={() => setStatus("")}>
            <p>Review and send from your own email app.</p>
            <label>Name<input name="name" autoComplete="name" required /></label>
            <label>Email<input name="email" type="email" autoComplete="email" required /></label>
            <label>Message<textarea name="message" rows="4" maxLength={1000} required /></label>
            <button className="action">Open email app</button>
            <p role="status">{status}</p>
          </form>
        </details>
        <Resumes inline />
      </div>
    </section>
  );
}
