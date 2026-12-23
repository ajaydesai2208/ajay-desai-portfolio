import "./cockpit.css";

const paths = [
  "M84 0 Q104 58 100 128 M103 182 Q81 264 82 325 T79 424 M76 477 L59 540",
  "M148 0 Q165 58 156 128 M148 182 C142 242 116 270 128 341 L133 424 M128 477 L105 540",
];

export default function Cockpit() {
  return <div className="canopy" aria-hidden="true" inert>
    {["port", "starboard"].map(side => (
      <div className={side} key={side}>
        <div className="spar">
          <svg className="bevel" viewBox="0 0 1024 440" preserveAspectRatio="none">
            <path d="M251 438V413L438 135Q453 111 483 105L989 18" strokeWidth="9" />
            <path d="M262 438V417L449 138Q462 118 487 115L983 26" strokeWidth="2" />
            <path d="M206 395L405 108" strokeWidth="5" strokeDasharray="19 5 2 35" />
          </svg>
          <div className="loom">
            <svg viewBox="0 0 256 540" preserveAspectRatio="none">
              {paths.map((path) => (
                <g key={path}>
                  <path d={path} className="filament" strokeWidth="4" />
                  <path d={path} className="flux halo" pathLength="500" strokeWidth="29" />
                  <path d={path} className="flux" pathLength="500" strokeWidth="7" />
                  <path d={path} className="flux core" pathLength="500" strokeWidth="3" />
                  <path d={path} className="surge" pathLength="500" strokeWidth="4" />
                </g>
              ))}
            </svg>
            <svg className="wire-echo" viewBox="0 0 256 540" preserveAspectRatio="none">
              {paths.map(path => (
                <g key={path}>
                  <path d={path} stroke="currentColor" strokeWidth="3" />
                  <path d={path} className="flux" pathLength="500" strokeWidth="11" />
                </g>
              ))}
            </svg>
            <div className="rim-glint" />
            <svg className="scuffs" viewBox="0 0 100 460" preserveAspectRatio="none">
              {side === "port" ? <>
                <path d="M3 36Q26 40 58 56 M9 39l23 8 M19 148l3 -6 M4 312q10 7 14 20" />
                <path d="M6 43h1 M27 64h1 M16 68h2 M12 326h1" strokeWidth="2" />
              </> : <>
                <path d="M5 172l16 -19 M14 290q4 23 41 37 M24 309l10 8 M3 381l15 17" />
                <path d="M14 163h1 M9 282h2 M35 313h1 M11 304h2" strokeWidth="2" />
              </>}
            </svg>
          </div>
          <svg className="scope" viewBox="0 0 80 64" fill="none" stroke="currentColor">
            {side === "port" ? <>
              <path d="M8 31H72 M40 7V56" strokeDasharray="3 5" opacity=".6"/>
              <circle cx="40" cy="32" r="21" />
              <path className="attitude" d="M7 29h21l12 6 12-6h21" strokeWidth="4"/>
            </> : <>
              <path d="M6 51H74 M6 32H74 M6 13H74" opacity=".4" />
              <path className="load-meter" d="M12 51V33 M26 51V26 M40 51V10 M54 51V17 M68 51V29" strokeWidth="8"/>
            </>}
          </svg>
          <div className="relay" />
          <div className="pilot-lamp" />
        </div>
        <div className="instrument">
          {side === "port" ? <>
            <svg viewBox="-40 -40 80 80" fill="none" stroke="currentColor">
              <circle r="26"/><ellipse rx="12" ry="26" />
              <path d="M-26 0H26 M-22 -13H22 M-22 13H22"/>
              <ellipse rx="36" ry="9" transform="rotate(-32)" stroke="#ffb36c"/>
              <circle cx="28" cy="-20" r="2.5" fill="white"/>
            </svg>
            <span className="station" />
          </> : <>
            <svg viewBox="-40 -40 80 80" fill="none" strokeWidth="5">
              <circle className="gauge" r="33" stroke="currentColor" pathLength="100" transform="rotate(-90)" />
            </svg>
            <span className="distance" />
          </>}
        </div>
      </div>
    ))}
  </div>;
}
