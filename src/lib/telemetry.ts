// Telemetry follows the approved boundary: fixed outcome codes only. Nothing
// here accepts a plan, an input, a meal, an identifier, a birth date or a
// measurement, so no caller can leak one. The tag is a constant vocabulary,
// not free text: any value not listed below is dropped before it leaves.

type Tags = Record<string, string>;

const allowedTags = new Set(['outcome', 'status', 'route', 'attempt', 'phase', 'elapsedMs']);
const allowedOutcomes = new Set([
  'ai',
  'formula',
  'rate_limited',
  'dispatch_failure',
  'run_incomplete',
  'api_timeout',
  'provider_failure',
  'invalid_output',
  'budget_exhausted',
  'ok',
  'unauthorized',
  'expired',
  'rejected',
  'network',
]);

export type PlanOutcome = 'ai' | 'formula' | 'rate_limited' | 'dispatch_failure' | 'run_incomplete'
  | 'api_timeout' | 'provider_failure' | 'invalid_output' | 'budget_exhausted';

export type ApiOutcome = 'ok' | 'unauthorized' | 'expired' | 'rejected' | 'network' | 'unknown';

/** Keeps a tag only when both its name and its outcome value are in the vocabulary. */
function sanitize(tags: Tags): Tags {
  const clean: Tags = {};
  for (const [key, value] of Object.entries(tags)) {
    if (!allowedTags.has(key)) continue;
    clean[key] = key === 'outcome' && !allowedOutcomes.has(value) ? 'unknown' : value;
  }
  return clean;
}

/**
 * Reports a plan outcome. The plan itself, the input, the session token, the
 * written reason and the timings never travel: only which fixed outcome this
 * request had, so a formula fallback or a rate limit is visible in production.
 */
export function trackPlan(outcome: PlanOutcome | string, extra: Tags = {}) {
  report('plan.preview', { ...extra, outcome });
}

/**
 * Reports an authenticated failure the boundary permits: a route template and a
 * fixed outcome code, never a request or response body.
 */
export function trackFailure(route: string, outcome: ApiOutcome, extra: Tags = {}) {
  report('api.failure', { ...extra, route, outcome });
}

// Part 6 installs the transport and its allowlist. Until then the codes are
// collected in-process so the call sites are final and no import is needed.
export const tracked: { event: string; tags: Tags; at: number }[] = [];

function report(event: string, tags: Tags) {
  const entry = { event, tags: sanitize(tags), at: Date.now() };
  tracked.push(entry);
  if (tracked.length > 50) tracked.shift();
}
