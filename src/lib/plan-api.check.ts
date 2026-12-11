// Checks for the plan API's pure logic: the signed preview proof, the bounded
// generation fallback, the IANA-zone calendar math, and Home's day rules.
// Run with `npm run check`.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { generatePlan } from './ai/plan-generation';
import type { PlanProvider } from './ai/types';
import { planInputSchema } from './plan';
import { PREVIEW_TTL_MS, previewKey, signPreview, verifyPreview } from './plan-preview';
import { nextProfileMidnight, profileToday, sumCompleted } from './home-days';
import { isCalendarDay, isSelectableDay, isValidTimezone, shiftCalendarDay, weekSnappedStrip, zonedDayRange, zonedParts } from './timezone';

const input = planInputSchema.parse({
  gender: 'male',
  dateOfBirth: '1994-03-11',
  heightCm: 178,
  weightKg: 82,
  goal: 'lose',
  targetWeightKg: 74,
  activityLevel: 'moderate',
  paceKgPerWeek: 0.5,
  dietPreference: 'classic',
});

const plan = { calories: 2100, protein: 158, carbs: 210, fat: 70, rationale: 'Keep the pace steady.' };

process.env.PLAN_PREVIEW_SECRET = 'test-only-secret-material';

describe('plan preview proof', () => {
  it('accepts the exact preview it signed', () => {
    const { signedPreview, expiresAt } = signPreview(input, plan, 'ai');
    const remaining = new Date(expiresAt).getTime() - Date.now();
    assert.ok(remaining > PREVIEW_TTL_MS - 1_000 && remaining <= PREVIEW_TTL_MS);
    assert.equal(verifyPreview(signedPreview, input, plan, 'ai'), 'valid');
  });

  it('rejects a modified plan, source or input', () => {
    const { signedPreview } = signPreview(input, plan, 'ai');
    assert.equal(verifyPreview(signedPreview, input, { ...plan, calories: 2400 }, 'ai'), 'invalid');
    assert.equal(verifyPreview(signedPreview, input, plan, 'formula'), 'invalid');
    assert.equal(verifyPreview(signedPreview, { ...input, weightKg: 90 }, plan, 'ai'), 'invalid');
  });

  it('reports an expired proof separately so the app can ask for a fresh preview', () => {
    const { signedPreview } = signPreview(input, plan, 'formula');
    const later = Date.now() + PREVIEW_TTL_MS + 1;
    assert.equal(verifyPreview(signedPreview, input, plan, 'formula', later), 'expired');
    assert.equal(verifyPreview('nope', input, plan, 'formula'), 'expired');
  });

  it('deduplicates identical preview requests', () => {
    assert.equal(previewKey(input), previewKey({ ...input }));
    assert.notEqual(previewKey(input), previewKey({ ...input, paceKgPerWeek: 1 }));
  });
});

describe('bounded generation', () => {
  // The seam is a stub: nothing here reaches a model provider.
  const stub = (generate: PlanProvider['generatePlan']) => (): PlanProvider => ({
    schema: { parse: (value: unknown) => value } as never,
    toPlan: (value: unknown) => value as never,
    generatePlan: generate,
  });

  it('spends both attempts and then attributes the deterministic formula', async () => {
    let calls = 0;
    const create = stub(async () => {
      calls += 1;
      throw new Error('provider refused');
    });
    const result = await generatePlan(input, 2, create);
    assert.equal(calls, 2);
    assert.equal(result.source, 'formula');
    assert.equal(result.outcome, 'provider_failure');
  });

  it('stops at the first plausible answer and ignores an implausible one', async () => {
    const answers = [
      { calories: 3200, protein: 10, carbs: 10, fat: 10, rationale: 'Impossible macros.' },
      { calories: 2050, protein: 150, carbs: 195, fat: 68, rationale: 'Steady deficit.' },
    ];
    let calls = 0;
    const result = await generatePlan(input, 2, stub(async () => answers[calls++]));
    assert.equal(calls, 2);
    assert.equal(result.source, 'ai');
    assert.equal(result.attempts, 2);
    assert.equal(result.plan.rationale, 'Steady deficit.');
  });

  it('falls back when no provider is configured, and when the budget is exhausted', async () => {
    const missing = () => {
      throw new Error('AI_PROVIDER has no adapter');
    };
    assert.equal((await generatePlan(input, 2, missing)).outcome, 'dispatch_failure');
    assert.equal((await generatePlan(input, 0, missing)).outcome, 'budget_exhausted');
    assert.equal((await generatePlan(input, 0, missing)).source, 'formula');
  });
});

