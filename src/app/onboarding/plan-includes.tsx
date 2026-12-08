import { Redirect, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useContext } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { OnboardingScreen } from '@/components/onboarding';
import { useSaveProfile } from '@/lib/api';
import { birthdayRoute, hasOnboardingAgreement, OnboardingAuthContext } from '@/onboarding/session';
import { answers, draft } from '@/onboarding/steps';

const features = [
  { title: 'Calorie Tracking', ios: 'target', material: 'track_changes' },
  { title: 'AI Food Scanner', ios: 'viewfinder', material: 'center_focus_weak' },
  { title: 'Macro Breakdown', ios: 'chart.pie', material: 'pie_chart' },
  { title: 'Progress Tracking', ios: 'chart.bar', material: 'bar_chart' },
  { title: 'Daily Streaks', ios: 'flame', material: 'local_fire_department' },
] as const;

export default function PlanIncludesScreen() {
  const router = useRouter();
  const signedIn = useContext(OnboardingAuthContext);
  const save = useSaveProfile();
  if (!draft.plan || !hasOnboardingAgreement()) return <Redirect href={birthdayRoute} />;

  function next() {
    if (signedIn) {
      save.mutate(undefined, { onSuccess: () => router.replace('/home') });
    } else if (signedIn === false) {
      router.push('/sign-in');
    }
  }

  return (
    <OnboardingScreen
      progress={1}
      title="Here’s what your plan includes"
      subtitle={answers.goal === 'maintain' || answers.targetWeightKg === undefined
        ? 'Tools to help you follow your plan.'
        : 'Tools to support your selected weight goal of ' + answers.targetWeightKg.toFixed(1) + ' kg.'}
      cta={save.isPending ? 'Saving…' : 'Continue'}
      onNext={next}
      disabled={signedIn === undefined || save.isPending}
    >
      <ScrollView contentContainerClassName="gap-2.5 px-[26px] pt-6 pb-4">
        {features.map(({ title, ios, material }) => (
          <View key={title} className="min-h-[56px] flex-row items-center gap-3 rounded-[14px] border border-[#EDEDEF] bg-white px-4 py-3">
            <SymbolView name={{ ios, android: material, web: material }} size={20} tintColor="#000000" />
            <Text className="flex-1 text-base font-semibold text-black">{title}</Text>
          </View>
        ))}
        {save.isPending && <ActivityIndicator accessibilityLabel="Saving your plan" color="#000000" />}
        {save.isError && <Text accessibilityLiveRegion="polite" className="text-[#9C2D27]">We couldn’t save your plan. Try again.</Text>}
      </ScrollView>
    </OnboardingScreen>
  );
}
