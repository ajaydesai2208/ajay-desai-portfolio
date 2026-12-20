import { DEFAULT_REQUEST, SOURCE_DATE, TARGET_DATE, parseRequest } from './request.js'

export const STEPS = [
  { id: 'request', label: 'Request', explanation: 'Capture the exact instruction you entered.' },
  { id: 'intent', label: 'Intent', explanation: 'Translate the dates and reply rule into fields. Ask when the scope is unclear.' },
  { id: 'tool', label: 'Select tool', explanation: 'Choose the one local tool that can reschedule follow-ups in a batch.' },
  { id: 'permissions', label: 'Check permissions', explanation: 'Check for scheduling access before preview and again at approval.' },
  { id: 'validate', label: 'Validate', explanation: 'Check the dates and apply the reply and status filters to the current rows.' },
  { id: 'preview', label: 'Preview', explanation: 'Show every proposed change and exclusion. Bind the batch to this snapshot version.' },
  { id: 'decision', label: 'Approve or reject', explanation: 'You decide whether this exact batch may be written.' },
  { id: 'commit', label: 'Commit', explanation: 'Replace the rows together. Reusing a completed approval returns its original receipt.' },
  { id: 'evaluate', label: 'Evaluate', explanation: 'Compare the resulting rows with the preview and check the safety guarantees.' },
]

export const BREAKS = {
  revoke: 'Revoke permission',
  reply: 'New reply',
  fail: 'Fail batch',
  duplicate: 'Duplicate approval',
  lost: 'Lose commit response',
}

const TOOL = 'reschedule_follow_ups'
const PERMISSION = 'follow_ups:write'

export function createSimulation(request = DEFAULT_REQUEST) {
  return {
    request,
    rows: [
      { id: 'row-1', name: 'Aster Vale', date: SOURCE_DATE, status: 'open' },
      { id: 'row-2', name: 'Bram Finch', date: SOURCE_DATE, status: 'open' },
      { id: 'row-3', name: 'Cleo Moss', date: SOURCE_DATE, status: 'replied' },
      { id: 'row-4', name: 'Dune Wren', date: '2026-12-10', status: 'open' },
      { id: 'row-5', name: 'Echo Reed', date: SOURCE_DATE, status: 'completed' },
    ],
    version: 1,
    canWrite: true,
    phase: 'ready',
    preview: null,
    decision: null,
    receipt: null,
    ledger: {},
    trace: [],
    history: [],
    fault: null,
    message: 'Ready for a preview.',
  }
}

function record(state, step, status, input, output) {
  return { ...state, trace: [...state.trace, { step, status, input, output }] }
}

function logEvent(previous, next, label, serial = (previous.history.at(-1)?.serial ?? 0) + 1) {
  if (next === previous) return previous

  const previousTail = previous.trace.at(-1)
  const offset = previousTail ? next.trace.indexOf(previousTail) + 1 : 0
  const steps = next.trace.slice(offset)
  return {
    ...next,
    history: [...previous.history, {
      serial, label, phase: next.phase, message: next.message,
      fromVersion: previous.version, version: next.version, steps,
    }],
  }
}

function evaluate(state, input, checks) {
  return record(state, 'evaluate', checks.every((check) => check.passed) ? 'done' : 'blocked', input, checks)
}

export function evaluateCommit(before, after, preview, receipt, decision) {
  const moves = new Map(preview.diff.filter((row) => row.changed).map((row) => [row.id, row.after]))
  const resultingRows = after.rows
  return [
    { invariant: 'Explicit approval for this batch', passed: decision?.approved === true && decision.key === receipt.key },
    { invariant: 'Permission checked at write time', passed: after.canWrite === true },
    { invariant: 'Preview matched the pre-write version', passed: before.version === preview.version && receipt.fromVersion === before.version },
    { invariant: 'Only previewed rows moved; every exclusion stayed put', passed: before.rows.length === resultingRows.length && before.rows.every((row, index) => {
      const actual = resultingRows[index]
      return actual?.id === row.id && actual.name === row.name && actual.status === row.status && actual.date === (moves.get(row.id) ?? row.date)
    }) },
    { invariant: 'One version advance and one receipt for the whole batch', passed: after.version === before.version + 1 && receipt.toVersion === after.version && receipt.updated === moves.size && after.ledger[receipt.key] === receipt },
  ]
}

function stopApproval(state, phase, message, input) {
  const stopped = {
    ...state, phase, message, receipt: null, fault: null,
  }
  const commitTrace = record(stopped, 'commit', 'blocked', input, { message, writes: 0 })
  return evaluate(commitTrace, { version: state.version, writes: 0 }, [
    { invariant: 'No rows replaced', passed: stopped.rows === state.rows },
    { invariant: 'Version and receipt ledger preserved', passed: stopped.version === state.version && stopped.ledger === state.ledger },
  ])
}