describe('IANA zones', () => {
  it('validates zones', () => {
    assert.ok(isValidTimezone('Asia/Kolkata'));
    assert.ok(isValidTimezone('UTC'));
    assert.ok(!isValidTimezone('Mars/Olympus'));
    assert.ok(!isValidTimezone(''));
    assert.ok(!isValidTimezone(42));
  });

  it('buckets an instant into the zone wall clock, not UTC', () => {
    // 2026-12-08T19:00Z is 00:30 on the 9th in Kolkata (UTC+5:30).
    assert.deepEqual(zonedParts(new Date('2026-12-08T19:00:00Z'), 'Asia/Kolkata'), {
      date: '2026-12-09',
      time: '00:30',
      weekday: 3,
    });
  });

  it('ends a local day at the next local midnight', () => {
    const { start, end } = zonedDayRange('2026-12-09', 'Asia/Kolkata');
    assert.equal(start.toISOString(), '2026-12-08T18:30:00.000Z');
    assert.equal(end.toISOString(), '2026-12-09T18:30:00.000Z');
  });

  it('tracks the DST transition without losing or repeating a minute', () => {
    // Berlin springs forward at 02:00 on 2026-03-29, so that day is 23 hours.
    const normal = zonedDayRange('2026-03-28', 'Europe/Berlin');
    const spring = zonedDayRange('2026-03-29', 'Europe/Berlin');
    assert.equal(normal.end.getTime() - normal.start.getTime(), 24 * 3_600_000);
    assert.equal(spring.start.toISOString(), '2026-03-28T23:00:00.000Z');
    assert.equal(spring.end.toISOString(), '2026-03-29T22:00:00.000Z');
    assert.equal(spring.end.getTime() - spring.start.getTime(), 23 * 3_600_000);
  });

  it('accepts only calendar dates that exist', () => {
    assert.ok(isCalendarDay('2026-02-28'));
    assert.ok(!isCalendarDay('2026-02-30'));
    assert.ok(!isCalendarDay('26-02-28'));
  });
});
describe('Home calendar', () => {
  it('shows the three whole weeks that end on this week\'s Monday', () => {
    const strip = weekSnappedStrip('2026-03-11');
    assert.equal(strip.length, 21);
    // Focused on a day that is still ahead, Home must not show a page of last month.
    assert.equal(strip.at(-1), '2026-03-09');
    assert.equal(new Date(`${strip.at(-1)}T12:00:00.000Z`).getUTCDay(), 1);
    assert.equal(shiftCalendarDay(strip[0]!, 20), strip.at(-1));
  });

  it('refuses a day that has not happened yet', () => {
    assert.equal(isSelectableDay('2026-03-12', '2026-03-11'), false);
    assert.equal(isSelectableDay('2026-03-11', '2026-03-11'), true);
    assert.equal(isSelectableDay('2026-02-30', '2026-03-11'), false);
  });

  it('reads today off the profile zone, not the device', () => {
    const instant = new Date('2026-03-11T18:35:00.000Z');
    assert.equal(profileToday('Asia/Kolkata', instant), '2026-03-12');
    assert.equal(profileToday('America/Los_Angeles', instant), '2026-03-11');
  });

  it('rolls over at the next profile midnight, and only then', () => {
    const instant = new Date('2026-03-11T18:35:00.000Z');
    // 18:35 UTC on the 11th is 00:05 on the 12th in Kolkata.
    assert.equal(nextProfileMidnight('Asia/Kolkata', instant)?.toISOString(), '2026-03-12T18:30:00.000Z');
    assert.equal(nextProfileMidnight('UTC', instant)?.toISOString(), '2026-03-12T00:00:00.000Z');
  });

  it('counts completed meals only', () => {
    const day = [
      { status: 'completed', calories: 400, proteinG: 30, carbsG: 40, fatG: 10 },
      { status: 'analyzing', calories: null, proteinG: null, carbsG: null, fatG: null },
      { status: 'analysis_failed', calories: null, proteinG: null, carbsG: null, fatG: null },
      { status: 'completed', calories: 250, proteinG: 20, carbsG: null, fatG: 5 },
    ] as const;
    assert.deepEqual(sumCompleted(day), { calories: 650, protein: 50, carbs: 40, fat: 15 });
    assert.deepEqual(sumCompleted([]), { calories: 0, protein: 0, carbs: 0, fat: 0 });
  });
});
