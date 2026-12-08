import assert from 'node:assert/strict';

import { answers, stepIndex, steps } from '../onboarding/steps.ts';
import { ageFrom, birthdaySchema, formulaPlan, isPlausible, planInputSchema } from './plan.ts';
import type { PlanInput } from './plan.ts';

const currentYear = new Date().getUTCFullYear();
const adult: PlanInput = {
  gender: 'male',
  dateOfBirth: (currentYear - 30) + '-01-01',
  heightCm: 180,
  weightKg: 80,
  goal: 'maintain',
  activityLevel: 'moderate',
  dietPreference: 'classic',
};

assert.equal(ageFrom('2008-12-08', new Date('2026-12-08T00:00:00Z')), 18);
assert.equal(ageFrom('2008-12-08', new Date('2026-12-07T23:59:59Z')), 17);
assert.equal(ageFrom('2008-02-29', new Date('2026-02-28T23:59:59Z')), 17);
assert.equal(ageFrom('2008-02-29', new Date('2026-03-01T00:00:00Z')), 18);
assert.equal(ageFrom('2004-02-29', new Date('2024-02-29T00:00:00Z')), 20);

assert.equal(birthdaySchema.safeParse(adult.dateOfBirth).success, true);
assert.equal(planInputSchema.safeParse(adult).success, true);
assert.equal(planInputSchema.safeParse({ ...adult, targetWeightKg: 80, paceKgPerWeek: 0 }).success, true);
for (const dateOfBirth of [undefined, '', '01/01/1995', '1995-02-29', '1995-04-31', '0000-01-01',
  (currentYear - 17) + '-01-01', (currentYear + 1) + '-01-01']) {
  assert.equal(planInputSchema.safeParse({ ...adult, dateOfBirth }).success, false, String(dateOfBirth));
}
assert.equal(planInputSchema.safeParse({ ...adult, heightCm: 5 }).success, false);
assert.equal(planInputSchema.safeParse({ ...adult, goal: 'shrink' }).success, false);
assert.equal(planInputSchema.safeParse({ ...adult, goal: 'lose', targetWeightKg: 75 }).success, false);
assert.equal(planInputSchema.safeParse({ ...adult, goal: 'gain', paceKgPerWeek: 0.5 }).success, false);
assert.throws(() => formulaPlan({ ...adult, dateOfBirth: (currentYear - 17) + '-01-01' }));

const maintain = formulaPlan(adult);
const lose = formulaPlan({ ...adult, goal: 'lose', paceKgPerWeek: 0.5, targetWeightKg: 75 });
const gain = formulaPlan({ ...adult, goal: 'gain', paceKgPerWeek: 0.5, targetWeightKg: 85 });
const keto = formulaPlan({ ...adult, dietPreference: 'keto' });
const vegan = formulaPlan({ ...adult, dietPreference: 'vegan' });
const vegetarian = formulaPlan({ ...adult, dietPreference: 'vegetarian' });
const extraActive = formulaPlan({ ...adult, activityLevel: 'extra' });
const lowerClamp = formulaPlan({
  ...adult, gender: 'female', heightCm: 120, weightKg: 35, activityLevel: 'sedentary',
});
const upperClamp = formulaPlan({ ...adult, heightCm: 220, weightKg: 250, activityLevel: 'extra' });

assert.equal(maintain.calories, 2760);
assert.equal(maintain.calories - lose.calories, 550);
assert.equal(gain.calories - maintain.calories, 550);
assert.equal(formulaPlan({ ...adult, targetWeightKg: 85, paceKgPerWeek: 1 }).calories, maintain.calories);
assert.ok(keto.carbs < maintain.carbs && keto.fat > maintain.fat);
assert.ok(vegan.carbs > maintain.carbs && vegan.fat < maintain.fat);
assert.deepEqual(vegan, vegetarian);
assert.ok(extraActive.calories > maintain.calories);
assert.equal(lowerClamp.calories, 1200);
assert.equal(upperClamp.calories, 5000);

for (const plan of [maintain, lose, gain, keto, vegan, vegetarian, extraActive, lowerClamp, upperClamp]) {
  assert.ok(isPlausible(plan));
  assert.ok(Math.abs(4 * plan.protein + 4 * plan.carbs + 9 * plan.fat - plan.calories) < 15);
}

const plausible = { calories: 2000, protein: 150, carbs: 200, fat: 67 };
assert.ok(isPlausible(plausible));
for (const overrides of [
  { calories: 900 }, { calories: 6000 }, { carbs: 0 }, { fat: 400 },
  { protein: -1 }, { fat: NaN }, { calories: Infinity },
]) {
  assert.equal(isPlausible({ ...plausible, ...overrides }), false);
}

assert.equal(answers.dateOfBirth, undefined);
assert.deepEqual(steps.map((step) => step.key), [
  'birthday', 'gender', 'height', 'weight', 'goal', 'target-weight', 'activity', 'pace', 'diet',
]);
const completeFixture = { ...adult, targetWeightKg: 80, paceKgPerWeek: 0 };
assert.deepEqual(steps.map((step) => step.field).sort(), Object.keys(completeFixture).sort());
assert.equal(stepIndex('birthday'), 0);
assert.equal(stepIndex('unknown'), -1);
for (const step of steps) {
  if (step.kind === 'cards') {
    for (const { value } of step.options) {
      assert.ok(planInputSchema.safeParse({ ...completeFixture, [step.field]: value }).success);
    }
  }
  if (step.kind === 'ruler' && step.goals) {
    assert.deepEqual(step.goals, ['lose', 'gain']);
  }
}

console.log('plan.check: ok');
