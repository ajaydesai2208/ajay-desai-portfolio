import "./proof.css";

export default function Proof() {
  return (
    <div className="proof44" role="group" aria-label="Three project examples with sample data">
      <div className="wrap">
        <div className="proof44-credit">Three near misses <span>Sample data</span></div>
        <div className="proof44-table">
          <a href="#finsight" id="proof-finsight" className="proof44-bank" data-project-origin="" data-beat="">
            <span className="proof44-title">Finsight AI ↗</span>
            <div className="proof44-roll">
              <p><span>TX-01 · Paper Moon</span> $12</p>
              <p className="proof44-twin"><span>TX-01 · Duplicate</span> <s>$12</s></p>
              <p><span>North Market</span> $34</p>
              <p className="proof44-new"><span>New purchase</span> +$8</p>
              <strong>Bank total <b>$54</b></strong>
            </div>
            <small>Same ID, counted once.</small>
          </a>
          <a href="#lapchat" id="proof-lapchat" className="proof44-relay" data-project-origin="" data-beat="">
            <span className="proof44-title">Lapchat ↗</span>
            <div className="proof44-network">
              <div className="proof44-endpoints"><span>Studio</span><span>Workshop</span></div>
              <svg viewBox="0 0 300 138" aria-hidden="true" fill="none">
                <path stroke="#365356" d="M16 4V132M284 4V132"/>
                {["M16 14L284 34","M284 42L167 56","M16 78L284 98","M284 108L16 128"].map((d,i) =>
                  <g key={d} style={{"--turn": i}}>
                    <path d={d} stroke="currentColor" pathLength="1"/>
                    <circle cx={[284,167,284,16][i]} cy={[34,56,98,128][i]} r="4" fill="currentColor" />
                  </g>
                )}
              </svg>
              <span className="proof44-call">LC-01</span>
              <span className="proof44-ack">ACK lost ×</span>
              <span className="proof44-retry">Retry LC-01</span>
              <strong>Delivered <b>1 stored</b></strong>
            </div>
            <small>Two sends. One message.</small>
          </a>
          <a href="#feedback" id="proof-feedback" className="proof44-read" data-project-origin="" data-beat="">
            <span className="proof44-title">Feedback Insights ↗</span>
            <div className="proof44-page">
              <blockquote>“Search keeps timing out. Please let me <mark>save my filters</mark>.”</blockquote>
              <p>Negative · Search</p>
              <strong><s>Request missed</s> <b>Save filters</b></strong>
            </div>
            <small>Right sentiment. Missed request.</small>
          </a>
        </div>
      </div>
    </div>
  );
}
