import { useAuth } from '@clerk/expo';
import { useMutation } from '@tanstack/react-query';

import { planInputSchema } from './plan';
import type { Plan, PlanInput } from './plan';
import type { PlanSource } from './plan-preview';
import { DEFAULT_TIMEZONE, isValidTimezone } from './timezone';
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

async function read<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new ApiError(body?.error ?? `Request failed (${response.status}).`, response.status);
  }
  return response.json() as Promise<T>;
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

type PlanPreview = { plan: Plan; source: PlanSource; signedPreview: string };

export async function requestPlan(input: PlanInput): Promise<Plan> {
  const parsed = planInputSchema.parse(input);
  const response = await fetch(api('/api/plan'), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ session: onboardingSession, input: parsed }),
  });
  const preview = await read<PlanPreview>(response);
  reviewed = { input: parsed, plan: preview.plan, source: preview.source, signedPreview: preview.signedPreview };
  return preview.plan;
}

export function useSaveProfile() {
  const { getToken } = useAuth();

  return useMutation<void, ApiError, void>({
    mutationFn: async () => {
      if (!reviewed) throw new ApiError('Build a plan before saving it.', 409);
      const token = await getToken();
      if (!token) throw new ApiError('Sign in to save your plan.', 401);

      const response = await fetch(api('/api/profile'), {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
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
      // The profile is now the server's; local drafts must not outlive it.
      await read<{ profile: unknown }>(response);
      reviewed = null;
      delete draft.plan;
    },
  });
}