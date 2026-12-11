import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

import { z } from 'zod';

import { planInputSchema, planSchema } from './plan';
import type { Plan, PlanInput } from './plan';

// The server-issued proof for the exact preview a user reviewed. POST /api/plan
// signs it; the authenticated profile write only persists a plan that presents
// one, so targets can never be invented or swapped between review and save.

export const PREVIEW_TTL_MS = 30 * 60_000;

export const planSourceSchema = z.enum(['ai', 'formula']);
export type PlanSource = z.infer<typeof planSourceSchema>;

export const previewProofSchema = z.string().regex(/^\d{1,15}\.[A-Za-z0-9_-]{43}$/);

export const signPlanProofSchema = z.object({
  input: planInputSchema,
  plan: planSchema,
  source: planSourceSchema,
});

// The refines live on their own schemas: zod 3 drops a refinement when a schema
// that carries one is extended.
export const saveProfileSchema = z.object({
  input: planInputSchema,
  plan: planSchema.refine(({ calories, protein, carbs, fat }) => Math.abs(4 * protein + 4 * carbs + 9 * fat - calories) <= calories * 0.15, {
    message: 'The plan macros do not match its calories.',
  }),
  source: planSourceSchema,
  timezone: z.string().min(1).max(64), // IANA, validated at the API boundary
  signedPreview: previewProofSchema,
});

export type SaveProfile = z.infer<typeof saveProfileSchema>;

export type SignedPreview = {
  /** `<expiresAtMs>.<signature>` — opaque to the client, verified on save. */
  signedPreview: string;
  expiresAt: string;
};

function secret(): string {
  const value = process.env.PLAN_PREVIEW_SECRET;
  if (!value || value.length < 16) {
    throw new Error('Set PLAN_PREVIEW_SECRET (16+ characters) in the server environment.');
  }
  return value;
}

function digest(expiresAtMs: number, input: PlanInput, plan: Plan, source: PlanSource) {
  const body = JSON.stringify([input, plan, source]);
  return createHmac('sha256', secret())
    .update(`${expiresAtMs}.${body}`)
    .digest('base64url');
}

export function signPreview(input: PlanInput, plan: Plan, source: PlanSource): SignedPreview {
  const expiresAtMs = Date.now() + PREVIEW_TTL_MS;
  return {
    signedPreview: `${expiresAtMs}.${digest(expiresAtMs, input, plan, source)}`,
    expiresAt: new Date(expiresAtMs).toISOString(),
  };
}

export type PreviewVerdict = 'valid' | 'expired' | 'invalid';

/**
 * Checks a proof against the exact preview being saved. Expiry is reported
 * separately so the API can tell the user to review a fresh preview.
 */
export function verifyPreview(
  signedPreview: string,
  input: PlanInput,
  plan: Plan,
  source: PlanSource,
  now = Date.now(),
): PreviewVerdict {
  const [expires, signature] = signedPreview.split('.');
  const expiresAtMs = Number(expires);
  if (!Number.isSafeInteger(expiresAtMs) || !signature || expiresAtMs <= now) return 'expired';

  const expected = Buffer.from(digest(expiresAtMs, input, plan, source));
  const actual = Buffer.from(signature);
  return actual.length === expected.length && timingSafeEqual(actual, expected) ? 'valid' : 'invalid';
}

/** Reuse for identical preview requests, so a double tap does not cost two runs. */
export function previewKey(input: PlanInput): string {
  return createHash('sha256').update(JSON.stringify(planInputSchema.parse(input))).digest('base64url');
}