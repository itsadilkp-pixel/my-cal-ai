import { useAuth } from '@clerk/expo';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { trackFailure, trackPlan } from './telemetry';
import type { ApiOutcome, PlanOutcome } from './telemetry';
import { planInputSchema } from './plan';
import type { Plan, PlanInput } from './plan';
import type { PlanSource } from './plan-preview';
import { DEFAULT_TIMEZONE, isValidTimezone } from './timezone';
import { resetOnboarding } from '@/onboarding/session';
import { draft } from '@/onboarding/steps';

// The app's only door to the API. Onboarding screens call these signatures; the
// Part 2 local formula moved behind POST /api/plan without touching them.

const API_ORIGIN = (process.env.EXPO_PUBLIC_API_ORIGIN ?? '').replace(/\/+$/, '');

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function api(path: string): string {
  return `${API_ORIGIN}${path}`;
}

function outcomeOf(error: unknown): ApiOutcome {
  if (!(error instanceof ApiError)) return 'network';
  if (error.status === 401) return 'unauthorized';
  if (error.status === 410) return 'expired';
  if (error.status >= 400 && error.status < 500) return 'rejected';
  return 'unknown';
}

async function read<T>(response: Response, route: string): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    const error = new ApiError(body?.error ?? `Request failed (${response.status}).`, response.status);
    trackFailure(route, outcomeOf(error));
    throw error;
  }
  return response.json() as Promise<T>;
}

// The bearer header every authenticated route expects. A signed-out device is
// refused here, so a screen never has to guess whether it can read the API.
async function bearer(getToken: () => Promise<string | null>): Promise<string> {
  const token = await getToken();
  if (!token) throw new ApiError('Sign in to continue.', 401);
  return `Bearer ${token}`;
}

// One anonymous onboarding session, so the approved hourly preview limit can be
// counted. Not an identity: it proves nothing and is never sent with saves.
const onboardingSession = Math.random().toString(36).slice(2) + Date.now().toString(36);

// What the user actually reviewed. The save must present this exact preview.
let reviewed: { input: PlanInput; plan: Plan; source: PlanSource; signedPreview: string } | null = null;

/** The device zone, or UTC where it cannot supply a valid IANA zone (the meal-day rule). */
export function deviceTimezone(): string {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return isValidTimezone(zone) ? zone : DEFAULT_TIMEZONE;
  } catch {
    return DEFAULT_TIMEZONE;
  }
}

type PlanPreview = { plan: Plan; source: PlanSource; signedPreview: string; outcome?: PlanOutcome };

export async function requestPlan(input: PlanInput): Promise<Plan> {
  const parsed = planInputSchema.parse(input);
  const response = await fetch(api('/api/plan'), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ session: onboardingSession, input: parsed }),
  });
  const preview = await read<PlanPreview>(response, '/api/plan');
  reviewed = { input: parsed, plan: preview.plan, source: preview.source, signedPreview: preview.signedPreview };
  // The outcome says whether the answer was the model's or the formula's, and
  // why — never what the plan says.
  trackPlan(preview.outcome ?? preview.source);
  return preview.plan;
}

export function useSaveProfile() {
  const { getToken } = useAuth();
  const client = useQueryClient();

  return useMutation<Profile, ApiError, void>({
    mutationFn: async () => {
      if (!reviewed) throw new ApiError('Build a plan before saving it.', 409);
      const authorization = await bearer(getToken);

      const response = await fetch(api('/api/profile'), {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization },
        body: JSON.stringify({
          profile: {
            input: reviewed.input,
            plan: reviewed.plan,
            source: reviewed.source,
            timezone: deviceTimezone(),
            signedPreview: reviewed.signedPreview,
          },
        }),
      });
      // The saved profile is the server's answer, so it seeds the cache instead
      // of being fetched again right after onboarding.
      const { profile } = await read<{ profile: Profile }>(response, '/api/profile');
      reviewed = null;
      delete draft.plan;
      client.setQueryData(profileKey, profile);
      return profile;
    },
  });
}
export type Profile = {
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
  planGeneratedAt: string | null;
  onboardingCompletedAt: string | null;
};

