import { GoogleGenAI, ThinkingLevel } from '@google/genai';

import type { PlanGenerationInput, PlanProvider } from './types';
import { aiPlanSchema, aiPlanJsonSchema } from './types';

const SYSTEM_PROMPT = `You are a registered dietitian. Estimate a daily calorie and macro plan.
Start from the Mifflin-St Jeor BMR times the given activity factor, adjusted for the goal
and weekly pace (1 kg of body weight is about 7700 kcal). Keep calories between 1200 and
5000. Enforce protein_g * 4 + carbs_g * 4 + fat_g * 9 within 2% of the calorie target.
Respect the diet preference: keto is low-carb and high-fat, vegan and vegetarian are
carb-heavier with moderate protein, classic is balanced. Raise protein when losing weight.
Write one short second-person sentence of rationale without repeating the numbers back.`;

const TIMEOUT_MS = 25_000;

// A 503 with no body from the provider is capacity, not a bad request: the one
// attempt the caller allows should be spent on a call that can still succeed.
const CAPACITY_RETRY_MS = 400;

function isCapacityError(error: unknown): boolean {
  const status = (error as { status?: number } | null)?.status;
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

export function createGeminiProvider(): PlanProvider {
  const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  async function request(input: PlanGenerationInput) {
    const response = await client.models.generateContent({
      model: process.env.AI_MODEL ?? 'gemini-3.8-flash',
      contents: [
        { role: 'user', parts: [{ text: `${SYSTEM_PROMPT}\n\n${JSON.stringify(input)}` }] },
      ],
      config: {
        responseMimeType: 'application/json',
        responseJsonSchema: aiPlanJsonSchema,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        abortSignal: AbortSignal.timeout(TIMEOUT_MS),
      },
    });

    // Refusals and safety blocks arrive as text that is not the plan shape.
    const parsed = aiPlanSchema.safeParse(JSON.parse(response.text ?? 'null'));
    if (!parsed.success) {
      throw new Error(`Gemini returned invalid plan JSON: ${parsed.error.message}`);
    }
    return parsed.data;
  }

  return {
    schema: aiPlanSchema,
    toPlan: ({ calories, protein_g, carbs_g, fat_g, rationale }) => ({
      calories,
      protein: protein_g,
      carbs: carbs_g,
      fat: fat_g,
      rationale,
    }),
    generatePlan: async (input: PlanGenerationInput) => {
      let aiPlan;
      try {
        aiPlan = await request(input);
      } catch (error) {
        if (!isCapacityError(error)) throw error;
        await new Promise((resolve) => setTimeout(resolve, CAPACITY_RETRY_MS));
        aiPlan = await request(input);
      }
      return {
        calories: aiPlan.calories,
        protein: aiPlan.protein_g,
        carbs: aiPlan.carbs_g,
        fat: aiPlan.fat_g,
        rationale: aiPlan.rationale,
      };
    },
  };
}