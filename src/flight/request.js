export const DEFAULT_REQUEST = 'Move Friday’s follow-ups to next Friday, but leave anyone who replied alone.'
export const TIME_ZONE = 'America/New_York'
export const REFERENCE_DATE = '2026-12-09'
export const SOURCE_DATE = '2026-12-11'
export const TARGET_DATE = '2026-12-18'
export const MAX_REQUEST_LENGTH = 240

export const EXAMPLES = [
  { label: 'Original', request: DEFAULT_REQUEST },
  { label: 'Explicit dates', request: 'Reschedule Dec 11 follow-ups to Dec 18. Skip anyone who replied.' },
  { label: 'Needs clarification', request: 'Move Friday’s follow-ups to next Friday.' },
]

export function confirmReplyExclusion(request) {
  const instruction = request.trim().replace(/\s+/g, ' ').replace(/[,.!; ]+$/, '')
  return `${instruction}, skip anyone who replied.`
}

export function parseRequest(request) {
  if (typeof request !== 'string' || !request.trim() || request.length > MAX_REQUEST_LENGTH) {
    return { kind: 'invalid', message: 'Enter a request between 1 and 240 characters.' }
  }

  const normalized = request.toLowerCase().trim().replaceAll('’', "'").replace(/\s+/g, ' ')
  const match = normalized.match(/^(?:please )?(?:move|reschedule|push) (friday|(?:dec(?:ember)?\.? )\d{1,2}|\d{4}-\d{2}-\d{2})(?:'s)? follow[- ]?ups? (?:to|until) (next friday|(?:dec(?:ember)?\.? )\d{1,2}|\d{4}-\d{2}-\d{2})(.*)$/)

  if (!match) {
    return { kind: 'clarify', message: 'Which follow-ups should move, and to what date? Try the explicit-dates example.' }
  }

  const [, source, target, remainder] = match
  const date = (value, relative, fixed) => {
    if (value === relative || value === fixed) return fixed
    const day = value.match(/^dec(?:ember)?\.? (\d{1,2})$/)?.[1]
    return day ? `2026-12-${day.padStart(2, '0')}` : value
  }

  const policy = remainder.replace(/^[,.; ]+|[.! ]+$/g, '').replace(/^but /, '')
  if (!policy) {
    return { kind: 'clarify', reason: 'reply-policy', message: 'Should follow-ups for people who already replied stay put?' }
  }

  if (!/^(?:leave (?:anyone|people|everyone) (?:who replied|who has replied) alone|skip (?:anyone who replied|people who replied|replied contacts|replies)|only (?:unanswered follow[- ]?ups|(?:people|contacts) who haven't replied))$/.test(policy)) {
    return { kind: 'clarify', message: 'This demo moves unanswered follow-ups. Specify “skip anyone who replied” to confirm that scope.' }
  }

  return {
    kind: 'intent',
    operation: 'reschedule_follow_ups',
    from: date(source, 'friday', SOURCE_DATE),
    to: date(target, 'next friday', TARGET_DATE),
    excludeReplies: true,
    timeZone: TIME_ZONE,
  }
}
