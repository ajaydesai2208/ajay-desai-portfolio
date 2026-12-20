export default function About() {
  return (
    <section id="about" aria-labelledby="about-title">
      <div className="wrap portrait">
        <div className="greeting">
          <p className="eyebrow">About · New York, NY</p>
          <h2 className="section-title" id="about-title">Hey, I’m <em>Ajay.</em></h2>
        </div>
        <figure className="sunprint">
          <img loading="lazy" src="/flight/ajay-sm.webp" srcSet="/flight/ajay-sm.webp 860w, /flight/ajay.webp 1600w" sizes="(max-width:759px) 80vw, 35vw" alt="Ajay Desai outdoors in the evening sun" />
          <svg viewBox="0 0 400 500" aria-hidden="true">
            <path pathLength="1" d="M49 486C-43 282 5 1 200 1S446 278 350 486"/>
            <circle cx="63" cy="61" r="7" />
          </svg>
        </figure>
        <div className="bio">
          <p>I’m usually somewhere between figuring out what a product should do and making sure it still works when things go sideways.</p>
          <p>I build backend services in Go and Java, interfaces in React and TypeScript, and AI tools in Python. Lately I’ve been thinking about where to trust a model and where to insist on code.</p>
          <blockquote>My favorite compliment is <em>“Wait, that’s it?”</em></blockquote>
          <p>Getting there usually takes a little work.</p>
          <a className="text-link" href="#experience">See where I’ve worked ↓</a>
        </div>
      </div>
    </section>
  );
}
