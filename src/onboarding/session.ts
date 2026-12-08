import { createContext } from 'react';

import { birthdaySchema, planInputSchema } from '@/lib/plan';
import { answers, draft, steps } from './steps';
import type { Answers, Step } from './steps';

// The Clerk session adapter supplies this after the root auth provider is installed.
export const OnboardingAuthContext = createContext<boolean | undefined>(undefined);

const initialAnswers = { ...answers };
let hasAgreement = false;

export const stepRoute = (step: string) => ({
  pathname: '/onboarding/[step]' as const,
  params: { step },
});

export const birthdayRoute = stepRoute('birthday');

export function acceptBirthday(dateOfBirth: string) {
  if (!birthdaySchema.safeParse(dateOfBirth).success) return false;
  answers.dateOfBirth = dateOfBirth;
  hasAgreement = true;
  return true;
}

export function updateAnswer<Field extends Exclude<Step, { kind: 'date' }>['field']>(
  field: Field,
  value: Answers[Field],
) {
  answers[field] = value;
  delete draft.plan;
}

export function clearBirthday() {
  delete answers.dateOfBirth;
  delete draft.plan;
  hasAgreement = false;
}

export function hasOnboardingAgreement() {
  return hasAgreement && birthdaySchema.safeParse(answers.dateOfBirth).success;
}

export function visibleSteps() {
  return steps.filter((step) => step.kind !== 'ruler' || !step.goals || (answers.goal !== undefined && step.goals.includes(answers.goal)));
}

export function readPlanInput() {
  if (!hasOnboardingAgreement()) return null;
  const input = answers.goal === 'maintain'
    ? { ...answers, targetWeightKg: undefined, paceKgPerWeek: undefined }
    : answers;
  return planInputSchema.safeParse(input);
}

export function resetOnboarding() {
  clearBirthday();
  for (const field of Object.keys(answers) as (keyof Answers)[]) delete answers[field];
  Object.assign(answers, initialAnswers);
}
