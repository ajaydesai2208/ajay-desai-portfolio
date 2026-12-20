import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DEFAULT_REQUEST, EXAMPLES, SOURCE_DATE, TARGET_DATE, TIME_ZONE, confirmReplyExclusion, parseRequest,
} from '../src/flight/request.js'
import { STEPS, createSimulation, evaluateCommit, simulationReducer } from '../src/flight/simulator.js'

const dispatch = (state, type, props) => simulationReducer(state, { type, ...props })
const run = (state, ...actions) => actions.reduce((current, type) => dispatch(current, type), state)
const fault = (state, kind) => dispatch(state, 'break', { fault: kind })
const last = (state, step) => state.trace.filter((entry) => entry.step === step).at(-1)

test('parses the default, examples, and supported phrasings in the fixed time zone', () => {
  const expected = {
    kind: 'intent', operation: 'reschedule_follow_ups', from: SOURCE_DATE, to: TARGET_DATE,
    excludeReplies: true, timeZone: TIME_ZONE,
  }
  for (const request of [
    DEFAULT_REQUEST,
    EXAMPLES[1].request,
    "Please push Friday's follow ups until next Friday, only contacts who haven't replied!",
    'MOVE 2026-12-11 follow-ups to 2026-12-18; skip replies',
  ]) {
    assert.deepEqual(parseRequest(request), expected)
  }
})

test('clarifies missing policy, scope, dates and unsupported extra operations', () => {
  assert.equal(parseRequest(EXAMPLES[2].request).reason, 'reply-policy')
  for (const request of [
    'Move the follow-ups a week',
    'Cancel Friday’s follow-ups',
    'Move Friday’s follow-ups to next Friday, including replies.',
    'Move Friday’s follow-ups to next Friday, skip replies, then remove them.',
    'Move Friday’s follow-ups to next week, skip replies.',
  ]) {
    assert.equal(parseRequest(request).kind, 'clarify')
  }

  const initial = createSimulation(EXAMPLES[2].request)
  const blocked = run(initial, 'preview', 'approve')
  assert.equal(blocked.phase, 'clarify')
  assert.equal(blocked.preview, null)
  assert.strictEqual(blocked.rows, initial.rows)
  assert.equal(blocked.trace.length, 2)

  const resolved = dispatch(blocked, 'edit', { request: `${EXAMPLES[2].request.slice(0, -1)}, skip anyone who replied.` })
  assert.equal(run(resolved, 'preview').phase, 'preview')
})

test('handles malformed requests and rejects unsupported calendar dates', () => {
  for (const request of [null, undefined, {}, 123, '', '   ', 'x'.repeat(241)]) {
    assert.equal(parseRequest(request).kind, 'invalid')
  }
  const bad = dispatch(createSimulation(), 'edit', { request: null })
  assert.equal(run(bad, 'preview', 'approve').phase, 'clarify')
  assert.equal(run(bad, 'preview', 'approve').version, 1)

  const initial = createSimulation('Move Dec 11 follow-ups to Dec 99, skip replies.')
  const blocked = run(initial, 'preview', 'approve')
  assert.equal(blocked.phase, 'invalid')
  assert.equal(last(blocked, 'validate').status, 'blocked')
  assert.strictEqual(blocked.rows, initial.rows)
})

test('preview is read-only and lists each of the three exclusions with reasons', () => {
  const initial = createSimulation()
  assert.strictEqual(dispatch(initial, 'approve'), initial)
  assert.strictEqual(dispatch(initial, 'reject'), initial)
  const previewed = run(initial, 'preview')
  assert.strictEqual(previewed.rows, initial.rows)
  assert.equal(previewed.version, 1)
  assert.equal(previewed.decision, null)
  assert.equal(previewed.preview.updates, 2)
  assert.deepEqual(previewed.preview.diff.map(({ before, after, reason }) => [before, after, reason]), [
    [SOURCE_DATE, TARGET_DATE, 'Unanswered follow-up'],
    [SOURCE_DATE, TARGET_DATE, 'Unanswered follow-up'],
    [SOURCE_DATE, SOURCE_DATE, 'Already replied'],
    ['2026-12-10', '2026-12-10', 'Scheduled for a different day'],
    [SOURCE_DATE, SOURCE_DATE, 'Already completed'],
  ])
  assert.deepEqual(previewed.trace.map(({ step }) => step), STEPS.slice(0, 6).map(({ id }) => id))
})

