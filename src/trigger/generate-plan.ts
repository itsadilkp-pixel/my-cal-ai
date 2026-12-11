import { task } from '@trigger.dev/sdk';

// Relative imports on purpose: Trigger.dev bundles this file with its own
// resolver, which does not know Metro's `@/` alias.
import { generatePlan } from '../lib/ai/plan-generation';
import { chargeAttempts, MAX_ATTEMPTS, planLimits } from '../lib/ai/plan-limits';
import { planInputSchema } from '../lib/plan';

export type GeneratePlanResult = {
  plan: { calories: number; protein: number; carbs: number; fat: number; rationale: string };
  source: 'ai' | 'formula';
  outcome?: string;
  attempts: number;
};

// Two bounded model attempts with the deterministic formula fallback. The task
// never throws for a provider fault: an incomplete run is what the API reports
// as 502, so a fallback here would hide a genuine dispatch problem.
export const generatePlanTask = task({
  id: 'generate-plan',
  maxDuration: 45,
  retry: { maxAttempts: 1 },
  run: async ({ input }: { input: unknown }): Promise<GeneratePlanResult> => {
    const parsed = planInputSchema.parse(input);
    // Re-checked here: a queued run can outlive the preview that granted it.
    const granted = await chargeAttempts(MAX_ATTEMPTS, planLimits());
    const { plan, source, outcome, attempts } = await generatePlan(parsed, granted);
    return { plan, source, outcome, attempts };
  },
});