import type { SFSymbol } from 'expo-symbols';
import type { Plan, PlanInput } from '@/lib/plan';

export type Answers = PlanInput;

// In-memory defaults for the rulers. Each user supplies their own birthday.
export const answers: Partial<Answers> = {
  heightCm: 175,
  weightKg: 70,
  targetWeightKg: 70,
  paceKgPerWeek: 0.5,
};

export const draft: { plan?: Plan } = {};

type CardField = 'gender' | 'goal' | 'activityLevel' | 'dietPreference';
type RulerField = 'heightCm' | 'weightKg' | 'targetWeightKg' | 'paceKgPerWeek';

type StepBase = { key: string; title: string };

type CardStep = {
  [Field in CardField]: StepBase & {
    field: Field;
    kind: 'cards';
    tall?: boolean;
    options: readonly {
      value: Answers[Field];
      label: string;
      icon?: SFSymbol;
      glyph?: string;
    }[];
  };
}[CardField];

type RulerStep = StepBase & {
  field: RulerField;
  kind: 'ruler';
  unit: string;
  min: number;
  max: number;
  increment: number;
  decimals?: number;
  labelEvery?: number;
  labelDecimals?: number;
  note?: (value: number) => string | null;
  goals?: readonly Answers['goal'][];
};

export type Step = CardStep | RulerStep | (StepBase & { kind: 'date'; field: 'dateOfBirth' });

export const steps: Step[] = [
  { key: 'birthday', field: 'dateOfBirth', kind: 'date', title: "When's your birthday?" },
  {
    key: 'gender',
    field: 'gender',
    kind: 'cards',
    tall: true,
    title: "Let's get to know you better",
    options: [
      { value: 'male', label: 'Male', glyph: '♂' },
      { value: 'female', label: 'Female', glyph: '♀' },
    ],
  },
  {
    key: 'height', field: 'heightCm', kind: 'ruler', title: 'How tall are you?',
    unit: 'cm', min: 120, max: 220, increment: 1,
  },
  {
    key: 'weight', field: 'weightKg', kind: 'ruler', title: 'How much do you weigh?',
    unit: 'kg', min: 35, max: 200, increment: 0.5, decimals: 1, labelEvery: 4,
  },
  {
    key: 'goal',
    field: 'goal',
    kind: 'cards',
    title: "What's your goal?",
    options: [
      { value: 'lose', label: 'Lose weight', icon: 'chart.line.downtrend.xyaxis' },
      { value: 'maintain', label: 'Maintain weight', icon: 'chart.line.flattrend.xyaxis' },
      { value: 'gain', label: 'Gain weight', icon: 'chart.line.uptrend.xyaxis' },
    ],
  },
  {
    key: 'target-weight', field: 'targetWeightKg', kind: 'ruler', title: "What's your target weight?",
    goals: ['lose', 'gain'],
    unit: 'kg', min: 35, max: 200, increment: 0.5, decimals: 1, labelEvery: 4,
  },
  {
    key: 'activity',
    field: 'activityLevel',
    kind: 'cards',
    title: 'How active are you?',
    options: [
      { value: 'sedentary', label: 'Sedentary', icon: 'sofa' },
      { value: 'light', label: 'Lightly active', icon: 'figure.walk' },
      { value: 'moderate', label: 'Moderately active', icon: 'dumbbell' },
      { value: 'very', label: 'Very active', icon: 'figure.run' },
      { value: 'extra', label: 'Extra active', icon: 'flame' },
    ],
  },
  {
    key: 'pace', field: 'paceKgPerWeek', kind: 'ruler', title: 'What pace are you aiming for?',
    goals: ['lose', 'gain'],
    unit: 'kg / week', min: 0.1, max: 1.5, increment: 0.1, decimals: 1, labelEvery: 5, labelDecimals: 1,
    note: (value) => value >= 1
      ? 'This pace can be difficult to sustain and can make it harder to maintain muscle.'
      : null,
  },
  {
    key: 'diet',
    field: 'dietPreference',
    kind: 'cards',
    title: "What's your diet preference?",
    options: [
      { value: 'classic', label: 'Classic', icon: 'fork.knife' },
      { value: 'keto', label: 'Keto', icon: 'flame' },
      { value: 'vegan', label: 'Vegan', icon: 'leaf' },
      { value: 'vegetarian', label: 'Vegetarian', icon: 'carrot' },
    ],
  },
];

export const stepIndex = (key: string) => steps.findIndex((step) => step.key === key);
