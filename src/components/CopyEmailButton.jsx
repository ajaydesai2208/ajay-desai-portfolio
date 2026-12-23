import { contactEmail } from "../constants";
import { useState } from "react";

export default function CopyEmailButton() {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(contactEmail);
      setStatus("Email copied");
      document.dispatchEvent(new Event("email-copied"));
    } catch {
      setStatus("Copy unavailable. Select the address above to copy it.");
    }
  }
  return (
    <button className="action secondary" onClick={copy} aria-live="polite">
      {status || "Copy email"}
    </button>
  );
}