function createPreview(state) {
  const { request, rows, version, canWrite } = state
  let next = {
    ...state, preview: null, decision: null, receipt: null,
    phase: 'ready', message: '', trace: [], fault: null,
  }
  next = record(next, 'request', 'done', { text: request }, { accepted: typeof request === 'string' && Boolean(request.trim()) })
  const intent = parseRequest(request)
  next = record(next, 'intent', intent.kind === 'intent' ? 'done' : 'blocked', { text: request }, intent)
  if (intent.kind !== 'intent') return { ...next, phase: 'clarify', message: intent.message }

  next = record(next, 'tool', 'done', intent, { tool: TOOL, scope: PERMISSION, mode: 'atomic batch' })
  next = record(next, 'permissions', canWrite ? 'done' : 'blocked', { scope: PERMISSION, at: 'preview' }, { allowed: canWrite })
  if (!canWrite) return { ...next, phase: 'denied', message: 'Scheduling permission is missing. Restore access to generate a preview.' }

  const validDates = intent.from === SOURCE_DATE && intent.to === TARGET_DATE
  const diff = rows.map((row) => {
    let reason = 'Unanswered follow-up'
    if (row.status === 'replied') reason = 'Already replied'
    else if (row.status === 'completed') reason = 'Already completed'
    else if (row.date !== intent.from) reason = 'Scheduled for a different day'
    const changed = reason === 'Unanswered follow-up'
    return { id: row.id, name: row.name, before: row.date, after: changed ? intent.to : row.date, changed, reason }
  })
  const updates = diff.filter((row) => row.changed).length
  const validationMessage = !validDates
    ? 'Use December 11 → December 18, 2026 for this schedule.'
    : 'No unanswered Friday follow-ups remain to move.'
  next = record(next, 'validate', validDates && updates ? 'done' : 'blocked',
    { intent, version, rows },
    { validDates, updates, skipped: diff.length - updates, ...(validDates && updates ? {} : { message: validationMessage }) })
  if (!validDates || !updates) {
    return { ...next, phase: validDates ? 'empty' : 'invalid', message: validationMessage }
  }

  const preview = { version, key: `follow-ups-v${version}`, diff, updates, timeZone: intent.timeZone }
  return record({
    ...next, preview, phase: 'preview',
    message: `${updates} to move · ${diff.length - updates} to keep. Review the dates before approving.`,
  }, 'preview', 'done', { version, tool: TOOL }, preview)
}

function approve(state) {
  const { preview, fault } = state
  if (!preview || !['preview', 'failed'].includes(state.phase)) return state

  const canWrite = state.canWrite
  const snapshotMatches = state.version === preview.version
  const decision = { approved: true, key: preview.key }
  let next = record({ ...state, decision }, 'decision', 'done', { key: preview.key }, decision)
  next = record(next, 'permissions', canWrite ? 'done' : 'blocked',
    { scope: PERMISSION, at: 'approval' }, { allowed: canWrite })
  const input = { key: preview.key, version: next.version, previewVersion: preview.version, allowed: canWrite }
  if (!canWrite) return stopApproval(next, 'denied', 'Permission was revoked. The batch was blocked. Restore access and make a fresh preview.', input)
  next = record(next, 'validate', snapshotMatches ? 'done' : 'blocked',
    { at: 'approval', version: next.version, previewVersion: preview.version }, { snapshotMatches })
  if (!snapshotMatches) return stopApproval(next, 'stale', 'The schedule changed after preview. Generate a fresh preview and review it again.', input)

  const changes = new Map(preview.diff.filter((row) => row.changed).map((row) => [row.id, row.after]))
  // Stage replacements off the live snapshot so a failure cannot publish a partial batch.
  const rows = next.rows.map((row) => changes.has(row.id) ? { ...row, date: changes.get(row.id) } : row)
  if (fault === 'fail') {
    return stopApproval(next, 'failed', 'The simulated batch failed after staging. No rows changed. Approve again to retry.', { ...input, staged: changes.size })
  }

  const receipt = { key: preview.key, fromVersion: next.version, toVersion: next.version + 1, updated: changes.size }
  const responseLost = fault === 'lost'
  let committed = {
    ...next, rows, version: receipt.toVersion, decision,
    ledger: { ...next.ledger, [receipt.key]: receipt },
    receipt: responseLost ? null : receipt,
    phase: responseLost ? 'lost' : 'committed',
    fault: null,
    message: responseLost
      ? 'The response was lost. Look up the original receipt using the same approval key.'
      : `Moved ${receipt.updated} ${receipt.updated === 1 ? 'follow-up' : 'follow-ups'} in one batch.`,
  }
  committed = record(committed, 'commit', responseLost ? 'blocked' : 'done', input,
    responseLost ? { delivery: 'lost', key: receipt.key, writes: receipt.updated } : receipt)
  return evaluate(committed, { previewVersion: preview.version, resultVersion: committed.version }, evaluateCommit(next, committed, preview, receipt, decision))
}

