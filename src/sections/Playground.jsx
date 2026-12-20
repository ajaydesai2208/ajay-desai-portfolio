import { useId, useReducer, useRef, useState } from 'react'
import { EXAMPLES, MAX_REQUEST_LENGTH, REFERENCE_DATE, TIME_ZONE, confirmReplyExclusion } from '../flight/request.js'
import { BREAKS, STEPS, createSimulation, simulationReducer } from '../flight/simulator.js'
import './playground.css'

const DATE_FORMAT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const STEP_STATUS = { done: 'Ran', blocked: 'Blocked', skipped: 'Skipped', waiting: 'Waiting' }
const ACTIVE_APPROVAL = ['preview', 'failed']
const REVIEW_STATUS = {
  ready: 'Ready', clarify: 'Needs clarification', preview: 'Awaiting approval', denied: 'Write blocked',
  stale: 'Fresh preview required', failed: 'Batch rolled back', rejected: 'Rejected', committed: 'Committed',
  lost: 'Receipt missing', empty: 'Nothing to move', invalid: 'Dates unsupported',
}

function renderShortDate(date) {
  return <time dateTime={date}>{DATE_FORMAT.format(new Date(`${date}T00:00:00Z`))}</time>
}

function renderSchedule(rows, preview, applied) {
  if (!preview) {
    return (
      <table className="flight-diff">
        <caption>Current schedule</caption>
        <thead><tr><th scope="col">Follow-up</th><th scope="col">Due</th><th scope="col">Status</th></tr></thead>
        <tbody>{rows.map((row) => (
          <tr key={row.id}><th scope="row">{row.name}</th><td>{renderShortDate(row.date)}</td><td>{row.status}</td></tr>
        ))}</tbody>
      </table>
    )
  }

  return (
    <table className="flight-diff flight-proposal">
      <caption>{applied ? 'Applied changes' : 'Proposed changes'}</caption>
      <thead>
        <tr><th scope="col">Follow-up</th><th scope="col">Before</th><th scope="col">After</th><th scope="col">Reason</th></tr>
      </thead>
      <tbody>
        {preview.diff.map((row) => (
          <tr key={row.id} data-changed={row.changed}>
            <th scope="row">{row.name}</th>
            <td>{renderShortDate(row.before)}</td>
            <td>{row.changed ? <><span className="flight-diff-arrow" aria-hidden="true">→ </span>{renderShortDate(row.after)}</> : 'Keep'}</td>
            <td>{row.reason}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function stepResult(entry) {
  if (!entry || entry.status !== 'done') return STEP_STATUS[entry?.status ?? 'waiting']
  switch (entry.step) {
    case 'decision': return entry.output.approved ? 'Approved' : 'Rejected'
    case 'commit': return entry.output.replayed ? 'Replayed' : 'Written'
    case 'evaluate': return 'Passed'
    case 'permissions': return 'Allowed'
    case 'preview': return 'Ready'
    default: return 'Ran'
  }
}

function explainResult(entry) {
  if (!entry) return 'Waiting for this step to run.'
  const { step, input, output } = entry
  if (output.message) return output.message
  switch (step) {
    case 'request': return output.accepted ? 'The request was captured for interpretation.' : 'The request field was empty.'
    // Intent is unvalidated. Preserve impossible dates verbatim for inspection.
    case 'intent': return `Requested dates: ${output.from} → ${output.to}. Keep replies in place.`
    case 'tool': return 'One scheduling tool was selected. It stages the proposed changes as a single batch.'
    case 'permissions': return `${output.allowed ? 'Write access allowed' : 'Write access missing'} at ${input.at}.`
    case 'validate': return input.at === 'approval'
      ? `Preview v${input.previewVersion} ${output.snapshotMatches ? 'matches' : 'differs from'} schedule v${input.version}.`
      : `${output.updates} eligible · ${output.skipped} excluded.`
    case 'preview': return `Batch ${output.key} is bound to schedule v${output.version} and awaits a decision.`
    case 'decision': return output.approved ? 'You approved this batch.' : 'You rejected this batch. The write was skipped.'
    case 'commit': {
      if (output.delivery === 'lost') return 'The batch wrote successfully. Its response did not arrive.'
      if (output.replayed) return 'The original receipt was returned. No additional write ran.'
      if (output.reason) return output.reason
      return `One batch moved the schedule from v${output.fromVersion} to v${output.toVersion}.`
    }
    case 'evaluate': return input.writes === 0
      ? 'These safety checks verify that no schedule write occurred.'
      : null
    default: return null
  }
}

function renderPayload(entries) {
  if (!entries.length) return null

  return (
    <details className="flight-payload">
      <summary>Inputs and outputs{entries.length > 1 ? ` · ${entries.length} attempts` : ''}</summary>
      {entries.map((entry, index) => (
        <div className="flight-payload-attempt" key={index}>
          {entries.length > 1 && <h5>Attempt {index + 1} · {stepResult(entry)}</h5>}
          <div className="flight-payload-grid">
            <div><h5>Input</h5><pre>{JSON.stringify(entry.input, null, 2)}</pre></div>
            <div><h5>Output</h5><pre>{JSON.stringify(entry.output, null, 2)}</pre></div>
          </div>
        </div>
      ))}
    </details>
  )
}

function renderHistoryEntries(entries) {
  return (
    <ol className="flight-history-list">
      {entries.map(({ serial, label, message, fromVersion, version, phase, steps }) => (
        <li data-phase={phase} key={serial}>
          <details>
            <summary>
              <span>{label}</span>
              <span className="flight-history-version">{fromVersion === version ? `v${version}` : `v${fromVersion} → v${version}`}</span>
            </summary>
            <p>{message}</p>
            {renderPayload(steps)}
          </details>
        </li>
      ))}
    </ol>
  )
}

function renderHistory(history) {
  const newestFirst = [...history].reverse()
  return (
    <aside className="flight-history" aria-label="Run history">
      <h4>Run history</h4>
      {history.length ? <>
        {renderHistoryEntries(newestFirst.slice(0, 3))}
        {history.length > 3 && <details className="flight-history-earlier">
          <summary>Earlier events · {history.length - 3}</summary>
          {renderHistoryEntries(newestFirst.slice(3))}
        </details>}
      </> : <p className="flight-muted">Preview a request to start the history.</p>}
    </aside>
  )
}

function renderFlowInspector({ trace, history, selected, onSelect, panelId, labelId, setupId }) {
  const latest = Object.fromEntries(trace.map((entry) => [entry.step, entry]))
  const step = STEPS.find(({ id }) => selected === id)
  const visits = trace.filter((entry) => entry.step === selected)
  const entry = visits.at(-1)
  const evaluation = selected === 'evaluate' ? entry?.output : null
  const currentEvent = history.at(-1)
  const arrivingSteps = trace.length ? currentEvent?.steps ?? [] : []
  const fromApproval = arrivingSteps.some(({ step }) => step === 'decision')
  const position = arrivingSteps.filter(({ step, status }) =>
    status !== 'skipped' && (!fromApproval || !['permissions', 'validate'].includes(step)))
    .map(({ step }) => step)
  const explanation = explainResult(entry)

  return (
    <div className="flight-inspector">
      <h3 id={setupId} tabIndex={-1}>Inspect the run</h3>
      <ol className="flight-steps" aria-labelledby={setupId}>
        {STEPS.map(({ id, label }, index) => {
          const result = stepResult(latest[id])
          const status = latest[id]?.status ?? 'waiting'
          const arrival = position.indexOf(id)
          return (
            <li key={id} data-step-status={status} data-step={id} style={{ '--step': index }}>
              {index > 0 && <span className="flight-step-link" aria-hidden="true">
                {arrival >= 0 && <span className="flight-step-signal" key={currentEvent.serial}
                  style={{ '--arrival': arrival }} />}
              </span>}
              <button type="button" aria-pressed={id === selected} aria-controls={panelId}
                aria-label={`${label}, ${result}`} onClick={() => onSelect(id)}>
                <span className="flight-step-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <span>{label}</span>
                <small>
                  {result}
                  {id === 'evaluate' && status === 'done' && latest[id].input.writes === 0
                    && <span className="flight-safety-result">No write verified</span>}
                </small>
              </button>
            </li>
          )
        })}
      </ol>
      <div className="flight-proof">
        <div id={panelId} className="flight-step-detail" aria-labelledby={labelId} role="region">
          <div className="flight-detail-heading">
            <h4 id={labelId} tabIndex={-1}>{step.label}</h4>
            <span>{stepResult(entry)}</span>
          </div>
          <p>{step.explanation}</p>
          {explanation && <p className="flight-step-reading">{explanation}</p>}
          {evaluation && <ul className="flight-checks">
            {evaluation.map(({ invariant, passed }) => (
              <li key={invariant} data-check={passed}><strong>{passed ? 'Pass' : 'Fail'}</strong> {invariant}</li>
            ))}
          </ul>}
          {renderPayload(visits)}
          <a className="flight-link flight-back-to-flow" href={`#${setupId}`}>Back to steps ↑</a>
        </div>
        {renderHistory(history)}
      </div>
    </div>
  )
}

export default function Playground() {
  const [state, dispatch] = useReducer(simulationReducer, undefined, () => createSimulation())
  const [inspection, setInspection] = useState(null)
  const field = useRef(null)
  const primaryButton = useRef(null)
  const id = useId()
  const { phase, trace, preview, message, canWrite, receipt, version, fault, rows, history } = state
  const awaitingApproval = ACTIVE_APPROVAL.includes(phase)
  const committed = phase === 'committed'
  const lost = phase === 'lost'
  const applied = committed || lost
  const defaultStep = ({
    ready: 'request', clarify: 'intent', preview: 'preview', denied: 'permissions',
    stale: 'commit', failed: 'commit', rejected: 'decision', committed: 'evaluate', lost: 'commit',
    empty: 'validate', invalid: 'validate',
  })[phase]
  const selected = inspection?.trace === trace ? inspection.step : defaultStep
  const snapshotChanged = preview && version !== preview.version && !applied
  const faultReady = phase === 'preview' && canWrite && !snapshotChanged
  const needsReplyPolicy = phase === 'clarify' && trace.at(-1)?.output.reason === 'reply-policy'
  const evaluation = trace.findLast(({ step }) => step === 'evaluate')
  const checks = evaluation?.output
  const noWriteVerified = evaluation?.status === 'done' && evaluation.input.writes === 0
  const status = phase === 'preview' && !canWrite ? 'Access revoked'
    : phase === 'preview' && snapshotChanged ? 'Snapshot changed'
      : REVIEW_STATUS[phase]
  const alert = !canWrite || Boolean(snapshotChanged) || ['clarify', 'failed', 'lost', 'rejected', 'invalid'].includes(phase)

  const primary = awaitingApproval
    ? { type: 'approve', label: phase === 'failed' ? 'Approve retry' : 'Approve changes' }
    : lost
      ? { type: 'recover', label: 'Recover receipt' }
      : !canWrite
        ? { type: 'restore', label: 'Restore permission' }
        : { type: 'preview', label: phase === 'stale' ? 'Make fresh preview' : 'Preview changes' }

  function editRequest(request) {
    dispatch({ type: 'edit', request })
  }

  function inspect(step, moveFocus = false) {
    setInspection({ step, trace })
    requestAnimationFrame(() => {
      const heading = document.getElementById(`${id}-step`)
      if (!heading) return
      const bounds = heading.getBoundingClientRect()
      if (moveFocus || bounds.bottom > window.innerHeight || bounds.top < 80) {
        heading.focus({ preventScroll: true })
        heading.scrollIntoView({ block: 'start', behavior: 'instant' })
      }
    })
  }

  return (
    <section id="playground" className="flight-playground" aria-labelledby={`${id}-title`}>
      <div className="wrap flight-wrap">
        <div className="flight-heading">
          <div>
            <p className="flight-kicker">Interactive playground</p>
            <h2 id={`${id}-title`}>One more <em>week.</em></h2>
            <p>A local parser simulates how a model interprets your request. Deterministic guards check permission and schedule freshness, and you approve every write.</p>
          </div>
          <a className="flight-skip" href="#projects">Skip to projects <span aria-hidden="true">↓</span></a>
        </div>

        <div className="flight-workbench" data-phase={phase} data-alert={alert}>
          <div className="flight-inputs">
            <form className="flight-request" onSubmit={(event) => {
              event.preventDefault()
              dispatch({ type: 'preview' })
            }}>
              <label htmlFor={`${id}-request`}>Follow-up request</label>
              <textarea ref={field} id={`${id}-request`} rows={3} maxLength={MAX_REQUEST_LENGTH}
                value={state.request} readOnly={lost} onChange={(event) => editRequest(event.target.value)}
                aria-describedby={`${id}-context`} />
              <div className="flight-examples" aria-label="Request examples">
                {EXAMPLES.map(({ label, request }) => (
                  <button className="flight-link" type="button" key={label} disabled={lost} onClick={() => {
                    editRequest(request)
                    field.current.focus()
                  }}>{label}</button>
                ))}
                {needsReplyPolicy && <button className="flight-link" type="button" onClick={() => {
                  editRequest(confirmReplyExclusion(state.request))
                  primaryButton.current.focus()
                }}>Keep replied follow-ups</button>}
              </div>
              <p id={`${id}-context`} className="flight-context">
                Synthetic data · <time dateTime={REFERENCE_DATE}>Dec 9, 2026</time> · <span>{TIME_ZONE.replaceAll('_', ' ')}</span>
              </p>
            </form>
          </div>

          <div className="flight-review">
            <div className="flight-status">
              <h3>{applied ? 'Batch result' : 'Review'}</h3>
              <span className="flight-version">Schedule v{version}</span>
            </div>
            <div className="flight-live" role="status" aria-atomic="true">
              <strong>{status}</strong>
              <p className="flight-message">{message}</p>
              {noWriteVerified && <p className="flight-safety-note">Safety checks passed and verified that no schedule write occurred.</p>}
            </div>
            {renderSchedule(rows, preview, applied)}
            {(preview || checks) && <div className="flight-evidence">
              {receipt ? <p className="flight-receipt">Receipt <code>{receipt.key}</code> · v{receipt.fromVersion} → v{receipt.toVersion}</p>
                : preview && <p className="flight-snapshot">Preview v{preview.version}{snapshotChanged || lost ? ` · current v${version}` : ''}</p>}
              {checks && <button className="flight-link" type="button" onClick={() => inspect('evaluate', true)}>
                {checks.filter(({ passed }) => passed).length}/{checks.length} checks passed <span aria-hidden="true">↓</span>
              </button>}
            </div>}
            <div className="flight-actions">
              <button ref={primaryButton} className="flight-button flight-primary" type="button" onClick={(event) => {
                if (event.detail < 2) dispatch({ type: primary.type })
              }}>
                {primary.label}
              </button>
              {awaitingApproval && <button className="flight-button" type="button" onClick={() => {
                dispatch({ type: 'reject' })
                primaryButton.current.focus()
              }}>Reject</button>}
              <span className="flight-restart">
                <button className="flight-link" type="button" disabled={lost} onClick={() => dispatch({ type: 'replay' })}>Replay</button>
                <button className="flight-link" type="button" onClick={() => dispatch({ type: 'reset' })}>Reset</button>
              </span>
            </div>
          </div>

          <details className="flight-breaks">
            <summary>Test failure cases</summary>
            <div className="flight-break-content">
              <p>Run a failure after preview. Try a duplicate approval after a successful write.</p>
              <div className="flight-break-actions">
                {Object.entries(BREAKS).map(([key, label]) => (
                  <button key={key} type="button" className="flight-button"
                    aria-pressed={['fail', 'lost'].includes(key) ? fault === key : undefined}
                    disabled={key === 'duplicate' ? !committed : !faultReady}
                    onClick={() => {
                      dispatch({ type: 'break', fault: key })
                      if (key === 'revoke' || key === 'reply') primaryButton.current.focus()
                    }}>
                    {label}
                  </button>
                ))}
              </div>
              <p className="flight-risk"><strong>Without these checks</strong> a batch could move a follow-up after a reply, write after access was revoked, or run twice after a retry.</p>
            </div>
          </details>
        </div>

        {renderFlowInspector({
          trace, history, selected, onSelect: inspect,
          panelId: `${id}-inspection`, labelId: `${id}-step`, setupId: `${id}-flow`,
        })}
      </div>
    </section>
  )
}
