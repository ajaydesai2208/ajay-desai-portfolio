import { createRoot } from "react-dom/client";
import { useState } from "react";
import Film from "./components/Film";
import Sound from "./components/Sound";
import "./index.css";
import "./orbit.css";

export default function Screening() {
  const [paused, pause] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  return <div className="wrap" style={{paddingTop:"12vh"}}>
    <h1>The Second Copy</h1>
    <div className="routes">
      <Film />
      <Sound />
      <button className="motion-switch" onClick={() => {
        document.querySelectorAll("video").forEach(video => video.pause());
        document.documentElement.toggleAttribute("data-paused", !paused);
        pause(!paused);
      }}>{paused ? "Play motion" : "Pause motion"}</button>
    </div>
  </div>;
}

createRoot(document.getElementById("screen")).render(<Screening />);