function previewEvent(state, serial) {
  const next = createPreview(state)
  const label = ({
    preview: 'Preview built', clarify: 'Clarification needed', denied: 'Preview blocked',
    empty: 'No eligible rows', invalid: 'Dates rejected',
  })[next.phase]
  return logEvent(state, next, label, serial)
}

function replayApproval(state) {
  const key = state.decision?.key
  const receipt = state.ledger[key]
  if (!receipt || !['committed', 'lost'].includes(state.phase)) return state

  const recovering = state.phase === 'lost'
  const next = record({
    ...state, phase: 'committed', receipt,
    message: recovering
      ? 'Original receipt recovered. The batch ran once.'
      : 'Duplicate approval returned the original receipt. The batch ran once.',
  }, 'commit', 'done', { key, attempt: recovering ? 'recover response' : 'duplicate approval' },
  { ...receipt, replayed: true, writes: 0 })
  return evaluate(next, { key, version: state.version }, [
    { invariant: 'Original receipt returned for the same key', passed: next.receipt === receipt },
    { invariant: 'No second write or version advance', passed: next.rows === state.rows && next.version === state.version },
  ])
}

export function simulationReducer(state, action) {
  switch (action.type) {
    case 'edit':
      return { ...state, request: action.request, phase: 'ready', preview: null, decision: null, receipt: null, trace: [], fault: null, message: 'Ready for a preview.' }
    case 'preview':
      return previewEvent(state)
    case 'approve': {
      const next = approve(state)
      const label = ({
        denied: 'Permission check blocked write', stale: 'Snapshot check blocked write', failed: 'Batch rolled back',
        lost: 'Commit response lost', committed: state.phase === 'failed' ? 'Approved retry committed' : 'Batch committed',
      })[next.phase]
      return logEvent(state, next, label)
    }
    case 'reject': {
      if (!state.preview || !['preview', 'failed'].includes(state.phase)) return state
      const decision = { approved: false, key: state.preview.key }
      let rejected = record({
        ...state, decision, phase: 'rejected', fault: null, message: 'Rejected. The schedule stayed as it was.',
      }, 'decision', 'done', { key: decision.key }, decision)
      rejected = record(rejected, 'commit', 'skipped', decision, { writes: 0, reason: 'Approval declined' })
      rejected = evaluate(rejected, { version: state.version, writes: 0 }, [
        { invariant: 'No write without approval', passed: rejected.rows === state.rows && rejected.version === state.version },
      ])
      return logEvent(state, rejected, 'Changes rejected')
    }
    case 'restore':
      if (state.canWrite) return state
      return logEvent(state, { ...state, canWrite: true, phase: 'ready', preview: null, decision: null, receipt: null, fault: null, message: 'Permission restored. Generate a fresh preview.' }, 'Permission restored')
    case 'break': {
      if (action.fault === 'duplicate') return logEvent(state, replayApproval(state), state.phase === 'lost' ? 'Receipt recovered' : 'Duplicate approval deduplicated')
      if (state.phase !== 'preview') return state
      if (action.fault === 'revoke' && state.canWrite) {
        return logEvent(state, { ...state, canWrite: false, message: 'Permission revoked. Approve the preview to see the write-time check.' }, 'Permission revoked')
      }
      if (action.fault === 'reply') {
        const firstMove = state.preview.diff.find((row) => row.changed)
        const reply = state.rows.find((row) => row.id === firstMove?.id)
        if (!reply || reply.status !== 'open') return state
        const rows = state.rows.map((row) => row.id === reply.id ? { ...row, status: 'replied' } : row)
        return logEvent(state, { ...state, rows, version: state.version + 1, message: `${reply.name} replied. Approve to see what happens to the old preview.` }, 'Reply received')
      }
      if (action.fault === 'fail' || action.fault === 'lost') {
        const fault = state.fault === action.fault ? null : action.fault
        return logEvent(state, { ...state, fault, message: fault ? `${BREAKS[fault]} armed for the next approval.` : 'Fault cleared. The preview is ready for approval.' }, fault ? 'Failure armed' : 'Failure cleared')
      }
      return state
    }
    case 'recover':
      return state.phase === 'lost' ? logEvent(state, replayApproval(state), 'Receipt recovered') : state
    case 'reset':
      return createSimulation()
    case 'replay':
      return previewEvent(createSimulation(state.request), (state.history.at(-1)?.serial ?? 0) + 1)
    default:
      return state
  }
}
