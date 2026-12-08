import { Image } from 'expo-image';
import { Redirect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MACROS } from '@/constants/macros';
import { birthdayRoute, hasOnboardingAgreement } from '@/onboarding/session';
import { draft } from '@/onboarding/steps';

const confetti = [
  [12, 56, '#F5B3C1'], [34, 32, '#F7BF5D'], [61, 40, '#A998E3'], [93, 12, '#F8B2CA'],
  [141, 24, '#F7BF5D'], [185, 12, '#A998E3'], [216, 38, '#A4CF94'], [258, 31, '#F9C26A'],
  [282, 66, '#F5B3C1'], [286, 123, '#A998E3'], [255, 169, '#F7BF5D'], [223, 190, '#A4CF94'],
  [160, 205, '#F5B3C1'], [104, 194, '#F7BF5D'], [49, 175, '#A998E3'], [16, 127, '#A4CF94'],
] as const;
const materialIcons = { protein: 'local_fire_department', carbs: 'eco', fat: 'water_drop' } as const;

export default function PlanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const plan = draft.plan;
  if (!plan || !hasOnboardingAgreement()) return <Redirect href={birthdayRoute} />;

  return (
    <View className="flex-1 bg-[#FEFDFD]" style={{ paddingTop: insets.top }}>
      <StatusBar style="dark" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="pb-7">
        <View aria-hidden className="h-[224px] w-[296px] items-center justify-center self-center">
          {confetti.map(([left, top, color], index) => (
            <View key={left} style={{
              position: 'absolute', left, top, backgroundColor: color,
              width: index % 2 ? 5 : 8, height: index % 2 ? 11 : 8, borderRadius: 2,
              transform: [{ rotate: index % 2 ? '32deg' : '-24deg' }],
            }} />
          ))}
          <View className="h-[140px] w-[140px] items-center justify-center rounded-full border border-[#EDEDEF] bg-white">
            <Image source={require('@/assets/images/logo-mark.png')} style={{ width: 80, height: 92 }} contentFit="contain" />
          </View>
        </View>
        <View className="mx-[26px] items-center">
          <Text accessibilityRole="header" className="text-center text-[32px] font-bold leading-[38px] text-black">
            Your daily calorie target
          </Text>
          <Text className="mt-2 text-center text-base text-[#4A4A52]">Your estimated starting targets</Text>
          <Text className="mt-5 text-[50px] font-bold text-black">{plan.calories.toLocaleString('en-US')}</Text>
          <Text className="text-base text-[#4A4A52]">Calories / day</Text>
          <View className="mt-5 w-full flex-row rounded-2xl border border-[#EDEDEF] bg-white py-5">
            {MACROS.map(({ key, label, icon, color }) => (
              <View key={key} className="flex-1 items-center">
                <SymbolView name={{ ios: icon, android: materialIcons[key], web: materialIcons[key] }} size={20} tintColor={color} />
                <Text className="mt-2 text-lg font-bold text-black">{plan[key]}g</Text>
                <Text className="text-sm text-[#4A4A52]">{label}</Text>
              </View>
            ))}
          </View>
        </View>
        <View className="mx-[26px] mt-3 flex-row items-start gap-3 rounded-2xl bg-[#EFEDFB] p-4">
          <View className="h-9 w-9 items-center justify-center rounded-full bg-[#DAD4F7]">
            <SymbolView name={{ ios: 'star.fill', android: 'star', web: 'star' }} size={16} tintColor="#4A3FA8" />
          </View>
          <View className="flex-1">
            <Text className="font-bold text-black">How we got here</Text>
            <Text className="mt-1 text-[#4A4A52]">{plan.rationale}</Text>
          </View>
        </View>
      </ScrollView>
      <View className="border-t border-[#F2F2F4] bg-[#FEFDFD] px-[26px] pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
        <Pressable accessibilityRole="button" onPress={() => router.push('/onboarding/plan-includes')}
          className="min-h-[50px] items-center justify-center rounded-[15px] bg-black active:opacity-90">
          <Text className="text-base font-semibold text-white">Continue</Text>
        </Pressable>
      </View>
    </View>
  );
}
