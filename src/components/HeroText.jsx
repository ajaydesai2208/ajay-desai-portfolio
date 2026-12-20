import Film from "./Film";
import Resumes from "./Resumes";

export default function HeroText() {
  return (
    <div className="wrap introduction">
      <p className="eyebrow">Software Engineer · AI Agents &amp; Applied AI</p>
      <h1>Ajay <em>Desai</em></h1>
      <p className="example">I like building things that make you wonder why they didn’t exist already.</p>
      <div className="routes">
        <a className="action" href="#projects">Explore my work <span aria-hidden="true">↘</span></a>
        <a className="text-link" href="#contact">Get in touch <span aria-hidden="true">↗</span></a>
      </div>
      <div className="home-tools"><Film /><Resumes /></div>
    </div>
  );
}
