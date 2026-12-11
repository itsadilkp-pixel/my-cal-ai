import { Image } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMeals, useProfile } from '@/lib/api';
import type { Meal, Profile } from '@/lib/api';
import { dayLabel, nextProfileMidnight, profileToday, sumCompleted } from '@/lib/home-days';
import type { DayTotals } from '@/lib/home-days';
import { effectiveTimezone, weekSnappedStrip } from '@/lib/timezone';
import { MACROS } from '@/constants/macros';
import { CalendarStrip } from './calendar-strip';
import { Ring } from './ring';
import { StreakSheet } from './streak-sheet';

// Home shows the saved plan and one day's completed meals. The totals are summed
// by sumCompleted, which counts completed rows only.

const MACRO_TARGETS = { protein: 'proteinG', carbs: 'carbsG', fat: 'fatG' } as const;

function Header({ profile }: { profile: Profile }) {
  const goal = profile.goal === 'lose' ? 'Lose weight' : profile.goal === 'gain' ? 'Gain weight' : 'Maintain weight';
  return (
    <View className="flex-row items-center justify-between">
      <View>
        <Text className="text-sm text-[#4A4A52]">Your plan</Text>
        <Text accessibilityRole="header" className="text-2xl font-bold text-black">{goal}</Text>
      </View>
      <View className="h-11 w-11 items-center justify-center rounded-full border border-[#EDEDEF] bg-white">
        <Image source={require('@/assets/images/logo-mark.png')} style={{ width: 24, height: 27 }} contentFit="contain" />
      </View>
    </View>
  );
}

function Targets({ profile }: { profile: Profile }) {
  return (
    <View className="mt-5 flex-row items-center justify-between rounded-2xl border border-[#EDEDEF] bg-white p-4">
      <View>
        <Text className="text-[28px] font-bold text-black">{(profile.dailyCalories ?? 0).toLocaleString('en-US')}</Text>
        <Text className="text-sm text-[#4A4A52]">Calories / day</Text>
      </View>
      <View className="items-end">
        <Text className="text-sm text-[#4A4A52]">
          {profile.goal === 'maintain' ? 'Maintain' : `${(profile.weightKg ?? 0).toFixed(1)} → ${(profile.targetWeightKg ?? 0).toFixed(1)} kg`}
        </Text>
        <Text className="mt-1 text-sm text-[#4A4A52]">
          {profile.activityLevel ? `${profile.activityLevel} activity` : 'Activity unset'}
        </Text>
      </View>
    </View>
  );
}

function MacroProgress({ profile, totals }: { profile: Profile; totals: DayTotals }) {
  const eaten = { protein: totals.protein, carbs: totals.carbs, fat: totals.fat };
  return (
    <View className="mt-3 flex-row rounded-2xl border border-[#EDEDEF] bg-white py-5">
      {MACROS.map(({ key, label, color }) => (
        <View key={key} className="flex-1 items-center">
          <Ring value={eaten[key]} target={profile[MACRO_TARGETS[key]]} color={color} size={58} label={`${label} progress`}>
            <View className="absolute inset-0 items-center justify-center">
              <Text accessible={false} className="text-[11px] font-bold text-black">{Math.round(eaten[key])}</Text>
            </View>
          </Ring>
          <Text className="mt-1.5 text-sm text-[#4A4A52]">{label}</Text>
          <Text className="text-xs text-[#9A9AA2]">of {profile[MACRO_TARGETS[key]] ?? '—'} g</Text>
        </View>
      ))}
    </View>
  );
}

