import { createGeminiProvider } from './gemini';
import type { PlanProvider } from './types';

// The only factory between app code and a model provider. Adding the paid
// OpenAI adapter at the production swap is a new branch here, nothing else.
export function planProvider(): PlanProvider {
  const provider = process.env.AI_PROVIDER ?? 'gemini';
  switch (provider) {
    case 'gemini':
      return createGeminiProvider();
    default:
      throw new Error(`AI_PROVIDER "${provider}" has no adapter yet.`);
  }
}
