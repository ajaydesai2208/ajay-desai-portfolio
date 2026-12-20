import Project from "../components/Project";
import { myProjects } from "../constants";
import "./work.css";

const chapters = [
  { id: 8, illustration: "merge", subject: "01 / Personal finance", lead: "Did I really spend that much?",
    choice: "I use a unique transaction key in PostgreSQL so an overlapping import can’t inflate the answer. Replay a file, then try a budget rule." },
  { id: 5, illustration: "compare", subject: "02 / Investment research", lead: "Which stock gained more?",
    choice: "Python handles the arithmetic. The agent explains the difference with news and filings. Start both lines at 100 and the cheaper stock’s lead becomes obvious." },
  { id: 10, illustration: "mesh", subject: "03 / Local messaging · In progress", lead: "Did that message get through?",
    choice: "I built peer discovery and a persistent outbox into a TypeScript networking core. Drop a receipt to see why a sender might need to try again." },
  { id: 1, illustration: "legal", subject: "04 / Syracuse University", lead: "Where does it say that?",
    choice: "I indexed passages in Weaviate so a question could lead back to a source. Try taking the supporting passage away." },
  { id: 9, illustration: "evaluate", subject: "05 / Applied AI", lead: "Right mood. Wrong answer.",
    choice: "I evaluate sentiment, themes and requests separately. A single score can hide the very feature someone asked for." },
  { id: 4, illustration: "feed", subject: "06 / Mobile video", lead: "How did they make that clip?",
    choice: "I paired the video and its prompt in an Appwrite post. In the React Native app, the title is what makes that post searchable. Try changing it." },
];

export default function Projects() {
  return (
    <section id="projects" className="work-section" aria-labelledby="work-title">
      <div className="wrap work-wrap">
        <header className="work-intro">
          <p className="eyebrow work-kicker">Selected work</p>
          <h2 className="section-title work-title" id="work-title">Things I’ve <em>built.</em></h2>
          <p>Six interactive studies. The projects are real. The examples run locally with sample data.</p>
          <a className="text-link" href="#more-work">More projects ↓</a>
        </header>
        {chapters.map((chapter) => (
          <Project key={chapter.id} project={myProjects.find(p => p.id === chapter.id)} chapter={chapter} />
        ))}
        <div className="work-archive" id="more-work">
          <h3>More <em>projects.</em></h3>
          {myProjects.filter(p => !chapters.some(c => c.id === p.id)).map(project => <Project key={project.id} project={project} />)}
        </div>
      </div>
    </section>
  );
}
