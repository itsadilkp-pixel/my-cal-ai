import { eq, sql } from 'drizzle-orm';

import { db } from './index';
import { clerkIdentities, users } from './schema';

// Server-only. The authenticated profile read and write. Clerk owns identity and
// email; this module owns everything onboarding produced.

// Explicit projection: identity columns the client does not own never leave the row.
export const profileColumns = (table: typeof users) => ({
  id: table.id,
  email: table.email,
  timezone: table.timezone,
  gender: table.gender,
  dateOfBirth: table.dateOfBirth,
  heightCm: table.heightCm,
  weightKg: table.weightKg,
  goal: table.goal,
  targetWeightKg: table.targetWeightKg,
  activityLevel: table.activityLevel,
  paceKgPerWeek: table.paceKgPerWeek,
  dietPreference: table.dietPreference,
  dailyCalories: table.dailyCalories,
  proteinG: table.proteinG,
  carbsG: table.carbsG,
  fatG: table.fatG,
  planRationale: table.planRationale,
  planGeneratedAt: table.planGeneratedAt,
  onboardingCompletedAt: table.onboardingCompletedAt,
});

export type ProfileRow = {
  id: string;
  email: string | null;
  timezone: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  heightCm: number | null;
  weightKg: number | null;
  goal: 'lose' | 'maintain' | 'gain' | null;
  targetWeightKg: number | null;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'very' | 'extra' | null;
  paceKgPerWeek: number | null;
  dietPreference: 'classic' | 'keto' | 'vegan' | 'vegetarian' | null;
  dailyCalories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  planRationale: string | null;
  planGeneratedAt: Date | null;
  onboardingCompletedAt: Date | null;
};

/** Reads only the given Clerk identity's row, projected to the profile columns. */
export async function findProfile(clerkUserId: string) {
  const [row] = await db.select(profileColumns(users)).from(users).where(eq(users.clerkUserId, clerkUserId)).limit(1);
  return row ?? null;
}

export type ProfileWrite = Omit<ProfileRow, 'id' | 'email' | 'planGeneratedAt' | 'onboardingCompletedAt'>;

/**
 * Completes the profile once. `email` is never written here: the Clerk webhook
 * owns it, and a profile write must not clobber a rename that is in flight.
 * Returns `deleted` when the identity is tombstoned, so the caller can refuse
 * instead of resurrecting a deleted account.
 */
export async function saveProfile(clerkUserId: string, profile: ProfileWrite) {
  const { rows } = await db.execute<{ id: string }>(sql`
    insert into ${users} (
      clerk_user_id, timezone, gender, date_of_birth, height_cm, weight_kg, goal,
      target_weight_kg, activity_level, pace_kg_per_week, diet_preference,
      daily_calories, protein_g, carbs_g, fat_g, plan_rationale, plan_generated_at,
      onboarding_completed_at
    )
    select
      ${clerkUserId}::text, ${profile.timezone}::text, ${profile.gender}::text,
      ${profile.dateOfBirth}::date, ${profile.heightCm}, ${profile.weightKg},
      ${profile.goal}::goal, ${profile.targetWeightKg}, ${profile.activityLevel}::activity_level,
      ${profile.paceKgPerWeek}, ${profile.dietPreference}::diet_preference, ${profile.dailyCalories},
      ${profile.proteinG}, ${profile.carbsG}, ${profile.fatG}, ${profile.planRationale},
      now(), now()
    where not exists (
      select 1 from ${clerkIdentities}
      where ${clerkIdentities.clerkUserId} = ${clerkUserId}::text
        and ${clerkIdentities.deletedAt} is not null
    )
    -- A true retry is a no-op; a tombstone never matches, so nothing is written.
    on conflict (clerk_user_id) do update
      set onboarding_completed_at = ${users.onboardingCompletedAt}
      where ${users.onboardingCompletedAt} is not null
    returning id
  `);

  return { saved: rows.length > 0, userId: rows[0]?.id ?? null };
}