function MealRow({ meal }: { meal: Meal }) {
  const pending = meal.status === 'analyzing';
  const failed = meal.status === 'analysis_failed';
  return (
    <View className="mt-2 flex-row items-center gap-3 rounded-2xl border border-[#EDEDEF] bg-white p-3">
      <Image source={{ uri: meal.imageUrl }} style={{ width: 46, height: 46, borderRadius: 12 }} contentFit="cover" />
      <View className="flex-1">
        <Text className="font-semibold text-black">
          {pending ? 'Analyzing…' : failed ? 'Couldn’t analyze this meal' : meal.name ?? 'Meal'}
        </Text>
        <Text accessibilityLiveRegion={pending ? 'polite' : 'none'} className="mt-0.5 text-sm text-[#4A4A52]">
          {pending
            ? 'Hang tight, this takes a few seconds.'
            : failed
              ? 'The photo did not look like a meal, or the reading failed.'
              : `${meal.calories ?? 0} kcal · ${meal.proteinG ?? 0}g protein`}
        </Text>
      </View>
    </View>
  );
}

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const profile = useProfile();
  const zone = effectiveTimezone(profile.data?.timezone);
  const [today, setToday] = useState(() => profileToday(zone));
  const [selected, setSelected] = useState(today);
  const [streakOpen, setStreakOpen] = useState(false);

  // The day rolls over at profile-local midnight, and again whenever the app
  // returns to the foreground, so a phone left open overnight still says Today.
  useEffect(() => {
    const midnight = nextProfileMidnight(zone);
    const timer = midnight ? setTimeout(() => setToday(profileToday(zone)), Math.max(0, midnight.getTime() - Date.now())) : null;
    return () => { if (timer) clearTimeout(timer); };
  }, [zone, today]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state: string) => {
      if (state === 'active') setToday(profileToday(zone));
    });
    return () => subscription.remove();
  }, [zone]);

  const meals = useMeals(selected);
  const totals = useMemo(() => sumCompleted(meals.data ?? []), [meals.data]);
  const days = useMemo(() => weekSnappedStrip(today), [today]);
  const isToday = selected === today;

  return (
    <ScrollView
      className="flex-1 bg-[#FEFDFD]"
      contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 32 }}
    >
      {profile.data && (
        <View className="px-[26px]">
          <Header profile={profile.data} />
          <Targets profile={profile.data} />
          <MacroProgress profile={profile.data} totals={totals} />
        </View>
      )}

      <View className="mt-5 px-[26px] flex-row items-center justify-between">
        <Text accessibilityRole="header" className="text-lg font-bold text-black">{dayLabel(selected, today)}</Text>
        {isToday && (
          <Pressable accessibilityRole="button" hitSlop={10} onPress={() => setStreakOpen(true)}>
            <Text className="text-sm font-semibold text-[#4A4A52]">Your streak</Text>
          </Pressable>
        )}
      </View>
      <View className="mt-3">
        <CalendarStrip days={days} selected={selected} today={today} onSelect={setSelected} />
      </View>

      <View className="mt-5 px-[26px]">
        {meals.isPending && <Text className="text-base text-[#4A4A52]">Loading meals…</Text>}
        {meals.isError && (
          <Pressable accessibilityRole="button" onPress={() => { void meals.refetch(); }} className="rounded-2xl border border-[#EDEDEF] bg-white p-4">
            <Text className="font-semibold text-black">Couldn’t load meals</Text>
            <Text className="mt-1 text-sm text-[#4A4A52]">Tap to try again.</Text>
          </Pressable>
        )}
        {meals.isSuccess && meals.data.length === 0 && (
          <View className="rounded-2xl border border-[#EDEDEF] bg-white p-4">
            <Text className="font-semibold text-black">{isToday ? 'No meals yet today' : 'No meals on this day'}</Text>
            <Text className="mt-1 text-sm text-[#4A4A52]">{isToday ? 'Scan a meal to see it here.' : 'Pick another day from the strip.'}</Text>
          </View>
        )}
        {meals.data?.map((meal) => <MealRow key={meal.id} meal={meal} />)}
      </View>

      <StreakSheet visible={streakOpen} onClose={() => setStreakOpen(false)} streak={0} days={days.map((day) => ({ date: day, completed: false }))} />
    </ScrollView>
  );
}