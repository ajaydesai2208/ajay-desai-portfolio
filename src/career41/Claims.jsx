import { useState } from "react";
import { claimId, filingRows, lookupFiling } from "./roleScenes.js";
import "./passive44.css";

const sampleScanCount = lookupFiling("scan", claimId).visited.length;

export default function Claims() {
  const [{ mode, run }, setLookup] = useState({ mode: "index", run: 0 });
  function lookup(next) {
    setHasInput(true);
    setLookup(previous => ({ mode: next, run: previous.run + 1 }));
  }
  const [hasInput, setHasInput] = useState(false);
  const [directVisit] = useState(() => window.location.hash === "#experience-ltimindtree");
  const { visited, match } = lookupFiling(mode, claimId);
  const pageRows = filingRows.filter(row => row.page === match?.page);

  return (
    <div className="career41-spread" data-role-scene="claims">
      <div className="career41-shot claims41 passive44" data-scene="" data-input={hasInput || undefined}
        data-direct={directVisit || undefined} data-lookup={mode}>
        <figure className="claims41-figure" aria-labelledby="claims41-title">
          <figcaption>
            <p>Synthetic claims ledger</p>
            <h4 id="claims41-title">Find claim {claimId}</h4>
            <p className="claims41-result">45 to under 20 min <span>Claims and compliance reporting</span></p>
          </figcaption>
          <div className="claims41-tabletop" data-beat="claims">
            <div className="claims41-book">
              <h5>Claims ledger</h5>
              <div key={run} className="claims41-order" aria-hidden="true">
                <svg className="claim-trace" viewBox="0 0 120 20" preserveAspectRatio="none">
                  <path pathLength="1" d={mode === "scan" ? "M5 5H115V10H5V15H65" : "M65 20V15"} />
                </svg>
                {filingRows.map((row, index) => (
                  <span key={row.id} data-hit={row === match || undefined} data-visited={visited.includes(row) || undefined}
                    style={index < sampleScanCount ? { "--scan-order": index / (sampleScanCount - 1) } : undefined} />
                ))}
              </div>
              <div className="claims44-route">
                <span>Sequential · {sampleScanCount} records</span>
                <span>Indexed · 1 entry</span>
              </div>
              {match && (
                <ul role="list">
                  {pageRows.map(row => (
                    <li key={row.id} data-match={row === match ? "" : undefined}>
                      <span>{row.id}</span><span>p. {row.page}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="claims41-index">
              <p>Filing index <span>Page</span></p>
              <div><strong>{claimId}</strong><span>{match?.page ?? "—"}</span></div>
            </div>
          </div>
        </figure>
        <div className="career41-controls">
          <div className="career41-choice" role="group" aria-label="Claim lookup method">
            <button type="button" aria-pressed={mode === "scan"} onClick={() => lookup("scan")}>Scan ledger</button>
            <button type="button" aria-pressed={mode === "index"} onClick={() => lookup("index")}>Use index</button>
          </div>
          <p role="status">
            <strong>{match ? `${claimId} is on page ${match.page}.` : "No matching claim."}</strong>{" "}
            {mode === "scan" ? `Checked ${visited.length} of ${filingRows.length} records in order.`
              : match ? "Read 1 index entry." : "No matching index entry."}
          </p>
        </div>
      </div>
    </div>
  );
}