const profileKey = ['profile'] as const;

/**
 * The signed-in account's profile, or null before onboarding completes. Home
 * and the gate read this one key, so a save seeds it and every screen agrees.
 */
export function useProfile() {
  const { getToken } = useAuth();

  return useQuery<Profile | null, ApiError>({
    queryKey: profileKey,
    queryFn: async () => {
      const authorization = await bearer(getToken);
      const response = await fetch(api('/api/profile'), { headers: { authorization } });
      const { profile } = await read<{ profile: Profile | null }>(response, '/api/profile');
      return profile;
    },
  });
}

// Part 5 replaces both meals calls. Their shapes are fixed now so Home and the
// scanner can be built against the final contract instead of the stub.
export type Meal = {
  id: string;
  imageUrl: string;
  status: 'analyzing' | 'completed' | 'analysis_failed';
  name: string | null;
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  errorReason: string | null;
  loggedAt: string;
};

/**
 * The profile's meals for one profile-local calendar date, keyed by that date so
 * browsing history caches each day on its own. Part 5 buckets the day in the
 * saved IANA zone, so two devices on one account will agree.
 */
const mealsKey = (date: string) => ['meals', date] as const;

// Polling belongs to the analyzing rows only. One row settles in seconds, so a
// day with nothing analyzing never polls, and the page stops on its own once the
// last row settles.
const ANALYZING_POLL_MS = 2000;

export function useMeals(date: string) {
  const { getToken } = useAuth();
  const [armed, setArmed] = useState(false);

  const query = useQuery<Meal[], ApiError>({
    queryKey: mealsKey(date),
    queryFn: async () => {
      const authorization = await bearer(getToken);
      const response = await fetch(api(`/api/meals?date=${encodeURIComponent(date)}`), {
        headers: { authorization },
      });
      const { meals } = await read<{ meals: Meal[] }>(response, '/api/meals');
      return meals;
    },
    refetchInterval: (current) => {
      if (!armed) return false;
      const analyzing = (current.state.data ?? []).some((meal) => meal.status === 'analyzing');
      if (!analyzing) setArmed(false);
      return analyzing ? ANALYZING_POLL_MS : false;
    },
  });

  // A scan hands back a day that is still analyzing; that is the only time the
  // poll runs, and it switches itself off when nothing is left in flight.
  const watch = () => setArmed(true);
  return { ...query, watch };
}

/**
 * The two endpoints Part 5 fills in. They exist now so a caller is written once
 * against the final contract, and a request that cannot succeed yet fails as a
 * plain ApiError the screens already render.
 */
export function useLogMeal() {
  const { getToken } = useAuth();
  const client = useQueryClient();

  return useMutation<Meal, ApiError, { image: string }>({
    mutationFn: async ({ image }) => {
      const authorization = await bearer(getToken);
      const response = await fetch(api('/api/meals'), {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization },
        body: JSON.stringify({ image }),
      });
      const { meal } = await read<{ meal: Meal }>(response, '/api/meals');
      await client.invalidateQueries({ queryKey: ['meals'] });
      return meal;
    },
  });
}

export function useDeleteAccount() {
  const { getToken } = useAuth();
  const client = useQueryClient();

  return useMutation<void, ApiError, void>({
    mutationFn: async () => {
      const authorization = await bearer(getToken);
      const response = await fetch(api('/api/profile'), { method: 'DELETE', headers: { authorization } });
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { error?: string } | null;
        const error = new ApiError(body?.error ?? `Request failed (${response.status}).`, response.status);
        trackFailure('/api/profile', outcomeOf(error));
        throw error;
      }
      // Nothing about the deleted account may stay on the device.
      client.clear();
      reviewed = null;
      delete draft.plan;
      resetOnboarding();
    },
  });
}
