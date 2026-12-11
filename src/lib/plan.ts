import { z } from 'zod';

const minimumAge = 18;
const minimumCalories = 1200;
const maximumCalories = 5000;

function calendarAge(dateOfBirth: string, today: Date): number | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || dateOfBirth.startsWith('0000')) {
    return undefined;
  }

  const birthday = new Date(dateOfBirth + 'T00:00:00.000Z');
  if (
    !Number.isFinite(birthday.getTime()) ||
    birthday.toISOString().slice(0, 10) !== dateOfBirth ||
    !Number.isFinite(today.getTime()) ||
    birthday > today
  ) {
    return undefined;
  }

  const age = today.getUTCFullYear() - birthday.getUTCFullYear();
  // A February 29 birthday reaches its anniversary March 1 in non-leap years.
  return today.toISOString().slice(5, 10) < dateOfBirth.slice(5) ? age - 1 : age;
}

export function ageFrom(dateOfBirth: string, today = new Date()): number {
  const age = calendarAge(dateOfBirth, today);
  if (age === undefined) {
    throw new RangeError('Enter a valid birthday on or before today.');
  }
  return age;
}

export const birthdaySchema = z.string().superRefine((dateOfBirth, context) => {
  const age = calendarAge(dateOfBirth, new Date());
  if (age === undefined) {
    context.addIssue({ code: 'custom', message: 'Enter a valid birthday in YYYY-MM-DD format.' });
  } else if (age < minimumAge) {
    context.addIssue({ code: 'custom', message: 'You must be at least 18 to continue.' });
  }
});

export const planInputSchema = z.object({
  gender: z.enum(['male', 'female']),
  dateOfBirth: birthdaySchema,
  heightCm: z.number().min(80).max(260),
  weightKg: z.number().min(25).max(400),
  goal: z.enum(['lose', 'maintain', 'gain']),
  targetWeightKg: z.number().min(25).max(400).optional(),
  activityLevel: z.enum(['sedentary', 'light', 'moderate', 'very', 'extra']),
  paceKgPerWeek: z.number().min(0).max(2).optional(),
  dietPreference: z.enum(['classic', 'keto', 'vegan', 'vegetarian']),
}).superRefine((input, context) => {
  if (input.goal === 'maintain') {
    return;
  }

  if (input.targetWeightKg === undefined) {
    context.addIssue({ code: 'custom', path: ['targetWeightKg'], message: 'Enter a target weight.' });
  }
  if (input.paceKgPerWeek === undefined) {
    context.addIssue({ code: 'custom', path: ['paceKgPerWeek'], message: 'Choose a weekly pace.' });
  }
});

export type PlanInput = z.infer<typeof planInputSchema>;

export const planSchema = z.object({
  calories: z.number().int().min(0),
  protein: z.number().int().min(0),
  carbs: z.number().int().min(0),
  fat: z.number().int().min(0),
  rationale: z.string().min(1),
});

export type Plan = z.infer<typeof planSchema>;

const activityFactors = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very: 1.725,
  extra: 1.9,
} satisfies Record<PlanInput['activityLevel'], number>;

const macroSplits = {
  classic: [0.3, 0.4, 0.3],
  keto: [0.25, 0.1, 0.65],
  vegan: [0.25, 0.5, 0.25],
  vegetarian: [0.25, 0.5, 0.25],
} satisfies Record<PlanInput['dietPreference'], [number, number, number]>;

const goalDirection = { lose: -1, maintain: 0, gain: 1 } satisfies Record<PlanInput['goal'], number>;

export function isPlausible({ calories, protein, carbs, fat }: Omit<Plan, 'rationale'>): boolean {
  const macroCalories = 4 * protein + 4 * carbs + 9 * fat;
  return [calories, protein, carbs, fat].every((value) => Number.isFinite(value) && value >= 0)
    && calories >= minimumCalories
    && calories <= maximumCalories
    && Math.abs(macroCalories - calories) <= calories * 0.15;
}

export function formulaPlan(input: PlanInput): Plan {
  const { dateOfBirth, gender, heightCm, weightKg, goal, paceKgPerWeek, activityLevel, dietPreference } =
    planInputSchema.parse(input);
  const age = ageFrom(dateOfBirth);
  const basalCalories = 10 * weightKg + 6.25 * heightCm - 5 * age + (gender === 'female' ? -161 : 5);
  const maintenanceCalories = basalCalories * activityFactors[activityLevel];
  const dailyDelta = ((paceKgPerWeek ?? 0) * 7700) / 7;
  const rawCalories = maintenanceCalories + goalDirection[goal] * dailyDelta;
  const calories = Math.round(Math.min(maximumCalories, Math.max(minimumCalories, rawCalories)) / 10) * 10;
  const [proteinShare, carbsShare, fatShare] = macroSplits[dietPreference];

  return {
    calories,
    protein: Math.round((calories * proteinShare) / 4),
    carbs: Math.round((calories * carbsShare) / 4),
    fat: Math.round((calories * fatShare) / 9),
    rationale: 'Estimated from your measurements, activity level and weight goal.',
  };
}
