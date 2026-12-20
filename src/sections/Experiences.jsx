import { Timeline } from "../components/Timeline";
import { experiences } from "../constants";
import "./work.css";
import "./career.css";

export default function Experiences() {
  return (
    <section className="work-section work-experience" id="experience" aria-labelledby="experience-title">
      <div className="wrap work-wrap">
        <header className="work-intro">
          <p className="eyebrow work-kicker">Experience</p>
          <h2 className="section-title work-title" id="experience-title">Where I’ve <em>worked.</em></h2>
        </header>
        <Timeline data={experiences} />
      </div>
    </section>
  );
}