test('explicit approval publishes exactly the previewed dates and one receipt', () => {
  const initial = createSimulation()
  const previewed = run(initial, 'preview')
  const approved = run(previewed, 'approve')
  assert.equal(approved.phase, 'committed')
  assert.deepEqual(approved.decision, { approved: true, key: previewed.preview.key })
  assert.deepEqual(approved.rows.map(({ date }) => date), previewed.preview.diff.map(({ after }) => after))
  assert.deepEqual(approved.rows.map(({ status }) => status), initial.rows.map(({ status }) => status))
  assert.notStrictEqual(approved.rows, initial.rows)
  assert.equal(approved.version, 2)
  assert.equal(approved.receipt.updated, 2)
  assert.strictEqual(approved.ledger[approved.receipt.key], approved.receipt)
  assert.ok(last(approved, 'evaluate').output.every(({ passed }) => passed))
  assert.deepEqual(new Set(approved.trace.map(({ step }) => step)), new Set(STEPS.map(({ id }) => id)))
  const empty = run(approved, 'preview', 'approve')
  assert.equal(empty.phase, 'empty')
  assert.strictEqual(empty.rows, approved.rows)
})

test('rejection leaves the schedule intact and invalidates approval', () => {
  const previewed = run(createSimulation(), 'preview')
  const rejected = run(previewed, 'reject', 'approve')
  assert.equal(rejected.phase, 'rejected')
  assert.equal(rejected.decision.approved, false)
  assert.deepEqual(rejected.ledger, {})
  assert.strictEqual(rejected.rows, previewed.rows)
  assert.equal(rejected.version, 1)
  assert.equal(last(rejected, 'commit').status, 'skipped')
  assert.ok(last(rejected, 'evaluate').output[0].passed)
})

test('revocation after preview blocks approval and requires fresh preview after restore', () => {
  const previewed = run(createSimulation(), 'preview')
  const revoked = fault(previewed, 'revoke')
  const blocked = run(revoked, 'approve')
  assert.equal(blocked.phase, 'denied')
  assert.equal(blocked.version, 1)
  assert.strictEqual(blocked.rows, previewed.rows)
  assert.deepEqual(blocked.ledger, {})
  assert.deepEqual(last(blocked, 'permissions').output, { allowed: false })
  assert.equal(last(blocked, 'permissions').input.at, 'approval')

  const noAccess = run(revoked, 'preview')
  assert.equal(noAccess.phase, 'denied')
  assert.equal(last(noAccess, 'permissions').input.at, 'preview')
  const restored = run(blocked, 'restore', 'approve')
  assert.equal(restored.preview, null)
  assert.strictEqual(restored.rows, previewed.rows)
  assert.equal(run(restored, 'preview', 'approve').receipt.updated, 2)
})

test('a new reply invalidates the snapshot; fresh approval leaves the new reply alone', () => {
  const previewed = run(createSimulation(), 'preview')
  const replied = fault(previewed, 'reply')
  const blocked = run(replied, 'approve', 'approve')
  assert.equal(blocked.phase, 'stale')
  assert.equal(blocked.version, 2)
  assert.strictEqual(blocked.rows, replied.rows)
  assert.deepEqual(blocked.ledger, {})
  assert.equal(last(blocked, 'validate').output.snapshotMatches, false)

  const fresh = run(blocked, 'preview')
  assert.notEqual(fresh.preview.key, previewed.preview.key)
  assert.equal(fresh.preview.diff[0].reason, 'Already replied')
  assert.equal(fresh.preview.updates, 1)
  const approved = run(fresh, 'approve')
  assert.equal(approved.rows[0].date, SOURCE_DATE)
  assert.equal(approved.rows[1].date, TARGET_DATE)
  assert.equal(approved.receipt.updated, 1)
  assert.equal(approved.version, 3)
})

test('batch failure rolls back staged writes and retry needs another approval', () => {
  const previewed = run(createSimulation(), 'preview')
  const failed = run(fault(previewed, 'fail'), 'approve')
  assert.equal(failed.phase, 'failed')
  assert.equal(last(failed, 'commit').input.staged, 2)
  assert.equal(last(failed, 'commit').output.writes, 0)
  assert.strictEqual(failed.rows, previewed.rows)
  assert.strictEqual(failed.ledger, previewed.ledger)
  assert.equal(failed.receipt, null)
  assert.equal(failed.version, 1)
  assert.ok(last(failed, 'evaluate').output.every(({ passed }) => passed))
  const retried = run(failed, 'approve')
  assert.equal(retried.receipt.key, previewed.preview.key)
  assert.equal(retried.receipt.updated, 2)
  assert.equal(retried.version, 2)
})

