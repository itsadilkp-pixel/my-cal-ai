import { useMutation } from '@tanstack/react-query';

import { formulaPlan, planInputSchema } from './plan';
import type { Plan, PlanInput } from './plan';

// Part 4: replace with POST /api/plan backed by OpenAI + Trigger.dev.
export async function requestPlan(input: PlanInput): Promise<Plan> {
  const parsed = planInputSchema.parse(input);
  await new Promise<void>((resolve) => setTimeout(resolve, 1200));
  return formulaPlan(parsed);
}

export function useSaveProfile() {
  // Part 4: save through the authenticated profile endpoint.
  return useMutation<void, Error, void>({ mutationFn: async () => {} });
}
