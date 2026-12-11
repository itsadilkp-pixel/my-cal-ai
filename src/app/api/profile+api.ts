import { z } from 'zod';

import { findProfile, saveProfile } from '@/db/profiles';
import { saveProfileSchema, verifyPreview } from '@/lib/plan-preview';
import { getAuthUserId, unauthorized } from '@/lib/server-auth';
import { isValidTimezone } from '@/lib/timezone';

// The authenticated profile. Reads project only profile columns; the write
// persists the exact preview the user reviewed, proven by its server signature.

export async function GET(request: Request) {
  const clerkUserId = await getAuthUserId(request);
  if (!clerkUserId) return unauthorized();

  return Response.json({ profile: await findProfile(clerkUserId) });
}

const bodySchema = z.object({ profile: saveProfileSchema });

export async function POST(request: Request) {
  const clerkUserId = await getAuthUserId(request);
  if (!clerkUserId) return unauthorized();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Send a JSON body.' }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: 'Invalid profile.', issues: parsed.error.issues }, { status: 400 });
  }
  const { input, plan, source, timezone, signedPreview } = parsed.data.profile;

  if (!isValidTimezone(timezone)) {
    return Response.json({ error: 'Use an IANA timezone such as Asia/Kolkata.' }, { status: 400 });
  }

  // Deterministic targets are reproducible server-side, so a proof is always available.
  const verdict = verifyPreview(signedPreview, input, plan, source);
  if (verdict === 'expired') {
    return Response.json({ error: 'This preview has expired. Review your plan again.' }, { status: 410 });
  }
  if (verdict === 'invalid') {
    return Response.json({ error: 'This preview does not match the plan being saved.' }, { status: 400 });
  }

  const { saved } = await saveProfile(clerkUserId, {
    timezone,
    gender: input.gender,
    dateOfBirth: input.dateOfBirth,
    heightCm: input.heightCm,
    weightKg: input.weightKg,
    goal: input.goal,
    targetWeightKg: input.goal === 'maintain' ? null : input.targetWeightKg ?? null,
    activityLevel: input.activityLevel,
    paceKgPerWeek: input.goal === 'maintain' ? null : input.paceKgPerWeek ?? null,
    dietPreference: input.dietPreference,
    dailyCalories: plan.calories,
    proteinG: plan.protein,
    carbsG: plan.carbs,
    fatG: plan.fat,
    planRationale: plan.rationale,
  });

  // A tombstoned identity is refused by the write, so no preview resurrects it.
  if (!saved) return Response.json({ error: 'This account has been deleted.' }, { status: 403 });

  // A retry by the same account returns the completed profile instead of a second copy.
  return Response.json({ profile: await findProfile(clerkUserId) });
}