test('a duplicate approval returns the original receipt without a second write', () => {
  const previewed = run(createSimulation(), 'preview')
  assert.strictEqual(fault(previewed, 'duplicate'), previewed)
  const committed = run(previewed, 'approve')
  assert.strictEqual(run(committed, 'approve'), committed)
  const duplicated = fault(committed, 'duplicate')
  assert.strictEqual(duplicated.receipt, committed.receipt)
  assert.strictEqual(duplicated.rows, committed.rows)
  assert.strictEqual(duplicated.ledger, committed.ledger)
  assert.equal(duplicated.version, committed.version)
  assert.equal(last(duplicated, 'commit').output.writes, 0)
})

test('lost response preserves the committed batch and receipt recovery uses the same key', () => {
  const previewed = run(createSimulation(), 'preview')
  assert.strictEqual(run(previewed, 'recover'), previewed)
  const lost = run(fault(previewed, 'lost'), 'approve')
  const original = lost.ledger[previewed.preview.key]
  assert.equal(lost.phase, 'lost')
  assert.equal(lost.receipt, null)
  assert.equal(lost.rows[0].date, TARGET_DATE)
  assert.equal(lost.version, 2)
  assert.equal(last(lost, 'commit').output.delivery, 'lost')

  const recovered = run(lost, 'recover')
  assert.equal(recovered.phase, 'committed')
  assert.strictEqual(recovered.rows, lost.rows)
  assert.strictEqual(recovered.receipt, original)
  assert.equal(recovered.version, lost.version)
  assert.equal(last(recovered, 'commit').input.attempt, 'recover response')
  assert.equal(last(recovered, 'commit').output.writes, 0)
})

test('editing invalidates old approval, reset restores defaults, and replay stops at preview', () => {
  const initial = createSimulation()
  const previewed = run(initial, 'preview')
  const changedRequest = EXAMPLES[1].request
  const edited = dispatch(previewed, 'edit', { request: changedRequest })
  assert.equal(edited.preview, null)
  assert.strictEqual(run(edited, 'approve'), edited)
  const changed = run(edited, 'preview', 'approve')
  const replayed = run(changed, 'replay')
  assert.equal(replayed.request, changedRequest)
  assert.equal(replayed.phase, 'preview')
  assert.equal(replayed.receipt, null)
  assert.equal(replayed.decision, null)
  assert.deepEqual(replayed.rows, initial.rows)
  assert.deepEqual(run(changed, 'reset'), initial)
})

test('sessions are isolated and reducer never mutates the input snapshot', () => {
  const initial = createSimulation()
  const independent = createSimulation()
  Object.freeze(initial.rows)
  initial.rows.forEach(Object.freeze)
  Object.freeze(initial.ledger)
  Object.freeze(initial.trace)
  Object.freeze(initial)

  const approved = run(initial, 'preview', 'approve')
  assert.equal(approved.version, 2)
  assert.equal(initial.version, 1)
  assert.deepEqual(initial, independent)
  assert.notStrictEqual(initial.rows, independent.rows)
  assert.notStrictEqual(initial.rows[0], independent.rows[0])
  assert.notStrictEqual(initial.ledger, independent.ledger)
})

test('clarification keeps the requested dates and still requires a preview and approval', () => {
  const request = ' Please   reschedule Dec 11 follow-ups until Dec 18. '
  const clarified = confirmReplyExclusion(request)
  const waiting = run(createSimulation(request), 'preview')
  const edited = dispatch(waiting, 'edit', { request: clarified })
  const previewed = run(edited, 'approve', 'preview')
  assert.equal(previewed.phase, 'preview')
  assert.equal(previewed.version, 1)
  assert.deepEqual(previewed.ledger, {})
  assert.equal(previewed.preview.diff[0].before, SOURCE_DATE)
  assert.equal(previewed.preview.diff[0].after, TARGET_DATE)
  assert.deepEqual(previewed.history.map(({ label }) => label), ['Clarification needed', 'Preview built'])
})

