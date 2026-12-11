import { ageFrom, formulaPlan, isPlausible, planInputSchema } from '../plan';
import type { Plan, PlanInput } from '../plan';
import { MAX_ATTEMPTS } from './plan-limits';
import { planProvider } from './provider';
import type { PlanProvider } from './types';

// The `generate-plan` task and the API's own fallback both run this, so an
// exhausted attempt budget means the same thing wherever it is spent. Relative
// imports keep this file resolvable by Trigger.dev's bundler.

export type PlanOutcome =
  /** The model returned targets that passed the schema and plausibility checks. */
  | 'ai'
  /** A model call raised, timed out or was refused. */
  | 'provider_failure'
  /** The model answered, but not with plausible schema-valid targets. */
  | 'invalid_output'
  /** No provider was configured or constructed at the API runtime. */
  | 'dispatch_failure'
  /** The app-wide paid-attempt budget is spent for the day. */
  | 'budget_exhausted';

export type GeneratedPlan = {
  plan: Plan;
  source: 'ai' | 'formula';
  /** Why AI targets were not used; `undefined` when they were. */
  outcome?: PlanOutcome;
  attempts: number;
};

/** Age for the prompt: derived here, so a date of birth never leaves the eligibility boundary. */
export function generationInput(input: PlanInput) {
  const parsed = planInputSchema.parse(input);
  return { ...parsed, age: ageFrom(parsed.dateOfBirth) };
}

/** Spends at most `attempts` model calls, then returns the deterministic formula. */
export async function generatePlan(
  input: PlanInput,
  attempts: number = MAX_ATTEMPTS,
  /** The provider seam; injected so the fallback paths can be exercised without a model. */
  createProvider: () => PlanProvider = planProvider,
): Promise<GeneratedPlan> {
  const fallback = (outcome: PlanOutcome, spent: number): GeneratedPlan => ({
    plan: formulaPlan(input),
    source: 'formula',
    outcome,
    attempts: spent,
  });

  const budget = Math.max(0, Math.min(attempts, MAX_ATTEMPTS));
  if (budget === 0) return fallback('budget_exhausted', 0);

  let provider;
  try {
    provider = createProvider();
  } catch {
    return fallback('dispatch_failure', 0);
  }

  const generation = generationInput(input);
  let outcome: PlanOutcome = 'provider_failure';

  for (let attempt = 1; attempt <= budget; attempt += 1) {
    try {
      // The adapter validates its own dialect; this is the cross-provider gate.
      const plan = await provider.generatePlan(generation);
      provider.schema.parse({
        calories: plan.calories,
        protein_g: plan.protein,
        carbs_g: plan.carbs,
        fat_g: plan.fat,
        rationale: plan.rationale,
      });
      if (isPlausible(plan)) return { plan, source: 'ai', attempts: attempt };
      outcome = 'invalid_output';
    } catch {
      outcome = 'provider_failure';
    }
  }

  return fallback(outcome, budget);
}