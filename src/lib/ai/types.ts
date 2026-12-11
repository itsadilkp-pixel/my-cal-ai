import { z } from 'zod';

import type { Plan, PlanInput } from '../plan';

// The exact JSON contract every provider adapter must fill. Kept next to the
// Zod schema the task validates output with, so the two cannot drift apart.
export const aiPlanJsonSchema = {
  type: 'object',
  properties: {
    calories: { type: 'integer' },
    protein_g: { type: 'integer' },
    carbs_g: { type: 'integer' },
    fat_g: { type: 'integer' },
    rationale: { type: 'string' },
  },
  required: ['calories', 'protein_g', 'carbs_g', 'fat_g', 'rationale'],
  additionalProperties: false,
} as const;

export const aiPlanSchema = z.object({
  calories: z.number().int(),
  protein_g: z.number().int(),
  carbs_g: z.number().int(),
  fat_g: z.number().int(),
  rationale: z.string(),
});

export type AiPlan = z.infer<typeof aiPlanSchema>;

export type PlanGenerationInput = PlanInput & { age: number };

export type PlanProvider = {
  /** Rejects output that drifts from the declared macro shape. */
  schema: z.ZodType<AiPlan>;
  /** Maps a validated {@link AiPlan} onto the shared Plan shape. */
  toPlan: (aiPlan: AiPlan) => Plan;
  /** One structured generation attempt. Throws on provider failure. */
  generatePlan: (input: PlanGenerationInput) => Promise<Plan>;
};