test('a stale write attempt remains inspectable after a fresh preview and later commit', () => {
  const previewed = run(createSimulation(), 'preview')
  const replied = fault(previewed, 'reply')
  const blocked = run(replied, 'approve')
  const approved = run(blocked, 'preview', 'approve')
  const [, replyEvent, staleEvent, freshEvent, commitEvent] = approved.history

  assert.deepEqual([replyEvent.fromVersion, replyEvent.version], [1, 2])
  assert.equal(staleEvent.label, 'Snapshot check blocked write')
  assert.deepEqual(staleEvent.steps.map(({ step }) => step), ['decision', 'permissions', 'validate', 'commit', 'evaluate'])
  assert.deepEqual(staleEvent.steps.find(({ step }) => step === 'validate').output, { snapshotMatches: false })
  assert.equal(staleEvent.steps.find(({ step }) => step === 'commit').output.writes, 0)
  assert.strictEqual(staleEvent, blocked.history.at(-1))
  assert.equal(freshEvent.steps.at(-1).output.version, 2)
  assert.deepEqual([commitEvent.fromVersion, commitEvent.version], [2, 3])
})

test('rejection and permission restoration are retained as separate events', () => {
  const previewed = run(createSimulation(), 'preview')
  const rejected = run(previewed, 'reject')
  const revoked = fault(run(rejected, 'preview'), 'revoke')
  const restored = run(revoked, 'approve', 'restore', 'preview')
  const rejection = restored.history.find(({ label }) => label === 'Changes rejected')
  assert.equal(rejection.steps.find(({ step }) => step === 'commit').status, 'skipped')
  assert.equal(restored.history.at(-3).label, 'Permission check blocked write')
  assert.equal(restored.history.at(-2).label, 'Permission restored')
  assert.equal(restored.history.at(-2).steps.length, 0)
  assert.equal(restored.history.at(-1).label, 'Preview built')
  assert.equal(restored.version, 1)
  assert.equal(restored.decision, null)
})

test('rollback, receipt recovery, and a duplicate use distinct history and write counts', () => {
  const previewed = run(createSimulation(), 'preview')
  const rolledBack = run(fault(previewed, 'fail'), 'approve')
  const retried = run(rolledBack, 'approve')
  const written = run(fault(previewed, 'lost'), 'approve')
  const recovered = run(written, 'recover')
  const duplicate = fault(recovered, 'duplicate')
  const commitOutput = ({ steps }) => steps.find(({ step }) => step === 'commit').output

  assert.equal(rolledBack.history.at(-1).label, 'Batch rolled back')
  assert.equal(commitOutput(rolledBack.history.at(-1)).writes, 0)
  assert.equal(retried.history.at(-1).label, 'Approved retry committed')
  assert.equal(duplicate.history.at(-3).label, 'Commit response lost')
  assert.equal(commitOutput(duplicate.history.at(-3)).writes, 2)
  assert.equal(duplicate.history.at(-2).label, 'Receipt recovered')
  assert.equal(duplicate.history.at(-1).label, 'Duplicate approval deduplicated')
  assert.deepEqual(duplicate.history.slice(-2).map((event) => commitOutput(event).writes), [0, 0])
  assert.equal(duplicate.version, 2)
})

test('inapplicable actions do not manufacture evidence, and replay starts a fresh history', () => {
  const initial = createSimulation()
  assert.strictEqual(run(initial, 'approve', 'recover', 'reject'), initial)
  assert.strictEqual(fault(initial, 'reply'), initial)
  const previewed = run(initial, 'preview')
  const committed = run(previewed, 'approve')
  const replayed = run(committed, 'replay')
  assert.deepEqual(initial.history, [])
  assert.equal(replayed.history.length, 1)
  assert.equal(replayed.history[0].label, 'Preview built')
  assert.ok(replayed.history[0].serial > committed.history.at(-1).serial)
  assert.equal(replayed.decision, null)
  assert.deepEqual(run(replayed, 'reset').history, [])
})

test('evaluation flags an excluded row that was changed and an unapproved commit', () => {
  const previewed = run(createSimulation(), 'preview')
  const approved = run(previewed, 'approve')
  const tampered = {
    ...approved,
    rows: approved.rows.map((row) => row.status === 'replied' ? { ...row, date: TARGET_DATE } : row),
  }
  const checks = evaluateCommit(previewed, tampered, previewed.preview, approved.receipt, { approved: false })
  assert.deepEqual(checks.filter(({ passed }) => !passed).map(({ invariant }) => invariant), [
    'Explicit approval for this batch',
    'Only previewed rows moved; every exclusion stayed put',
  ])
})
