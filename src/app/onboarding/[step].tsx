import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { OnboardingScreen, OptionCard, RulerPicker } from '@/components/onboarding';
import { birthdaySchema } from '@/lib/plan';
import {
  acceptBirthday, birthdayRoute, clearBirthday, hasOnboardingAgreement, stepRoute, updateAnswer, visibleSteps,
} from '@/onboarding/session';
import { answers, stepIndex, steps } from '@/onboarding/steps';
import type { Answers, Step } from '@/onboarding/steps';

function localCalendarDate(year: number, monthIndex: number, day: number) {
  const result = new Date(2000, 0, 1, 12);
  result.setFullYear(year, monthIndex, day);
  return result;
}

function latestBirthday() {
  const today = new Date();
  const year = today.getUTCFullYear() - 18;
  const month = today.getUTCMonth();
  const day = today.getUTCDate();
  const result = localCalendarDate(year, month, day);
  return result.getMonth() === month ? result : localCalendarDate(year, month, day - 1);
}

function localDateString(date: Date) {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function BirthdayStep() {
  const router = useRouter();
  const [birthday, setBirthday] = useState(answers.dateOfBirth ?? '');
  const [agreed, setAgreed] = useState(hasOnboardingAgreement);
  const [pickerOpen, setPickerOpen] = useState(false);
  const result = birthdaySchema.safeParse(birthday);
  const cutoff = latestBirthday();
  const [year, month, day] = birthday.split('-').map(Number);
  const pickerDate = result.success && year >= 1900 ? localCalendarDate(year, month - 1, day) : cutoff;

  function updateBirthday(value: string) {
    clearBirthday();
    setAgreed(false);
    setBirthday(value);
  }

  function next() {
    if (agreed && acceptBirthday(birthday)) router.push(stepRoute('gender'));
  }

  return (
    <OnboardingScreen
      progress={0}
      title="When’s your birthday?"
      subtitle="Bulky AI is for adults 18 and older. We use your birthday to check eligibility and calculate your age."
      onNext={next}
      disabled={!result.success || !agreed}
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-3 px-[26px] pt-6 pb-4">
        <Text className="font-semibold text-black">Birthday</Text>
        <TextInput
          accessibilityLabel="Birthday"
          value={birthday}
          onChangeText={updateBirthday}
          placeholder="YYYY-MM-DD"
          placeholderTextColor="#6E6E78"
          autoCorrect={false}
          maxLength={10}
          className="min-h-12 rounded-xl border border-[#D9D9DA] bg-white px-4 text-base text-black"
        />
        {Platform.OS === 'android' && (
          <Pressable accessibilityRole="button" onPress={() => setPickerOpen(true)} className="self-start py-2">
            <Text className="font-semibold text-black underline">Choose from calendar</Text>
          </Pressable>
        )}
        {Platform.OS === 'android' && pickerOpen && (
          <DateTimePicker
            value={pickerDate}
            minimumDate={localCalendarDate(1900, 0, 1)}
            maximumDate={cutoff}
            onValueChange={(_, date) => {
              updateBirthday(localDateString(date));
              setPickerOpen(false);
            }}
            onDismiss={() => setPickerOpen(false)}
          />
        )}
        {birthday.length === 10 && !result.success && (
          <Text accessibilityLiveRegion="polite" className="text-[#9C2D27]">{result.error.issues[0]?.message}</Text>
        )}
        {result.success && (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: agreed }}
            onPress={() => {
              if (agreed) clearBirthday();
              setAgreed(!agreed);
            }}
            className="flex-row items-start gap-3 rounded-xl border border-[#D9D9DA] bg-white p-4"
          >
            <View aria-hidden className={`h-6 w-6 items-center justify-center rounded border border-black ${agreed ? 'bg-black' : 'bg-white'}`}>
              {agreed && <Text className="font-bold text-white">✓</Text>}
            </View>
            <Text className="flex-1 text-base text-black">
              I agree to use my onboarding answers to create my plan.
            </Text>
          </Pressable>
        )}
      </ScrollView>
    </OnboardingScreen>
  );
}

function Question({ step, index, total }: {
  step: Exclude<Step, { kind: 'date' }>;
  index: number;
  total: number;
}) {
  const router = useRouter();
  const [value, setValue] = useState(() => answers[step.field]);

  function commit<Field extends Exclude<Step, { kind: 'date' }>['field']>(field: Field, next: Answers[Field]) {
    updateAnswer(field, next);
    setValue(next);
  }

  function next() {
    if (step.kind === 'ruler' && value === undefined) commit(step.field, step.min);
    // A goal selection changes which question follows, so resolve the sequence at press time.
    const sequence = visibleSteps();
    const following = sequence[sequence.findIndex(({ key }) => key === step.key) + 1];
    if (following) router.push(stepRoute(following.key));
    else router.push('/onboarding/building');
  }

  return (
    <OnboardingScreen progress={index / Math.max(total - 1, 1)} title={step.title} onNext={next} disabled={value === undefined && step.kind === 'cards'}>
      {step.kind === 'cards' ? (
        <ScrollView contentContainerClassName="gap-2.5 px-[26px] pt-[38px] pb-4">
          {step.options.map((option) => (
            <OptionCard
              key={option.value}
              title={option.label}
              icon={option.icon}
              glyph={option.glyph}
              tall={step.tall}
              selected={value === option.value}
              onPress={() => commit(step.field, option.value)}
            />
          ))}
        </ScrollView>
      ) : (
        <View className="pt-10">
          <RulerPicker
            min={step.min}
            max={step.max}
            increment={step.increment}
            unit={step.unit}
            decimals={step.decimals}
            labelEvery={step.labelEvery}
            labelDecimals={step.labelDecimals}
            note={step.note}
            value={typeof value === 'number' ? value : step.min}
            onChange={(number) => commit(step.field, number)}
          />
        </View>
      )}
    </OnboardingScreen>
  );
}

export default function OnboardingStep() {
  const { step: key } = useLocalSearchParams<{ step: string }>();
  const step = steps[stepIndex(key)];
  if (!step) return <Redirect href="/" />;
  if (step.kind === 'date') return <BirthdayStep />;
  if (!hasOnboardingAgreement()) return <Redirect href={birthdayRoute} />;

  const sequence = visibleSteps();
  const index = sequence.indexOf(step);
  if (index < 0) return <Redirect href={stepRoute('activity')} />;
  const unanswered = sequence.slice(1, index).find(({ field }) => answers[field] === undefined);
  if (unanswered) return <Redirect href={stepRoute(unanswered.key)} />;

  return <Question key={step.key} step={step} index={index} total={sequence.length} />;
}
