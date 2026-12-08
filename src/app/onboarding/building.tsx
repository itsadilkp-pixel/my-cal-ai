import { Image } from 'expo-image';
import { Redirect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { requestPlan } from '@/lib/api';
import type { Plan, PlanInput } from '@/lib/plan';
import { birthdayRoute, readPlanInput, stepRoute, visibleSteps } from '@/onboarding/session';
import { draft } from '@/onboarding/steps';

const lines = [
  'Reading your answers…',
  'Estimating your daily needs…',
  'Balancing your macros…',
  'Finishing your plan…',
];

function BuildPlan({ input }: { input: PlanInput }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [attempt, setAttempt] = useState(0);
  const [line, setLine] = useState(0);
  const [failed, setFailed] = useState(false);
  const request = useRef<{ attempt: number; result: Promise<Plan> } | null>(null);

  useEffect(() => {
    let active = true;
    if (request.current?.attempt !== attempt) {
      request.current = { attempt, result: requestPlan(input) };
    }
    const interval = setInterval(() => setLine((index) => Math.min(index + 1, lines.length - 1)), 700);
    request.current.result.then((plan) => {
      if (active) {
        draft.plan = plan;
        router.replace('/onboarding/plan');
      }
    }).catch(() => {
      if (active) setFailed(true);
    }).finally(() => clearInterval(interval));
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [attempt, input, router]);

  return (
    <View className="flex-1 items-center justify-center bg-[#FEFDFD] px-[26px]"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <StatusBar style="dark" />
      <Image source={require('@/assets/images/logo-mark.png')} style={{ width: 84, height: 96 }} contentFit="contain" />
      <Text accessibilityRole="header" className="mt-5 text-center text-[32px] font-bold text-black">
        {failed ? 'That didn’t work' : 'Building your plan'}
      </Text>
      {failed ? (
        <Pressable
          accessibilityRole="button"
          className="mt-5 rounded-full bg-black px-6 py-3"
          onPress={() => { setLine(0); setFailed(false); setAttempt((last) => last + 1); }}
        >
          <Text className="font-semibold text-white">Try again</Text>
        </Pressable>
      ) : (
        <>
          <Text accessibilityLiveRegion="polite" className="mt-3 text-center text-[16px] text-[#4A4A52]">{lines[line]}</Text>
          <View className="mt-5 h-1.5 w-full max-w-[260px] overflow-hidden rounded-full bg-[#EDEDEF]">
            <View className="h-full rounded-full bg-black" style={{ width: `${Math.min(95, (line + 1) * 25)}%` }} />
          </View>
          <ActivityIndicator className="mt-4" color="#000000" />
        </>
      )}
    </View>
  );
}

export default function BuildingScreen() {
  const [input] = useState(readPlanInput);
  if (!input) return <Redirect href={birthdayRoute} />;
  if (!input.success) {
    const invalid = visibleSteps().find(({ field }) => input.error.issues.some(({ path }) => path[0] === field));
    return <Redirect href={invalid ? stepRoute(invalid.key) : birthdayRoute} />;
  }
  return <BuildPlan input={input.data} />;
}
